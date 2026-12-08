import {
  AppliedActionRecord,
  DailyChallenge,
  MicroBizLedgerReport,
  MicroBizLineItem,
  TownIndicators,
  TownInvoiceScenario,
} from './types';

/**
 * Zen Town MicroBiz Financial & Sustainability Bridge
 *
 * Implements the same integer-subunit precision model as Dr. T MicroBiz PayFlow
 * (`src/services/payflowMath.ts`) without floating-point drift, keeping the Devvit
 * workspace cleanly self-contained while remaining 100% numerically compatible.
 */
export const ZEN_SUBUNIT_FACTOR = 100;

export function roundZenMoney(amount: number): number {
  if (!Number.isFinite(amount) || Number.isNaN(amount)) return 0;
  return Math.round(amount * ZEN_SUBUNIT_FACTOR) / ZEN_SUBUNIT_FACTOR;
}

export function formatZenCoins(amount: number): string {
  const safe = roundZenMoney(amount);
  return `${safe.toFixed(2)} ZC`;
}

export interface InvoiceMathResult {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  total: number;
}

export function calculateTownInvoiceCashflow(
  items: MicroBizLineItem[],
  discountRatePercent: number = 0,
  taxRatePercent: number = 0
): InvoiceMathResult {
  let subtotalSubunits = 0;
  for (const item of items) {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const unitSubunits = Math.round((Number(item.unitPriceCopyOrUnit ?? item.unitCost) || 0) * ZEN_SUBUNIT_FACTOR);
    subtotalSubunits += Math.round(qty * unitSubunits);
  }

  const subtotal = subtotalSubunits / ZEN_SUBUNIT_FACTOR;
  const safeDiscount = Math.min(100, Math.max(0, discountRatePercent || 0));
  const discountSubunits = Math.round((subtotalSubunits * safeDiscount) / 100);
  const discountAmount = discountSubunits / ZEN_SUBUNIT_FACTOR;

  const taxableSubunits = Math.max(0, subtotalSubunits - discountSubunits);
  const taxableAmount = taxableSubunits / ZEN_SUBUNIT_FACTOR;

  const safeTax = Math.max(0, taxRatePercent || 0);
  const taxSubunits = Math.round((taxableSubunits * safeTax) / 100);
  const taxAmount = taxSubunits / ZEN_SUBUNIT_FACTOR;

  const total = (taxableSubunits + taxSubunits) / ZEN_SUBUNIT_FACTOR;

  return {
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    total,
  };
}

// Type guard extension helper cleanly ignored by TS while matching MicroBizLineItem
declare module './types' {
  interface MicroBizLineItem {
    unitPriceCopyOrUnit?: number;
  }
}

export function buildTownInvoiceScenario(params: {
  invoiceCode: string;
  vendorName: string;
  category: TownInvoiceScenario['category'];
  summary: string;
  items: MicroBizLineItem[];
  discountPercent: number;
  taxPercent: number;
  recommendedAction: TownInvoiceScenario['recommendedAction'];
  dueLabel: string;
}): TownInvoiceScenario {
  const math = calculateTownInvoiceCashflow(
    params.items,
    params.discountPercent,
    params.taxPercent
  );

  return {
    invoiceCode: params.invoiceCode,
    vendorName: params.vendorName,
    category: params.category,
    summary: params.summary,
    items: params.items,
    discountPercent: params.discountPercent,
    taxPercent: params.taxPercent,
    computedSubtotal: math.subtotal,
    computedDiscount: math.discountAmount,
    computedTax: math.taxAmount,
    computedTotal: math.total,
    recommendedAction: params.recommendedAction,
    dueLabel: params.dueLabel,
  };
}

export function scoreBusinessSustainability(indicators: TownIndicators, netCashFlow: number): number {
  const envWeight = indicators.sustainability * 0.45;
  const supplyWeight = indicators.supplies * 0.2;
  const innovationWeight = indicators.innovation * 0.2;
  const prosperityWeight = indicators.prosperity * 0.15;
  const liquidityAdjust = netCashFlow >= 0 ? 6 : -6;
  return Math.max(0, Math.min(100, Math.round(envWeight + supplyWeight + innovationWeight + prosperityWeight + liquidityAdjust)));
}

export function evaluateTownLedger(
  challenge: DailyChallenge,
  actions: AppliedActionRecord[],
  closingCash: number,
  closingSupplies: number,
  finalIndicators: TownIndicators
): MicroBizLedgerReport {
  let revenueSubunits = 0;
  let expenseSubunits = 0;

  for (const act of actions) {
    const deltaSubunits = Math.round(act.cashDelta * ZEN_SUBUNIT_FACTOR);
    if (deltaSubunits >= 0) {
      revenueSubunits += deltaSubunits;
    } else {
      expenseSubunits += Math.abs(deltaSubunits);
    }
  }

  for (const ev of challenge.events) {
    const evSubunits = Math.round(ev.cashDelta * ZEN_SUBUNIT_FACTOR);
    if (evSubunits >= 0) {
      revenueSubunits += evSubunits;
    } else {
      expenseSubunits += Math.abs(evSubunits);
    }
  }

  const totalRevenue = revenueSubunits / ZEN_SUBUNIT_FACTOR;
  const totalExpenses = expenseSubunits / ZEN_SUBUNIT_FACTOR;
  const netCashFlow = (revenueSubunits - expenseSubunits) / ZEN_SUBUNIT_FACTOR;
  const invoiceTotal = Math.max(1, challenge.invoiceScenario.computedTotal);
  const workingCapitalRatio = roundZenMoney(closingCash / invoiceTotal);
  const sustainabilityScore = scoreBusinessSustainability(finalIndicators, netCashFlow);

  const liquidityStatus: MicroBizLedgerReport['liquidityStatus'] =
    workingCapitalRatio >= 1.5 && netCashFlow >= -5
      ? 'Healthy Reserve'
      : workingCapitalRatio >= 0.9
        ? 'Balanced Operations'
        : 'Tight Cash Flow';

  const notes: string[] = [];
  if (netCashFlow >= 0) {
    notes.push(`Positive daily cash flow (+${formatZenCoins(netCashFlow)}) strengthens Zen Town working reserves.`);
  } else {
    notes.push(`Net daily investment (${formatZenCoins(netCashFlow)}) funded long-term town growth from reserves.`);
  }
  if (closingSupplies >= 10) {
    notes.push(`Essential supply stock ended strong (${closingSupplies} crates), preventing shortage penalties.`);
  } else {
    notes.push(`Low remaining supply buffer (${closingSupplies} crates) suggests tomorrow's shift should prioritize RESTOCK or TRADE.`);
  }
  notes.push(
    `MicroBiz Sustainability Index: ${sustainabilityScore}/100 against invoice ${challenge.invoiceScenario.invoiceCode} (${formatZenCoins(challenge.invoiceScenario.computedTotal)}).`
  );

  return {
    openingCash: roundZenMoney(challenge.startingCash),
    totalRevenue,
    totalExpenses,
    netCashFlow,
    closingCash: roundZenMoney(closingCash),
    openingSupplies: challenge.startingSupplyUnits,
    closingSupplies,
    invoiceTotal: challenge.invoiceScenario.computedTotal,
    workingCapitalRatio,
    sustainabilityScore,
    liquidityStatus,
    notes,
  };
}
