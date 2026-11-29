import { NextResponse } from "next/server";
import { getDb, newId } from "@/lib/db/client";
import { requireAuth, logAudit } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";

export async function GET() {
  const auth = await requireAuth("reports.view");
  if ("error" in auth) return auth.error;

  const db = getDb();
  const reports = db
    .prepare(
      `SELECT r.*, e.full_name, e.full_name_ar,
              (SELECT snapshot_json FROM report_snapshots rs WHERE rs.report_id = r.id ORDER BY rs.frozen_at DESC LIMIT 1) as snapshot_json
       FROM reports r
       JOIN employees e ON e.id = r.author_id
       ORDER BY r.created_at DESC`
    )
    .all();

  return NextResponse.json({ reports });
}

export async function POST(req: Request) {
  const auth = await requireAuth("reports.submit");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();
  const id = newId("rep");
  const reportType = body.report_type || "daily";

  // Automatically compile live metrics from the database
  const tasksDone = (db.prepare("SELECT COUNT(*) as c FROM tasks WHERE status = 'done'").get() as { c: number }).c;
  const tasksInProgress = (db.prepare("SELECT COUNT(*) as c FROM tasks WHERE status = 'in_progress'").get() as { c: number }).c;
  const hoursLogged = (db.prepare("SELECT COALESCE(SUM(hours), 0) as s FROM time_entries").get() as { s: number }).s;
  const totalLeads = (db.prepare("SELECT COUNT(*) as c FROM opportunities").get() as { c: number }).c;
  const qualifiedLeads = (db.prepare("SELECT COUNT(*) as c FROM opportunities WHERE is_qualified = 1").get() as { c: number }).c;
  const wonDeals = (db.prepare("SELECT COUNT(*) as c FROM opportunities WHERE commercial_status = 'Won'").get() as { c: number }).c;
  const collectedEgp = (db.prepare("SELECT COALESCE(SUM(collected_egp), 0) as s FROM opportunities").get() as { s: number }).s;
  const contentPublished = (db.prepare("SELECT COUNT(*) as c FROM content_items WHERE status = 'Published'").get() as { c: number }).c;
  const activeExperiments = (db.prepare("SELECT COUNT(*) as c FROM experiments WHERE status = 'Running'").get() as { c: number }).c;
  const marketingSpend = (db.prepare("SELECT COALESCE(SUM(amount_egp), 0) as s FROM expenses WHERE classification IN ('marketing_expense','ai_subscription','advertising')").get() as { s: number }).s;

  const compiledMetrics = {
    compiledAt: new Date().toISOString(),
    tasksDone,
    tasksInProgress,
    hoursLogged,
    totalLeads,
    qualifiedLeads,
    wonDeals,
    collectedEgp,
    contentPublished,
    activeExperiments,
    marketingSpend,
  };

  db.prepare(`
    INSERT INTO reports (
      id, report_type, period_label, author_id, status, metrics_json,
      qualitative_notes, blockers, tomorrow_priorities
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    reportType,
    body.period_label || new Date().toISOString().slice(0, 10),
    auth.user.id,
    body.status || "submitted",
    JSON.stringify(compiledMetrics),
    body.qualitative_notes || "",
    body.blockers || "",
    body.tomorrow_priorities || ""
  );

  logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "REPORT_CREATED", entityType: "report", entityId: id, details: { reportType } });
  return NextResponse.json({ ok: true, id, metrics: compiledMetrics }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth("reports.view");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();

  if (body.status === "approved" || body.status === "reviewed") {
    if (!hasPermission(auth.user.roles, "reports.approve")) {
      return NextResponse.json({ error: "Forbidden — approval permission required" }, { status: 403 });
    }
  }

  const report = db.prepare("SELECT * FROM reports WHERE id = ?").get(body.id) as Record<string, unknown> | undefined;
  if (!report) return NextResponse.json({ error: "Report not found" }, { status: 404 });

  db.prepare(`
    UPDATE reports
    SET status = COALESCE(?, status),
        reviewer_id = CASE WHEN ? IN ('reviewed','approved') THEN ? ELSE reviewer_id END,
        approved_at = CASE WHEN ? = 'approved' THEN datetime('now') ELSE approved_at END,
        qualitative_notes = COALESCE(?, qualitative_notes),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(body.status ?? null, body.status ?? null, auth.user.id, body.status ?? null, body.qualitative_notes ?? null, body.id);

  // Freeze immutable historical snapshot on approval
  if (body.status === "approved") {
    const frozen = {
      reportId: report.id,
      reportType: report.report_type,
      periodLabel: report.period_label,
      metrics: JSON.parse(String(report.metrics_json || "{}")),
      qualitativeNotes: body.qualitative_notes ?? report.qualitative_notes,
      blockers: report.blockers,
      approvedBy: auth.user.fullName,
      frozenAt: new Date().toISOString(),
    };
    db.prepare(`
      INSERT INTO report_snapshots (id, report_id, snapshot_json, approved_by)
      VALUES (?, ?, ?, ?)
    `).run(newId("snap"), body.id, JSON.stringify(frozen), auth.user.id);
  }

  logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: `REPORT_${String(body.status || "updated").toUpperCase()}`, entityType: "report", entityId: body.id });
  return NextResponse.json({ ok: true });
}
