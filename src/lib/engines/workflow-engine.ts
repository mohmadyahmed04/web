// SUB ZERO X OS — Workflow State Machine & Business Rules Engine
// Enforces valid state transitions, circular dependency prevention, and strict lead qualification.

export const VALID_TASK_TRANSITIONS: Record<string, string[]> = {
  backlog: ["todo", "in_progress", "cancelled"],
  todo: ["in_progress", "blocked", "cancelled"],
  in_progress: ["blocked", "in_review", "done", "cancelled"],
  blocked: ["todo", "in_progress", "cancelled"],
  in_review: ["in_progress", "done", "blocked"],
  done: ["in_review"], // reopen only via review
  cancelled: ["backlog"],
};

export const VALID_STRATEGY_TRANSITIONS: Record<string, string[]> = {
  draft: ["approved", "archived"],
  approved: ["archived", "draft"],
  archived: ["draft"],
};

export const VALID_REPORT_TRANSITIONS: Record<string, string[]> = {
  draft: ["submitted"],
  submitted: ["reviewed", "approved", "draft"],
  reviewed: ["approved", "draft"],
  approved: [], // immutable once approved & snapshotted
};

export const VALID_DECISION_TRANSITIONS: Record<string, string[]> = {
  pending: ["approved", "rejected"],
  approved: ["implemented"],
  implemented: ["reviewed"],
  rejected: ["pending"],
  reviewed: [],
};

export function isValidTransition(
  machine: Record<string, string[]>,
  fromStatus: string,
  toStatus: string
): boolean {
  if (fromStatus === toStatus) return true;
  const allowed = machine[fromStatus];
  if (!allowed) return false;
  return allowed.includes(toStatus);
}

/**
 * Prevents circular task dependencies (A -> B -> ... -> A) using DFS.
 */
export function wouldCreateCircularDependency(
  edges: Array<{ task_id: string; depends_on_task_id: string }>,
  taskId: string,
  newDependsOnId: string
): boolean {
  if (taskId === newDependsOnId) return true;
  const adj = new Map<string, string[]>();
  for (const e of edges) {
    const list = adj.get(e.task_id) ?? [];
    list.push(e.depends_on_task_id);
    adj.set(e.task_id, list);
  }
  const existing = adj.get(taskId) ?? [];
  adj.set(taskId, [...existing, newDependsOnId]);

  const visited = new Set<string>();
  const stack = [newDependsOnId];
  while (stack.length > 0) {
    const curr = stack.pop()!;
    if (curr === taskId) return true;
    if (visited.has(curr)) continue;
    visited.add(curr);
    for (const next of adj.get(curr) ?? []) {
      stack.push(next);
    }
  }
  return false;
}

export interface LeadQualificationInput {
  isVerified: boolean;
  segment: string | null | undefined;
  needEvidence: string | null | undefined;
  productInterest: string | null | undefined;
  phone: string | null | undefined;
  estimatedPurchaseDate: string | null | undefined;
}

/**
 * Business Rule (§12): Scoring alone does NOT qualify a lead.
 * Qualification requires verified info, ICP segment, defined need, product suitability,
 * valid contact info, and estimated purchase date.
 */
export function validateLeadQualification(input: LeadQualificationInput): {
  qualified: boolean;
  missingFields: string[];
} {
  const missing: string[] = [];
  if (!input.isVerified) missing.push("is_verified");
  if (!input.segment || !input.segment.trim()) missing.push("segment (ICP fit)");
  if (!input.needEvidence || !input.needEvidence.trim()) missing.push("need_evidence");
  if (!input.productInterest || !input.productInterest.trim()) missing.push("product_interest");
  if (!input.phone || !input.phone.trim()) missing.push("valid_contact_phone");
  if (!input.estimatedPurchaseDate || !input.estimatedPurchaseDate.trim()) {
    missing.push("estimated_purchase_date");
  }
  return { qualified: missing.length === 0, missingFields: missing };
}

/**
 * Monetary precision helper (avoids IEEE-754 floating point drift by operating in piasters/cents).
 */
export function toPiasters(egp: number): number {
  return Math.round(egp * 100);
}

export function fromPiasters(piasters: number): number {
  return piasters / 100;
}

export function validatePaymentAllocation(params: {
  invoiceTotalEgp: number;
  alreadyAllocatedEgp: number;
  newAllocationEgp: number;
}): { ok: boolean; error?: string; remainingEgp: number } {
  const totalP = toPiasters(params.invoiceTotalEgp);
  const usedP = toPiasters(params.alreadyAllocatedEgp);
  const addP = toPiasters(params.newAllocationEgp);

  if (addP <= 0) {
    return { ok: false, error: "Allocation must be greater than 0 EGP", remainingEgp: fromPiasters(totalP - usedP) };
  }
  if (usedP + addP > totalP) {
    return {
      ok: false,
      error: `Over-allocation prevented: remaining invoice balance is ${fromPiasters(totalP - usedP)} EGP`,
      remainingEgp: fromPiasters(totalP - usedP),
    };
  }
  return { ok: true, remainingEgp: fromPiasters(totalP - usedP - addP) };
}
