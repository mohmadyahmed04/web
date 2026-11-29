import { NextResponse } from "next/server";
import { getDb, newId } from "@/lib/db/client";
import { requireAuth, logAudit } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";

export async function GET() {
  const auth = await requireAuth("decisions.view");
  if ("error" in auth) return auth.error;

  const db = getDb();
  const decisions = db.prepare("SELECT * FROM decisions ORDER BY CASE status WHEN 'pending' THEN 1 ELSE 2 END, created_at DESC").all();
  const employees = db.prepare("SELECT id, full_name, full_name_ar FROM employees").all();
  return NextResponse.json({ decisions, employees });
}

export async function POST(req: Request) {
  const auth = await requireAuth("decisions.create");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();
  const id = newId("dec");

  db.prepare(`
    INSERT INTO decisions (
      id, title, category, framework_tag, context, problem_statement, root_cause,
      evidence, options_text, financial_impact_egp, expected_benefit, risks,
      requested_by, decision_maker, implementation_owner, deadline, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
  `).run(
    id, body.title, body.category || "Strategy", body.framework_tag || "governance",
    body.context || "", body.problem_statement || "", body.root_cause || "",
    body.evidence || "", body.options_text || "",
    body.financial_impact_egp !== undefined && body.financial_impact_egp !== "" ? Number(body.financial_impact_egp) : 0,
    body.expected_benefit || "", body.risks || "",
    auth.user.id, body.decision_maker || "emp-ceo",
    body.implementation_owner || auth.user.id,
    body.deadline || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  );

  logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "DECISION_REQUESTED", entityType: "decision", entityId: id, details: { title: body.title } });
  return NextResponse.json({ ok: true, id }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth("decisions.approve");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();
  const dec = db.prepare("SELECT * FROM decisions WHERE id = ?").get(body.id) as Record<string, unknown> | undefined;
  if (!dec) return NextResponse.json({ error: "Decision not found" }, { status: 404 });

  if (body.status === "approved" && !hasPermission(auth.user.roles, "decisions.approve")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  db.prepare(`
    UPDATE decisions
    SET status = COALESCE(?, status),
        final_decision = COALESCE(?, final_decision),
        actual_outcome = COALESCE(?, actual_outcome),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(body.status ?? null, body.final_decision ?? null, body.actual_outcome ?? null, body.id);

  // Optionally spawn an implementation task when approved
  let spawnedTaskCode: string | null = null;
  if (body.status === "approved" && body.spawn_task) {
    const taskId = newId("task");
    const count = (db.prepare("SELECT COUNT(*) as c FROM tasks").get() as { c: number }).c;
    spawnedTaskCode = `SZX-${String(count + 1).padStart(3, "0")}`;
    db.prepare(`
      INSERT INTO tasks (id, code, organization_id, project_id, objective_id, title, description, status, priority, assignee_id, reviewer_id, due_date, estimated_hours)
      VALUES (?, ?, 'org-subzerox', 'proj-w1', 'obj-1', ?, ?, 'todo', 'high', ?, ?, ?, 4)
    `).run(
      taskId, spawnedTaskCode,
      `تنفيذ قرار: ${String(dec.title)}`,
      String(dec.final_decision || dec.options_text || ""),
      String(dec.implementation_owner || auth.user.id),
      auth.user.id,
      String(dec.deadline || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10))
    );
  }

  logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "DECISION_UPDATED", entityType: "decision", entityId: body.id, details: { status: body.status, spawnedTaskCode } });
  return NextResponse.json({ ok: true, spawnedTaskCode });
}
