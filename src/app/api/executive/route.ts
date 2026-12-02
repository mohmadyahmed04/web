import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { requireAuth, logAudit } from "@/lib/auth/session";
import { computeBusinessHealth, computeFinancialSummary, safeDivide } from "@/lib/engines/kpi-engine";
import { computeWeightedOpenValue } from "@/lib/engines/crm-engine";

import { hasPermission } from "@/lib/auth/rbac";

export async function GET() {
  const auth = await requireAuth("executive.view");
  if ("error" in auth) return auth.error;

  const canViewDebt = hasPermission(auth.user.roles, "finance.view_debt");
  const db = getDb();
  const orgId = auth.user.organizationId;
  const org = db.prepare("SELECT * FROM organizations WHERE id = ?").get(orgId) as Record<string, unknown> | undefined;
  if (!org) {
    return NextResponse.json({ error: "Organization not found" }, { status: 404 });
  }

  const opps = db.prepare("SELECT * FROM opportunities").all() as Array<Record<string, unknown>>;
  const expenses = db
    .prepare(
      canViewDebt
        ? "SELECT * FROM expenses"
        : "SELECT * FROM expenses WHERE classification <> 'personal_debt'"
    )
    .all() as Array<{ amount_egp: number; classification: string }>;
  const kpis = db.prepare("SELECT * FROM kpi_definitions").all() as Array<Record<string, unknown>>;
  const objectives = db.prepare("SELECT * FROM objectives WHERE organization_id = ?").all(orgId) as Array<Record<string, unknown>>;
  const keyResults = db.prepare("SELECT * FROM key_results").all() as Array<Record<string, unknown>>;
  const tasks = db.prepare("SELECT * FROM tasks WHERE organization_id = ?").all(orgId) as Array<Record<string, unknown>>;
  const risks = db.prepare("SELECT * FROM risks WHERE status = 'open' ORDER BY CASE severity WHEN 'critical' THEN 1 WHEN 'high' THEN 2 ELSE 3 END").all();
  const pendingDecisions = db.prepare("SELECT * FROM decisions WHERE status = 'pending' ORDER BY deadline ASC").all();
  const openDq = db.prepare("SELECT * FROM data_quality_issues WHERE status = 'open' ORDER BY CASE severity WHEN 'critical' THEN 1 WHEN 'high' THEN 2 ELSE 3 END").all();
  const partners = db.prepare("SELECT * FROM partners").all() as Array<Record<string, unknown>>;
  const recentAudit = db.prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 12").all();
  const departments = db.prepare("SELECT * FROM departments").all() as Array<Record<string, unknown>>;

  // Real CRM aggregations (never fabricated)
  const wonOpps = opps.filter((o) => o.commercial_status === "Won");
  const openOpps = opps.filter((o) => o.commercial_status === "Open");
  const totalRevenue = wonOpps.reduce((s, o) => s + (Number(o.opportunity_value_egp) || 0), 0);
  const totalDue = opps.reduce((s, o) => s + (Number(o.due_egp) || 0), 0);
  const totalCollected = opps.reduce((s, o) => s + (Number(o.collected_egp) || 0), 0);
  const pipelineValue = openOpps.reduce((s, o) => s + (Number(o.opportunity_value_egp) || 0), 0);
  const weightedPipeline = openOpps.reduce(
    (s, o) =>
      s +
      computeWeightedOpenValue(
        String(o.commercial_status),
        String(o.sales_stage),
        o.opportunity_value_egp !== null ? Number(o.opportunity_value_egp) : null
      ),
    0
  );
  const qualifiedOpps = openOpps.filter((o) => Number(o.is_qualified) === 1).length;
  const activeDistributors = partners.filter((p) => p.activation_status === "active").length;

  const fin = computeFinancialSummary({
    approvedHistoricalBudget: 16000,
    expenses,
    confirmedCash: org.confirmed_available_cash_egp !== null ? Number(org.confirmed_available_cash_egp) : null,
  });

  // Objective progress calculated strictly from measurable Key Results
  const objProgressList = objectives.map((obj) => {
    const krs = keyResults.filter((kr) => kr.objective_id === obj.id);
    if (krs.length === 0) return 0;
    const totalW = krs.reduce((s, kr) => s + (Number(kr.weight) || 1), 0);
    const weighted = krs.reduce((s, kr) => {
      const pct = safeDivide(Number(kr.current_value) || 0, Number(kr.target_value) || 0);
      return s + Math.min(1, pct ?? 0) * (Number(kr.weight) || 1);
    }, 0);
    return totalW > 0 ? Math.round((weighted / totalW) * 100) : 0;
  });
  const overallStrategicProgress =
    objProgressList.length > 0
      ? Math.round(objProgressList.reduce((a, b) => a + b, 0) / objProgressList.length)
      : 0;

  const health = computeBusinessHealth(
    kpis.map((k) => ({
      actual: k.actual_90 !== null ? Number(k.actual_90) : k.actual_30 !== null ? Number(k.actual_30) : null,
      target: k.base_90 !== null ? Number(k.base_90) : k.base_30 !== null ? Number(k.base_30) : null,
    }))
  );

  // Department execution breakdown
  const deptPerformance = departments.map((d) => {
    const deptObjs = objectives.filter((o) => o.department_id === d.id);
    const deptTasks = tasks.filter((t) =>
      deptObjs.some((o) => o.id === t.objective_id)
    );
    const doneTasks = deptTasks.filter((t) => t.status === "done").length;
    return {
      id: d.id,
      name: d.name,
      nameAr: d.name_ar,
      objectivesCount: deptObjs.length,
      tasksTotal: deptTasks.length,
      tasksDone: doneTasks,
    };
  });

  const executiveKpis = [
    { key: "revenue", label: "Revenue (EGP)", labelAr: "الإيرادات المثبتة", actual: totalRevenue, target: null, baseline: 21450, unit: "EGP", period: "Incl. Historical", source: "Sales CRM", owner: "Sales / Finance", status: "historical" },
    { key: "collected_revenue", label: "Collected Revenue", labelAr: "الإيراد المحصّل", actual: totalCollected, target: totalDue || null, baseline: 4600, unit: "EGP", period: "Incl. Historical", source: "CRM / Finance", owner: "Finance", status: totalCollected < totalDue ? "yellow" : "green" },
    { key: "gross_profit", label: "Gross Profit", labelAr: "مجمل الربح", actual: null, target: null, baseline: null, unit: "EGP", period: "Pending BOM", source: "Finance (Week 1)", owner: "Finance", status: "insufficient_data" },
    { key: "contribution_margin", label: "Contribution Margin", labelAr: "هامش المساهمة", actual: null, target: null, baseline: null, unit: "EGP", period: "Pending BOM", source: "Finance (Week 1)", owner: "Finance", status: "insufficient_data" },
    { key: "net_profit", label: "Net Profit", labelAr: "صافي الربح", actual: null, target: null, baseline: null, unit: "EGP", period: "Pending Costs", source: "Finance", owner: "CEO / Finance", status: "insufficient_data" },
    { key: "sales_pipeline", label: "Open Sales Pipeline", labelAr: "قيمة خط المبيعات المفتوح", actual: pipelineValue, target: 250000, baseline: 0, unit: "EGP", period: "90-Day Base", source: "Sales CRM", owner: "Sales Manager", status: pipelineValue > 0 ? "yellow" : "red" },
    { key: "weighted_pipeline", label: "Weighted Pipeline", labelAr: "خط المبيعات المرجّح", actual: weightedPipeline, target: 100000, baseline: 0, unit: "EGP", period: "90-Day Base", source: "CRM Engine", owner: "Sales Manager", status: weightedPipeline > 0 ? "yellow" : "red" },
    { key: "qualified_opps", label: "Qualified Opportunities", labelAr: "الفرص المؤهلة المفتوحة", actual: qualifiedOpps, target: 24, baseline: 1, unit: "Opps", period: "90-Day Base", source: "Sales CRM", owner: "CMO / Sales", status: qualifiedOpps >= 12 ? "green" : qualifiedOpps > 0 ? "yellow" : "red" },
    { key: "active_distributors", label: "Active Distributors", labelAr: "الموزعون والشركاء النشطون", actual: activeDistributors, target: 5, baseline: 0, unit: "Partners", period: "90-Day Base", source: "Partnerships", owner: "Sales Manager", status: activeDistributors > 0 ? "yellow" : "red" },
    { key: "marketing_costs", label: "Marketing Costs (Excl. Debt)", labelAr: "تكاليف التسويق (دون الدين)", actual: fin.marketingSpend, target: 16000, baseline: 8269, unit: "EGP", period: "Historical Audit", source: "Budget Audit", owner: "CMO / Finance", status: "yellow" },
    { key: "budget_utilization", label: "Budget Utilization", labelAr: "نسبة استهلاك الميزانية", actual: fin.utilizationPct, target: 100, baseline: 51.7, unit: "%", period: "Historical Audit", source: "Budget Audit", owner: "Finance", status: "green" },
    { key: "strategic_progress", label: "Strategic OKR Progress", labelAr: "تقدم الأهداف الاستراتيجية", actual: overallStrategicProgress, target: 100, baseline: 0, unit: "%", period: "90-Day Cycle", source: "OKR Engine", owner: "CEO", status: overallStrategicProgress >= 70 ? "green" : "yellow" },
  ];

  return NextResponse.json({
    organization: org,
    overallStrategicProgress,
    businessHealth: health,
    executiveKpis,
    financialSummary: fin,
    cashCollection: { totalDue, totalCollected, balance: totalDue - totalCollected },
    departmentPerformance: deptPerformance,
    risks,
    blockedObjectives: objectives.filter((o) => o.status === "blocked" || o.status === "at_risk"),
    pendingDecisions,
    dataQualityAlerts: openDq,
    upcomingTasks: tasks.filter((t) => t.status !== "done" && t.status !== "cancelled").slice(0, 8),
    recentActivity: recentAudit,
  });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth("strategy.approve");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();

  if (body.vision_text !== undefined || body.vision_status !== undefined) {
    db.prepare(
      `UPDATE organizations
       SET vision_text = COALESCE(?, vision_text),
           vision_status = COALESCE(?, vision_status),
           updated_at = datetime('now')
       WHERE id = 'org-subzerox'`
    ).run(body.vision_text ?? null, body.vision_status ?? null);
  }

  if (body.mission_text !== undefined || body.mission_status !== undefined) {
    db.prepare(
      `UPDATE organizations
       SET mission_text = COALESCE(?, mission_text),
           mission_status = COALESCE(?, mission_status),
           updated_at = datetime('now')
       WHERE id = 'org-subzerox'`
    ).run(body.mission_text ?? null, body.mission_status ?? null);
  }

  if (body.confirmed_available_cash_egp !== undefined) {
    db.prepare(
      `UPDATE organizations SET confirmed_available_cash_egp = ?, updated_at = datetime('now') WHERE id = 'org-subzerox'`
    ).run(body.confirmed_available_cash_egp);
  }

  logAudit({
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: "ORGANIZATION_STRATEGY_UPDATED",
    entityType: "organization",
    entityId: "org-subzerox",
    details: body,
  });

  const updated = db.prepare("SELECT * FROM organizations WHERE id = 'org-subzerox'").get();
  return NextResponse.json({ ok: true, organization: updated });
}
