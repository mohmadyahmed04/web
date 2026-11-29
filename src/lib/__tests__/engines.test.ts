import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  safeDivide,
  computeKpiStatus,
  computeBusinessHealth,
  simulateRevenue,
  computeIceScore,
  computeFinancialSummary,
} from "../engines/kpi-engine.ts";
import {
  computeLeadScore,
  computeStageProbability,
  computeWeightedOpenValue,
  computeReceivableBalance,
} from "../engines/crm-engine.ts";
import { hasPermission, canAccessChannel } from "../auth/rbac.ts";

describe("Centralized KPI Engine", () => {
  it("returns null (N/A) on zero denominator or missing inputs", () => {
    assert.equal(safeDivide(100, 0), null);
    assert.equal(safeDivide(null, 10), null);
    assert.equal(safeDivide(100, null), null);
    assert.equal(safeDivide(250, 5), 50);
  });

  it("never invents Business Health Score when fewer than 3 KPIs have verified actuals", () => {
    const res = computeBusinessHealth([
      { actual: 10, target: 10 },
      { actual: null, target: 20 },
      { actual: null, target: 30 },
    ]);
    assert.equal(res.status, "insufficient_data");
    assert.equal(res.pctOnTrack, null);
  });

  it("matches exact Excel Revenue Model ROUNDUP formulas for Base 250k scenario", () => {
    // From SUB_ZERO_X_KPI_Dashboard.xlsx -> Revenue model Row 7 (Base, 250,000 EGP):
    // Deals=5, Quotes=20, Qualified=34, Leads=114, Attempts=570, CAC budget=12,500, Units=5
    const sim = simulateRevenue({
      targetRevenue: 250000,
      aovEgp: 50000,
      winRate: 0.25,
      quotationRate: 0.6,
      qualificationRate: 0.3,
      outreachConversion: 0.2,
      cacEgp: 2500,
      contributionMarginPct: 0.28,
      unitsPerDeal: 1,
      availableCapacityUnits: 15,
    });
    assert.equal(sim.requiredDeals, 5);
    assert.equal(sim.requiredQuotations, 20);
    assert.equal(sim.requiredQualified, 34);
    assert.equal(sim.requiredLeads, 114);
    assert.equal(sim.requiredAttempts, 570);
    assert.equal(sim.estimatedCacBudget, 12500);
    assert.equal(sim.exceedsCapacity, false);
  });

  it("flags targets exceeding available manufacturing capacity", () => {
    const sim = simulateRevenue({
      targetRevenue: 1000000,
      aovEgp: 50000,
      winRate: 0.25,
      quotationRate: 0.6,
      qualificationRate: 0.3,
      outreachConversion: 0.2,
      cacEgp: 2500,
      contributionMarginPct: 0.28,
      unitsPerDeal: 1,
      availableCapacityUnits: 15,
    });
    assert.equal(sim.requiredUnits, 20);
    assert.equal(sim.exceedsCapacity, true);
  });

  it("strictly isolates personal debt (7,000 EGP) from marketing spend (8,269 EGP)", () => {
    const fin = computeFinancialSummary({
      approvedHistoricalBudget: 16000,
      expenses: [
        { amount_egp: 4150, classification: "marketing_expense" },
        { amount_egp: 300, classification: "marketing_expense" },
        { amount_egp: 2820, classification: "ai_subscription" },
        { amount_egp: 999, classification: "ai_subscription" },
        { amount_egp: 7000, classification: "personal_debt" },
      ],
      confirmedCash: null,
    });
    assert.equal(fin.marketingSpend, 8269);
    assert.equal(fin.personalDebtTotal, 7000);
    assert.equal(fin.remainingWithoutDebt, 7731);
    assert.equal(fin.remainingWithDebt, 731);
    assert.equal(fin.confirmedCash, null);
  });

  it("computes ICE score and KPI status accurately", () => {
    assert.equal(computeIceScore(9, 8, 7), 8);
    assert.equal(computeKpiStatus(10, 10), "green");
    assert.equal(computeKpiStatus(8, 10), "yellow");
    assert.equal(computeKpiStatus(5, 10), "red");
    assert.equal(computeKpiStatus(null, 10), "insufficient_data");
  });
});

describe("Centralized CRM Scoring & Pipeline Engine", () => {
  it("computes 0-100 lead score and HOT/WARM/NURTURE/UNVERIFIED classification", () => {
    const hot = computeLeadScore({ icp: 18, need: 22, timing: 15, fit: 12, decision: 8, value: 8, isVerified: true });
    assert.equal(hot.score, 83);
    assert.equal(hot.classification, "HOT");

    const unverified = computeLeadScore({ icp: 18, need: 22, timing: 15, fit: 12, decision: 8, value: 8, isVerified: false });
    assert.equal(unverified.classification, "UNVERIFIED");

    const incomplete = computeLeadScore({ icp: 18, need: null, timing: 15, fit: 12, decision: 8, value: 8, isVerified: true });
    assert.equal(incomplete.score, null);
    assert.equal(incomplete.classification, "UNVERIFIED");
  });

  it("computes exact stage probabilities, weighted open pipeline, and Athmari balance", () => {
    assert.equal(computeStageProbability("Open", "Quotation"), 0.6);
    assert.equal(computeStageProbability("Won", "Won"), 0);
    assert.equal(computeWeightedOpenValue("Open", "Quotation", 50000), 30000);
    assert.equal(computeReceivableBalance(21450, 4600), 16850);
  });
});

describe("RBAC Permissions & Channel Security", () => {
  it("enforces least-privilege access on sensitive product costs and financial records", () => {
    assert.equal(hasPermission(["ceo"], "products.view_costs"), true);
    assert.equal(hasPermission(["finance_employee"], "products.view_costs"), true);
    assert.equal(hasPermission(["sales_rep"], "products.view_costs"), false);
    assert.equal(hasPermission(["admin"], "products.view_costs"), false);
    assert.equal(hasPermission(["admin"], "finance.view"), false);
    assert.equal(hasPermission(["general_employee"], "crm.view"), false);
  });

  it("restricts private channel access properly", () => {
    assert.equal(canAccessChannel(["ceo"], ["finance_employee"]), true);
    assert.equal(canAccessChannel(["finance_employee"], ["ceo", "finance_employee"]), true);
    assert.equal(canAccessChannel(["general_employee"], ["ceo", "finance_employee"]), false);
  });
});
