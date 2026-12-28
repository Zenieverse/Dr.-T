import type { Express, Request, Response } from 'express';
import type { GoogleGenAI } from '@google/genai';

export type MorphoTwinCopilotTask = 'rheology_critique' | 'mta_spec' | 'outreach_draft';

interface MorphoTwinCopilotRequest {
  task?: MorphoTwinCopilotTask;
  prompt?: string;
  contextSummary?: string;
  profileName?: string;
  metricsSummary?: string;
  recipient?: {
    name?: string;
    organization?: string;
    track?: string;
    stage?: string;
  };
}

const VALID_TASKS: MorphoTwinCopilotTask[] = ['rheology_critique', 'mta_spec', 'outreach_draft'];
const MODEL_ID = 'gemini-helium';

function buildSystemInstruction(task: MorphoTwinCopilotTask): string {
  const baseDisclaimer =
    'You are a biofabrication and translational bioprinting research analyst assisting venture builders. ' +
    'Provide structured, quantitative, non-clinical research decision support only. Do not claim medical advice or regulatory approval.';

  if (task === 'rheology_critique') {
    return (
      `${baseDisclaimer} Analyze extrusion/support-bath/DLP rheology parameters, power-law shear stress, ` +
      'cell-viability risk, ~200 um oxygen diffusion limits, crosslink dose, and 4D swelling/actuation fidelity. ' +
      'Return concise Markdown with headings: ## Diagnosis, ## Risk Mitigations, ## Next Bench Experiments.'
    );
  }
  if (task === 'mta_spec') {
    return (
      `${baseDisclaimer} Draft a concise Material Transfer Agreement (MTA) and benchmark evaluation specification ` +
      'suitable for sharing with an academic perfusion core, CRO, or bioink partner. ' +
      'Include success criteria, viability/rheology acceptance gates, IP hygiene notes, and data deliverables in Markdown.'
    );
  }
  return (
    `${baseDisclaimer} Draft a concise, high-signal translational outreach email tailored to the specified grant track, ` +
    'consortium, perfusion core, or bioink partner. Avoid hype. Emphasize compatibility gates, diffusion control, ' +
    'benchmark metrics, and a concrete 20-minute technical ask. Return Subject line + body in plain Markdown.'
  );
}

function buildPrompt(body: MorphoTwinCopilotRequest, task: MorphoTwinCopilotTask): string {
  const parts: string[] = [
    `Task: ${task}`,
    `Active Profile: ${(body.profileName || 'Unspecified MorphoTwin Profile').slice(0, 160)}`,
  ];

  if (body.metricsSummary) {
    parts.push(`Computed Simulation Metrics:\n${String(body.metricsSummary).slice(0, 2800)}`);
  }
  if (body.contextSummary) {
    parts.push(`Brief & Technical Context:\n${String(body.contextSummary).slice(0, 2800)}`);
  }
  if (body.recipient) {
    const r = body.recipient;
    parts.push(
      `Target Contact:\n- Name: ${String(r.name || 'Program Lead').slice(0, 120)}\n` +
        `- Organization: ${String(r.organization || 'Partner Organization').slice(0, 160)}\n` +
        `- Track: ${String(r.track || 'Translational Partner').slice(0, 120)}\n` +
        `- Stage: ${String(r.stage || 'Targeted').slice(0, 60)}`
    );
  }
  if (body.prompt) {
    parts.push(`User Request:\n${String(body.prompt).slice(0, 2000)}`);
  }

  return parts.join('\n\n');
}

export function registerMorphoTwinRoutes(app: Express, getGemini: () => GoogleGenAI | null): void {
  app.get('/api/morphotwin/status', (_req: Request, res: Response) => {
    const configured = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
    res.json({
      ok: true,
      service: 'morphotwin-copilot',
      geminiConfigured: configured,
      model: configured ? MODEL_ID : null,
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/morphotwin/copilot', async (req: Request, res: Response) => {
    const body = (req.body || {}) as MorphoTwinCopilotRequest;
    const task = body.task;

    if (!task || !VALID_TASKS.includes(task)) {
      res.status(400).json({
        ok: false,
        configured: Boolean(process.env.GEMINI_API_KEY),
        error: 'Invalid copilot task. Expected rheology_critique, mta_spec, or outreach_draft.',
      });
      return;
    }

    const ai = getGemini();
    if (!ai) {
      res.status(503).json({
        ok: false,
        configured: false,
        mode: 'fallback_required',
        error: 'GEMINI_API_KEY is not configured on the server. Using deterministic local research fallback.',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_ID,
        system_instruction: buildSystemInstruction(task),
        input: buildPrompt(body, task),
        store: false,
      });

      const outputText = typeof interaction.output_text === 'string' ? interaction.output_text.trim() : '';
      if (!outputText) {
        res.status(502).json({
          ok: false,
          configured: true,
          mode: 'fallback_required',
          error: 'Model returned an empty response. Displaying deterministic local analysis instead.',
        });
        return;
      }

      res.json({
        ok: true,
        configured: true,
        mode: 'gemini',
        model: MODEL_ID,
        task,
        text: outputText,
        generatedAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Upstream Gemini request failed.';
      console.error('[API /api/morphotwin/copilot] Error:', message);
      res.status(502).json({
        ok: false,
        configured: true,
        mode: 'fallback_required',
        error: `Gemini call failed (${message.slice(0, 140)}). Using deterministic local fallback.`,
      });
    }
  });
}
