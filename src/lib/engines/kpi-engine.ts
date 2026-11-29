// SUB ZERO X OS — Centralized KPI & Revenue Reverse Engineering Engine
// Single source of truth for all business, marketing, financial, and simulator formulas.
// Strict Data Integrity: returns null (rendered as "N/A") on missing inputs or zero denominators.

export type ScenarioName = "Conservative" | "Base" | "Aggressive";

export interface ForecastAssumption {
  scenario: ScenarioName;
  aov_egp: number;
  quote_win_rate: number;
  quote_per_qualified: number;
  qualification_rate: number;
  lead_per_attempt: number;
  cac_egp: number;
  units_per_deal: number;
}

export interface RevenueSimulationInput {
  targetRevenue: number;
  aovEgp: number;
  winRate: number;            // 0..1
  quotationRate: number;      // 0..1 (quote / qualified)
  qualificationRate: number;  // 0..1 (qualified / leads)
  outreachConversion: number; // 0..1 (leads / outreach attempts)
  cacEgp: number;
  contributionMarginPct: number; // 0..1
  unitsPerDeal: number;
  availableCapacityUnits: number;
}

export interface RevenueSimulationResult {
  requiredDeals: number | null;
  requiredQuotations: number | null;
  requiredQualified: number | null;
  requiredLeads: number | null;
  requiredAttempts: number | null;
  estimatedCacBudget: number | null;
  estimatedContributionMargin: number | null;
  requiredUnits: number | null;
  exceedsCapacity: boolean;
  capacityUtilizationPct: number | null;
}

export function safeDivide(
  numerator: number | null | undefined,
  denominator: number | null | undefined
): number | null {
  if (
    numerator === null ||
    numerator === undefined ||
    denominator === null ||
    denominator === undefined ||
    !Number.isFinite(numerator) ||
    !Number.isFinite(denominator) ||
    denominator === 0
  ) {
    return null;
  }
  return numerator / denominator;
}

export function safeSubtract(
  a: number | null | undefined,
  b: number | null | undefined
): number | null {
  if (
    a === null ||
    a === undefined ||
    b === null ||
    b === undefined ||
    !Number.isFinite(a) ||
    !Number.isFinite(b)
  ) {
    return null;
  }
  return a - b;
}

export function computeKpiStatus(
  actual: number | null | undefined,
  target: number | null | undefined,
  lowerIsBetter = false
): "green" | "yellow" | "red" | "insufficient_data" {
  if (
    actual === null ||
    actual === undefined ||
    target === null ||
    target === undefined ||
    target === 0
  ) {
    return "insufficient_data";
  }
  const ratio = lowerIsBetter ? target / actual : actual / target;
  if (!Number.isFinite(ratio)) return "insufficient_data";
  if (ratio >= 1) return "green";
  if (ratio >= 0.8) return "yellow";
  return "red";
}

export function computeBusinessHealth(
  kpis: Array<{ actual: number | null; target: number | null; lowerIsBetter?: boolean }>
): {
  status: "healthy" | "watch" | "critical" | "insufficient_data";
  measuredCount: number;
  totalCount: number;
  greenCount: number;
  yellowCount: number;
  redCount: number;
  pctOnTrack: number | null;
} {
  let measuredCount = 0;
  let greenCount = 0;
  let yellowCount = 0;
  let redCount = 0;

  for (const k of kpis) {
    const st = computeKpiStatus(k.actual, k.target, k.lowerIsBetter);
    if (st === "insufficient_data") continue;
    measuredCount++;
    if (st === "green") greenCount++;
    else if (st === "yellow") yellowCount++;
    else redCount++;
  }

  // Never invent a Business Health Score when fewer than 3 KPIs have verified actuals
  if (measuredCount < 3) {
    return {
      status: "insufficient_data",
      measuredCount,
      totalCount: kpis.length,
      greenCount,
      yellowCount,
      redCount,
      pctOnTrack: null,
    };
  }

  const pctOnTrack = Math.round(((greenCount + yellowCount * 0.5) / measuredCount) * 100);
  const status = pctOnTrack >= 75 ? "healthy" : pctOnTrack >= 50 ? "watch" : "critical";
  return {
    status,
    measuredCount,
    totalCount: kpis.length,
    greenCount,
    yellowCount,
    redCount,
    pctOnTrack,
  };
}

