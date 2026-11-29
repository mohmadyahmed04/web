import { NextResponse } from "next/server";
import { getDb, newId } from "@/lib/db/client";
import { requireAuth, logAudit } from "@/lib/auth/session";
import { safeDivide } from "@/lib/engines/kpi-engine";

export async function GET() {
  const auth = await requireAuth("okr.view");
  if ("error" in auth) return auth.error;

  const db = getDb();
  const pillars = db.prepare("SELECT * FROM strategic_pillars ORDER BY sort_order ASC").all();
  const objectives = db.prepare("SELECT * FROM objectives ORDER BY created_at ASC").all() as Array<Record<string, unknown>>;
  const keyResults = db.prepare("SELECT * FROM key_results").all() as Array<Record<string, unknown>>;
  const projects = db.prepare("SELECT id, objective_id, name, phase, status FROM projects").all() as Array<Record<string, unknown>>;
  const tasks = db.prepare("SELECT id, objective_id, project_id, title, status, assignee_id FROM tasks").all() as Array<Record<string, unknown>>;
  const employees = db.prepare("SELECT id, full_name, full_name_ar, job_title_ar FROM employees").all();

  const enriched = objectives.map((obj) => {
    const krs = keyResults.filter((kr) => kr.objective_id === obj.id);
    const linkedProjects = projects.filter((p) => p.objective_id === obj.id);
    const linkedTasks = tasks.filter((t) => t.objective_id === obj.id);
    const doneTasks = linkedTasks.filter((t) => t.status === "done").length;

    // Outcome progress strictly from weighted Key Results (distinct from task completion!)
    const totalWeight = krs.reduce((s, kr) => s + (Number(kr.weight) || 1), 0);
    const weightedSum = krs.reduce((s, kr) => {
      const ratio = safeDivide(Number(kr.current_value) || 0, Number(kr.target_value) || 0);
      return s + Math.min(1, ratio ?? 0) * (Number(kr.weight) || 1);
    }, 0);
    const outcomeProgress = totalWeight > 0 ? Math.round((weightedSum / totalWeight) * 100) : 0;
    const taskCompletionPct = linkedTasks.length > 0 ? Math.round((doneTasks / linkedTasks.length) * 100) : 0;

    return {
      ...obj,
      keyResults: krs,
      linkedProjects,
      tasksTotal: linkedTasks.length,
      tasksDone: doneTasks,
      taskCompletionPct,
      outcomeProgress,
    };
  });

  return NextResponse.json({ pillars, objectives: enriched, employees });
}

export async function POST(req: Request) {
  const auth = await requireAuth("okr.manage");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();

  if (body.type === "key_result") {
    const id = newId("kr");
    db.prepare(`
      INSERT INTO key_results (id, objective_id, title, metric_unit, baseline_value, target_value, current_value, weight, owner_id, is_assumption, evidence)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      body.objective_id,
      body.title,
      body.metric_unit || "",
      body.baseline_value ?? 0,
      Number(body.target_value) || 1,
      body.current_value ?? 0,
      Number(body.weight) || 1,
      body.owner_id || auth.user.id,
      body.is_assumption === false ? 0 : 1,
      body.evidence || null
    );
    logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "KEY_RESULT_CREATED", entityType: "key_result", entityId: id });
    return NextResponse.json({ ok: true, id }, { status: 201 });
  }

  const id = newId("obj");
  db.prepare(`
    INSERT INTO objectives (
      id, organization_id, pillar_id, parent_objective_id, department_id, owner_id,
      level, title, description, justification, start_date, deadline,
      baseline_value, target_value, current_value, unit, budget_egp, status, is_assumption
    ) VALUES (?, 'org-subzerox', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    body.pillar_id || "pil-1",
    body.parent_objective_id || null,
    body.department_id || auth.user.departmentId || "dept-exec",
    body.owner_id || auth.user.id,
    body.level || "quarterly",
    body.title,
    body.description || "",
    body.justification || "",
    body.start_date || new Date().toISOString().slice(0, 10),
    body.deadline || "2027-02-28",
    body.baseline_value ?? 0,
    body.target_value ?? 100,
    body.current_value ?? 0,
    body.unit || "%",
    body.budget_egp ?? 0,
    body.status || "on_track",
    body.is_assumption === false ? 0 : 1
  );

  logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "OBJECTIVE_CREATED", entityType: "objective", entityId: id, details: { title: body.title } });
  return NextResponse.json({ ok: true, id }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth("okr.manage");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();

  if (body.type === "key_result") {
    db.prepare(`
      UPDATE key_results
      SET current_value = COALESCE(?, current_value),
          evidence = COALESCE(?, evidence),
          is_assumption = COALESCE(?, is_assumption),
          updated_at = datetime('now')
      WHERE id = ?
    `).run(body.current_value ?? null, body.evidence ?? null, body.is_assumption ?? null, body.id);
    logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "KEY_RESULT_UPDATED", entityType: "key_result", entityId: body.id, details: body });
    return NextResponse.json({ ok: true });
  }

  db.prepare(`
    UPDATE objectives
    SET status = COALESCE(?, status),
        current_value = COALESCE(?, current_value),
        is_assumption = COALESCE(?, is_assumption),
        evidence = COALESCE(?, evidence),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(body.status ?? null, body.current_value ?? null, body.is_assumption ?? null, body.evidence ?? null, body.id);

  logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "OBJECTIVE_UPDATED", entityType: "objective", entityId: body.id, details: body });
  return NextResponse.json({ ok: true });
}
