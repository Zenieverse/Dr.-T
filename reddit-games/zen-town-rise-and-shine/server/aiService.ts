import { GoogleGenAI, Type } from '@google/genai';
import {
  CollectiveTownState,
  DailyChallenge,
  PlayerDailyRun,
  ZenActionId,
} from '../engine/types';
import { ACTION_CATALOG, INDICATOR_META } from '../engine/gameEngine';

/**
 * Approved Dr. T AI model preference (aligned with MicroBiz Gemma/Gemini hierarchy & gemini-api skill):
 * Primary open-weight Gemma 4 -> Gemini 4 Hydrogen -> honest deterministic heuristic fallback.
 */
export const ZEN_AI_MODELS = {
  GEMMA_PRIMARY: 'gemma-4-26b-a4b-it',
  GEMINI_FALLBACK: 'gemini-4-hydrogen',
} as const;

function truncateClean(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, Math.max(1, maxLen - 3))}...`;
}

async function generateJsonWithTimeout(
  client: GoogleGenAI,
  model: string,
  contents: string,
  systemInstruction: string,
  responseSchema: Record<string, unknown>,
  timeoutMs: number = 12000
): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await Promise.race([
      client.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema,
        },
      }),
      new Promise<never>((_, reject) => {
        controller.signal.addEventListener('abort', () =>
          reject(new Error(`AI generation timed out after ${timeoutMs}ms`))
        );
      }),
    ]);
    return (response.text ?? '').trim() || null;
  } finally {
    clearTimeout(timer);
  }
}

export async function enrichDailyScenarioFlavor(
  challenge: DailyChallenge,
  client: GoogleGenAI | null
): Promise<NonNullable<DailyChallenge['aiFlavor']>> {
  const fallback: NonNullable<DailyChallenge['aiFlavor']> = {
    source: 'deterministic_fallback',
    modelUsed: 'zen-town-deterministic-chronicle',
    morningHeadline: challenge.title,
    storyNarration: challenge.storyPrompt,
    eventFlavorNote: `Sunny at the Bakery notes today’s priority: ${challenge.objectiveLabel}`,
  };

  if (!client) return fallback;

  const prompt = [
    `Daily Seed Key: ${challenge.dayKey}`,
    `Theme: ${challenge.title}`,
    `Objective: ${challenge.objectiveLabel}`,
    `Events: ${challenge.events.map((e) => `${e.title} (${e.tone})`).join('; ')}`,
    `Vendor Invoice Context (synthetic game data): ${challenge.invoiceScenario.vendorName} - ${challenge.invoiceScenario.summary}`,
  ].join('\n');

  const schema = {
    type: Type.OBJECT,
    properties: {
      morningHeadline: { type: Type.STRING },
      storyNarration: { type: Type.STRING },
      eventFlavorNote: { type: Type.STRING },
    },
    required: ['morningHeadline', 'storyNarration', 'eventFlavorNote'],
  };

  const models: Array<{ id: string; source: 'gemma' | 'gemini' }> = [
    { id: ZEN_AI_MODELS.GEMMA_PRIMARY, source: 'gemma' },
    { id: ZEN_AI_MODELS.GEMINI_FALLBACK, source: 'gemini' },
  ];

  for (const m of models) {
    try {
      const raw = await generateJsonWithTimeout(
        client,
        m.id,
        prompt,
        'You write cheerful, cozy narrative blurbs for Zen Town: Rise and Shine, a friendly miniature-town daily game. Keep text crisp, encouraging, and strictly grounded in the provided synthetic town scenario. Never output numeric scores, real user data, or markdown headers.',
        schema
      );
      if (!raw) continue;
      const parsed = JSON.parse(raw) as {
        morningHeadline?: string;
        storyNarration?: string;
        eventFlavorNote?: string;
      };
      if (parsed.morningHeadline && parsed.storyNarration && parsed.eventFlavorNote) {
        return {
          source: m.source,
          modelUsed: m.id,
          morningHeadline: truncateClean(parsed.morningHeadline, 72),
          storyNarration: truncateClean(parsed.storyNarration, 210),
          eventFlavorNote: truncateClean(parsed.eventFlavorNote, 140),
        };
      }
    } catch {
      // Try next approved model cleanly
    }
  }

  return fallback;
}

export interface StrategicHintResult {
  recommendedAction: ZenActionId;
  hintText: string;
  microbizReasoning: string;
  source: 'gemma' | 'gemini' | 'deterministic_fallback';
  modelUsed: string;
}

export async function generateStrategicHint(
  challenge: DailyChallenge,
  run: PlayerDailyRun,
  client: GoogleGenAI | null
): Promise<StrategicHintResult> {
  const affordable = ACTION_CATALOG.filter(
    (a) =>
      a.apCost <= run.remainingAp &&
      run.playerCash + a.cashDelta >= 0 &&
      run.playerSupplies + a.supplyUnitsDelta >= 0
  );

  const favoredAffordable = affordable.find((a) => a.id === challenge.favoredAction);
  const needsCash = run.playerCash < 18;
  const needsSupplies = run.playerSupplies < 4;

  const fallbackAction: ZenActionId =
    needsSupplies && affordable.some((a) => a.id === 'RESTOCK')
      ? 'RESTOCK'
      : needsCash && affordable.some((a) => a.id === 'TRADE')
        ? 'TRADE'
        : favoredAffordable?.id ?? affordable[0]?.id ?? 'SAVE';

  const fallbackDef = ACTION_CATALOG.find((a) => a.id === fallbackAction) ?? ACTION_CATALOG[0];

  const fallback: StrategicHintResult = {
    recommendedAction: fallbackAction,
    hintText:
      run.remainingAp === 0
        ? 'You have spent all Action Points for today—tap Finish Shift & See Outcome to lock in your contribution.'
        : `Try ${fallbackDef.label} (${fallbackDef.apCost} AP): it advances today’s ${INDICATOR_META[challenge.targetMetric].label} goal (${run.localIndicators[challenge.targetMetric]}/${challenge.targetThreshold}) while preserving liquid cash.`,
    microbizReasoning: fallbackDef.microbizPrinciple,
    source: 'deterministic_fallback',
    modelUsed: 'zen-town-microbiz-advisor',
  };

  if (!client || run.remainingAp <= 0 || affordable.length === 0) {
    return fallback;
  }

  const prompt = [
    `Objective: Reach ${INDICATOR_META[challenge.targetMetric].label} >= ${challenge.targetThreshold} (currently ${run.localIndicators[challenge.targetMetric]}).`,
    `Remaining AP: ${run.remainingAp}/${run.maxAp}. Cash: ${run.playerCash.toFixed(2)} ZC. Supplies: ${run.playerSupplies} crates.`,
    `Affordable Actions: ${affordable.map((a) => `${a.id} (${a.apCost} AP, cash ${a.cashDelta}, supplies ${a.supplyUnitsDelta})`).join(', ')}.`,
    `Prior Actions Taken: ${run.actions.map((a) => a.actionId).join(', ') || 'None yet'}.`,
  ].join('\n');

  const schema = {
    type: Type.OBJECT,
    properties: {
      recommendedAction: { type: Type.STRING },
      hintText: { type: Type.STRING },
      microbizReasoning: { type: Type.STRING },
    },
    required: ['recommendedAction', 'hintText', 'microbizReasoning'],
  };

  const models: Array<{ id: string; source: 'gemma' | 'gemini' }> = [
    { id: ZEN_AI_MODELS.GEMMA_PRIMARY, source: 'gemma' },
    { id: ZEN_AI_MODELS.GEMINI_FALLBACK, source: 'gemini' },
  ];

  for (const m of models) {
    try {
      const raw = await generateJsonWithTimeout(
        client,
        m.id,
        prompt,
        'You are Sunny, the friendly small-business advisor in Zen Town. Suggest ONE valid affordable action from the provided list and give a warm, concise strategic hint without inventing numbers or altering game scores.',
        schema
      );
      if (!raw) continue;
      const parsed = JSON.parse(raw) as {
        recommendedAction?: string;
        hintText?: string;
        microbizReasoning?: string;
      };
      const validChoice = affordable.find((a) => a.id === parsed.recommendedAction);
      if (validChoice && parsed.hintText) {
        return {
          recommendedAction: validChoice.id,
          hintText: truncateClean(parsed.hintText, 190),
          microbizReasoning: truncateClean(
            parsed.microbizReasoning || validChoice.microbizPrinciple,
            130
          ),
          source: m.source,
          modelUsed: m.id,
        };
      }
    } catch {
      // Fall through cleanly
    }
  }

  return fallback;
}

export async function generateOutcomeExplanation(
  challenge: DailyChallenge,
  run: PlayerDailyRun,
  town: CollectiveTownState,
  client: GoogleGenAI | null
): Promise<string | null> {
  if (!client) return null;

  const schema = {
    type: Type.OBJECT,
    properties: {
      explanation: { type: Type.STRING },
    },
    required: ['explanation'],
  };

  const prompt = [
    `Challenge: ${challenge.title}. Objective Met: ${run.objectiveMet ? 'Yes' : 'Partial progress'}.`,
    `Actions: ${run.actions.map((a) => a.actionId).join(' -> ')}.`,
    `Town Indicators: Prosperity ${town.indicators.prosperity}, Happiness ${town.indicators.happiness}, Supplies ${town.indicators.supplies}, Sustainability ${town.indicators.sustainability}, Innovation ${town.indicators.innovation}.`,
    `Note: Do not change or invent scores; explain why today's strategy helped the town.`,
  ].join('\n');

  for (const model of [ZEN_AI_MODELS.GEMMA_PRIMARY, ZEN_AI_MODELS.GEMINI_FALLBACK]) {
    try {
      const raw = await generateJsonWithTimeout(
        client,
        model,
        prompt,
        'Summarize how the player’s sequence of actions helped Zen Town today in 1–2 warm, clear sentences.',
        schema,
        8000
      );
      if (!raw) continue;
      const parsed = JSON.parse(raw) as { explanation?: string };
      if (parsed.explanation) {
        return truncateClean(parsed.explanation, 220);
      }
    } catch {
      // Safe deterministic fallback handled by finalizePlayerDay
    }
  }

  return null;
}
