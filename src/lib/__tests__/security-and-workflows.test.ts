import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  hasPermission,
  canAccessChannel,
  canModifyUserRole,
} from "../auth/rbac.ts";
import {
  isValidTransition,
  VALID_TASK_TRANSITIONS,
  VALID_REPORT_TRANSITIONS,
  VALID_STRATEGY_TRANSITIONS,
  wouldCreateCircularDependency,
  validateLeadQualification,
  validatePaymentAllocation,
} from "../engines/workflow-engine.ts";

describe("Override §14 — Mandatory Zero-Trust Authorization & Denial Scenarios", () => {
  it("Denial #4: Sales Rep & Sales Manager are denied manufacturing costs", () => {
    assert.equal(hasPermission(["sales_rep"], "products.view_costs"), false);
    assert.equal(hasPermission(["sales_manager"], "products.view_costs"), false);
    assert.equal(hasPermission(["finance_employee"], "products.view_costs"), true);
    assert.equal(hasPermission(["ceo"], "products.view_costs"), true);
  });

  it("Denial #5: General Employee, Sales, CMO, and Admin are denied salary/compensation info", () => {
    assert.equal(hasPermission(["general_employee"], "hr.view_compensation"), false);
    assert.equal(hasPermission(["sales_rep"], "hr.view_compensation"), false);
    assert.equal(hasPermission(["cmo"], "hr.view_compensation"), false);
    assert.equal(hasPermission(["admin"], "hr.view_compensation"), false);
    assert.equal(hasPermission(["ceo"], "hr.view_compensation"), true);
  });

  it("Denial #6: CMO & Admin are denied personal debt_records (7,000 EGP)", () => {
    assert.equal(hasPermission(["cmo"], "finance.view_debt"), false);
    assert.equal(hasPermission(["admin"], "finance.view_debt"), false);
    assert.equal(hasPermission(["sales_manager"], "finance.view_debt"), false);
    assert.equal(hasPermission(["finance_employee"], "finance.view_debt"), true);
    assert.equal(hasPermission(["ceo"], "finance.view_debt"), true);
  });

  it("Denial #7 & #20: No user (not even Admin or CEO) may modify their own role / self-escalate", () => {
    assert.equal(canModifyUserRole("emp-admin", "emp-admin", ["admin"]), false);
    assert.equal(canModifyUserRole("emp-ceo", "emp-ceo", ["ceo"]), false);
    assert.equal(canModifyUserRole("emp-emp", "emp-emp", ["general_employee"]), false);
    assert.equal(canModifyUserRole("emp-admin", "emp-emp", ["admin"]), true);
    assert.equal(canModifyUserRole("emp-emp", "emp-sales", ["general_employee"]), false);
  });

  it("Denial #9: General Employee, Sales, Production, and Admin are denied executive dashboard aggregations", () => {
    assert.equal(hasPermission(["general_employee"], "executive.view"), false);
    assert.equal(hasPermission(["sales_rep"], "executive.view"), false);
    assert.equal(hasPermission(["production_manager"], "executive.view"), false);
    assert.equal(hasPermission(["admin"], "executive.view"), false);
    assert.equal(hasPermission(["ceo"], "executive.view"), true);
    assert.equal(hasPermission(["cmo"], "executive.view"), true);
  });

  it("Denial #3: Sales Rep lacks crm.view_all (enforcing record-level owner_id isolation)", () => {
    assert.equal(hasPermission(["sales_rep"], "crm.view"), true);
    assert.equal(hasPermission(["sales_rep"], "crm.view_all"), false);
    assert.equal(hasPermission(["sales_manager"], "crm.view_all"), true);
  });

  it("Denial #12 & #13: Private channel requires explicit active channel_members membership", () => {
    assert.equal(canAccessChannel(true, false), false);
    assert.equal(canAccessChannel(true, true), true);
    assert.equal(canAccessChannel(false, false), true);
  });

  it("Admin does NOT automatically receive finance.view or crm.view", () => {
    assert.equal(hasPermission(["admin"], "finance.view"), false);
    assert.equal(hasPermission(["admin"], "crm.view"), false);
    assert.equal(hasPermission(["admin"], "admin.manage"), true);
  });
});

describe("Workflow State Machines, Lead Qualification & Monetary Integrity", () => {
  it("enforces valid Task, Strategy, and immutable Approved Report transitions", () => {
    assert.equal(isValidTransition(VALID_TASK_TRANSITIONS, "todo", "in_progress"), true);
    assert.equal(isValidTransition(VALID_TASK_TRANSITIONS, "backlog", "done"), false);
    assert.equal(isValidTransition(VALID_REPORT_TRANSITIONS, "approved", "draft"), false);
    assert.equal(isValidTransition(VALID_STRATEGY_TRANSITIONS, "draft", "approved"), true);
  });

  it("prevents circular task dependencies (A -> B -> C -> A)", () => {
    const edges = [
      { task_id: "t1", depends_on_task_id: "t2" },
      { task_id: "t2", depends_on_task_id: "t3" },
    ];
    assert.equal(wouldCreateCircularDependency(edges, "t3", "t1"), true);
    assert.equal(wouldCreateCircularDependency(edges, "t1", "t1"), true);
    assert.equal(wouldCreateCircularDependency(edges, "t3", "t4"), false);
  });

  it("Scenario #6: Lead missing mandatory qualification fields cannot be qualified by score alone", () => {
    const incomplete = validateLeadQualification({
      isVerified: true,
      segment: "Supermarkets",
      needEvidence: "Opening branch in Nasr City",
      productInterest: "Double-Door Beverage",
      phone: null, // missing phone
      estimatedPurchaseDate: null, // missing date
    });
    assert.equal(incomplete.qualified, false);
    assert.equal(incomplete.missingFields.length, 2);

    const complete = validateLeadQualification({
      isVerified: true,
      segment: "Supermarkets",
      needEvidence: "Opening branch in Nasr City",
      productInterest: "Double-Door Beverage",
      phone: "+201000000000",
      estimatedPurchaseDate: "2026-12-20",
    });
    assert.equal(complete.qualified, true);
  });

  it("Scenario #9: Payment allocation uses precise integer piasters and blocks over-allocation", () => {
    const partial = validatePaymentAllocation({
      invoiceTotalEgp: 21450,
      alreadyAllocatedEgp: 4600,
      newAllocationEgp: 5400,
    });
    assert.equal(partial.ok, true);
    assert.equal(partial.remainingEgp, 11450);

    const over = validatePaymentAllocation({
      invoiceTotalEgp: 21450,
      alreadyAllocatedEgp: 4600,
      newAllocationEgp: 20000,
    });
    assert.equal(over.ok, false);
  });
});