export function simulateRevenue(input: RevenueSimulationInput): RevenueSimulationResult {
  const dealsRaw = safeDivide(input.targetRevenue, input.aovEgp);
  const requiredDeals = dealsRaw !== null ? Math.ceil(dealsRaw) : null;

  const quotesRaw = safeDivide(requiredDeals, input.winRate);
  const requiredQuotations = quotesRaw !== null ? Math.ceil(quotesRaw) : null;

  const qualifiedRaw = safeDivide(requiredQuotations, input.quotationRate);
  const requiredQualified = qualifiedRaw !== null ? Math.ceil(qualifiedRaw) : null;

  const leadsRaw = safeDivide(requiredQualified, input.qualificationRate);
  const requiredLeads = leadsRaw !== null ? Math.ceil(leadsRaw) : null;

  const attemptsRaw = safeDivide(requiredLeads, input.outreachConversion);
  const requiredAttempts = attemptsRaw !== null ? Math.ceil(attemptsRaw) : null;

  const estimatedCacBudget =
    requiredDeals !== null ? Math.round(requiredDeals * input.cacEgp) : null;

  const estimatedContributionMargin =
    input.contributionMarginPct > 0
      ? Math.round(input.targetRevenue * input.contributionMarginPct)
      : null;

  const requiredUnits =
    requiredDeals !== null ? Math.ceil(requiredDeals * input.unitsPerDeal) : null;

  const capacityUtilizationPct =
    requiredUnits !== null && input.availableCapacityUnits > 0
      ? Math.round((requiredUnits / input.availableCapacityUnits) * 100)
      : null;

  const exceedsCapacity =
    requiredUnits !== null &&
    input.availableCapacityUnits > 0 &&
    requiredUnits > input.availableCapacityUnits;

  return {
    requiredDeals,
    requiredQuotations,
    requiredQualified,
    requiredLeads,
    requiredAttempts,
    estimatedCacBudget,
    estimatedContributionMargin,
    requiredUnits,
    exceedsCapacity,
    capacityUtilizationPct,
  };
}

export function computeIceScore(impact: number, confidence: number, ease: number): number {
  return Math.round(((impact + confidence + ease) / 3) * 100) / 100;
}

export function computeFinancialSummary(params: {
  approvedHistoricalBudget: number;
  expenses: Array<{ amount_egp: number; classification: string }>;
  confirmedCash: number | null;
}) {
  const marketingSpend = params.expenses
    .filter((e) =>
      ["marketing_expense", "ai_subscription", "advertising"].includes(e.classification)
    )
    .reduce((sum, e) => sum + e.amount_egp, 0);

  const aiSubscriptionsTotal = params.expenses
    .filter((e) => e.classification === "ai_subscription")
    .reduce((sum, e) => sum + e.amount_egp, 0);

  const personalDebtTotal = params.expenses
    .filter((e) => e.classification === "personal_debt")
    .reduce((sum, e) => sum + e.amount_egp, 0);

  const remainingWithoutDebt = params.approvedHistoricalBudget - marketingSpend;
  const remainingWithDebt = params.approvedHistoricalBudget - marketingSpend - personalDebtTotal;
  const utilizationPct = safeDivide(marketingSpend, params.approvedHistoricalBudget);

  return {
    approvedHistoricalBudget: params.approvedHistoricalBudget,
    marketingSpend,
    aiSubscriptionsTotal,
    personalDebtTotal,
    remainingWithoutDebt,
    remainingWithDebt,
    utilizationPct: utilizationPct !== null ? Math.round(utilizationPct * 1000) / 10 : null,
    confirmedCash: params.confirmedCash,
  };
}
