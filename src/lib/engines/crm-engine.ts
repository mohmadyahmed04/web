// SUB ZERO X OS — Centralized CRM Scoring & Weighted Pipeline Engine
// Mirrors exact formulas from SUB_ZERO_X_CRM.xlsx (Guide & Pipeline worksheets).

export const CRM_SALES_STAGES = [
  "Identified",
  "Contacted",
  "Responded",
  "Qualified",
  "Discovery",
  "Recommended",
  "Quotation",
  "Negotiation",
  "Won",
  "Lost",
  "Payment Collected",
  "Delivered",
  "After-Sales",
  "Referral",
] as const;

export type CrmSalesStage = (typeof CRM_SALES_STAGES)[number];

export const STAGE_PROBABILITIES: Record<string, number> = {
  Identified: 0.05,
  Contacted: 0.1,
  Responded: 0.15,
  Qualified: 0.25,
  Discovery: 0.35,
  Recommended: 0.45,
  Quotation: 0.6,
  Negotiation: 0.75,
};

export interface LeadScoreInputs {
  icp: number | null;      // 0..20
  need: number | null;     // 0..25
  timing: number | null;   // 0..20
  fit: number | null;      // 0..15
  decision: number | null; // 0..10
  value: number | null;    // 0..10
  isVerified: boolean;
}

export type LeadClassification = "HOT" | "WARM" | "NURTURE" | "UNVERIFIED";

export function computeLeadScore(inputs: LeadScoreInputs): {
  score: number | null;
  classification: LeadClassification;
} {
  const factors = [
    inputs.icp,
    inputs.need,
    inputs.timing,
    inputs.fit,
    inputs.decision,
    inputs.value,
  ];
  const allPresent = factors.every((v) => v !== null && v !== undefined && Number.isFinite(v));
  const score = allPresent
    ? (factors as number[]).reduce((sum, n) => sum + n, 0)
    : null;

  if (!inputs.isVerified || score === null) {
    return { score, classification: "UNVERIFIED" };
  }
  if (score >= 75) return { score, classification: "HOT" };
  if (score >= 50) return { score, classification: "WARM" };
  return { score, classification: "NURTURE" };
}

export function computeStageProbability(
  commercialStatus: string,
  salesStage: string
): number {
  if (commercialStatus !== "Open") return 0;
  return STAGE_PROBABILITIES[salesStage] ?? 0;
}

export function computeWeightedOpenValue(
  commercialStatus: string,
  salesStage: string,
  opportunityValueEgp: number | null
): number {
  if (commercialStatus !== "Open" || opportunityValueEgp === null) return 0;
  return Math.round(opportunityValueEgp * computeStageProbability(commercialStatus, salesStage));
}

export function computeReceivableBalance(
  dueEgp: number | null,
  collectedEgp: number | null
): number | null {
  if (dueEgp === null || collectedEgp === null) return null;
  return dueEgp - collectedEgp;
}
