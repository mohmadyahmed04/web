import { NextResponse } from "next/server";
import { getDb, newId } from "@/lib/db/client";
import { requireAuth, logAudit } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { isValidTransition, VALID_TASK_TRANSITIONS } from "@/lib/engines/workflow-engine";

export async function GET() {
  const auth = await requireAuth("tasks.view");
  if ("error" in auth) return auth.error;

  const canViewAll = hasPermission(auth.user.roles, "tasks.view_all");
  const db = getDb();
  const projects = db
    .prepare("SELECT * FROM projects WHERE organization_id = ? ORDER BY week_number ASC, created_at ASC")
    .all(auth.user.organizationId);

  // Override §14: General employees only see tasks assigned to them or reviewed by them
  const tasks = canViewAll
    ? db
        .prepare(
          "SELECT * FROM tasks WHERE organization_id = ? ORDER BY CASE priority WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END, due_date ASC"
        )
        .all(auth.user.organizationId)
    : db
        .prepare(
          "SELECT * FROM tasks WHERE organization_id = ? AND (assignee_id = ? OR reviewer_id = ?) ORDER BY CASE priority WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END, due_date ASC"
        )
        .all(auth.user.organizationId, auth.user.id, auth.user.id);

  const timeEntries = db.prepare("SELECT * FROM time_entries ORDER BY work_date DESC LIMIT 100").all();
  const employees = db
    .prepare("SELECT id, full_name, full_name_ar, job_title_ar, weekly_capacity_hours FROM employees WHERE organization_id = ?")
    .all(auth.user.organizationId);
  const objectives = db
    .prepare("SELECT id, title FROM objectives WHERE organization_id = ?")
    .all(auth.user.organizationId);

  return NextResponse.json({ projects, tasks, timeEntries, employees, objectives });
}

export async function POST(req: Request) {
  const auth = await requireAuth("tasks.manage");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  if (body.organization_id && body.organization_id !== auth.user.organizationId) {
    return NextResponse.json({ error: "Forbidden — cross-organization write denied" }, { status: 403 });
  }

  const db = getDb();

  if (body.type === "time_entry") {
    const id = newId("te");
    const hrs = Number(body.hours);
    if (!Number.isFinite(hrs) || hrs <= 0) {
      return NextResponse.json({ error: "Hours must be greater than 0" }, { status: 400 });
    }
    db.prepare(`
      INSERT INTO time_entries (id, employee_id, task_id, project_id, hours, work_date, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      auth.user.id,
      body.task_id || null,
      body.project_id || null,
      hrs,
      body.work_date || new Date().toISOString().slice(0, 10),
      body.notes || ""
    );
    if (body.task_id) {
      db.prepare("UPDATE tasks SET actual_hours = actual_hours + ?, updated_at = datetime('now') WHERE id = ?").run(hrs, body.task_id);
    }
    if (body.project_id) {
      db.prepare("UPDATE projects SET actual_hours = actual_hours + ?, updated_at = datetime('now') WHERE id = ?").run(hrs, body.project_id);
    }
    logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "TIME_LOGGED", entityType: "time_entry", entityId: id, details: { hours: hrs, task_id: body.task_id } });
    return NextResponse.json({ ok: true, id }, { status: 201 });
  }

  const count = (db.prepare("SELECT COUNT(*) as c FROM tasks").get() as { c: number }).c;
  const id = newId("task");
  const code = `SZX-${String(count + 1).padStart(3, "0")}`;

  db.prepare(`
    INSERT INTO tasks (
      id, code, organization_id, project_id, objective_id, title, description,
      status, priority, assignee_id, reviewer_id, start_date, due_date,
      estimated_hours, expected_deliverable, acceptance_criteria,
      raci_r, raci_a, raci_c, raci_i
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    code,
    auth.user.organizationId,
    body.project_id || "proj-w1",
    body.objective_id || "obj-1",
    body.title,
    body.description || "",
    body.status || "todo",
    body.priority || "medium",
    body.assignee_id || auth.user.id,
    body.reviewer_id || "emp-ceo",
    body.start_date || new Date().toISOString().slice(0, 10),
    body.due_date || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    Number(body.estimated_hours) || 2,
    body.expected_deliverable || "",
    body.acceptance_criteria || "توثيق الدليل قبل الإغلاق",
    body.assignee_id || auth.user.id,
    body.reviewer_id || "emp-ceo",
    "emp-cmo",
    "emp-fin"
  );

  logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "TASK_CREATED", entityType: "task", entityId: id, details: { code, title: body.title } });
  return NextResponse.json({ ok: true, id, code }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth("tasks.manage");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();

  const existing = db
    .prepare("SELECT id, organization_id, assignee_id, reviewer_id, status, completion_evidence FROM tasks WHERE id = ?")
    .get(body.id) as
    | { id: string; organization_id: string; assignee_id: string | null; reviewer_id: string | null; status: string; completion_evidence: string | null }
    | undefined;

  if (!existing) return NextResponse.json({ error: "Task not found" }, { status: 404 });

  // Organization boundary check
  if (existing.organization_id !== auth.user.organizationId) {
    logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "AUTHZ_DENIED", entityType: "task", entityId: existing.id, details: { reason: "cross_org" } });
    return NextResponse.json({ error: "Forbidden — cross-organization access denied" }, { status: 403 });
  }

  // Record-level ownership check for non-managers
  if (
    !hasPermission(auth.user.roles, "tasks.view_all") &&
    existing.assignee_id !== auth.user.id &&
    existing.reviewer_id !== auth.user.id
  ) {
    logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "AUTHZ_DENIED", entityType: "task", entityId: existing.id, details: { reason: "unassigned_task" } });
    return NextResponse.json({ error: "Forbidden — you cannot modify another employee's restricted task" }, { status: 403 });
  }

  // Explicit state machine check
  if (body.status && !isValidTransition(VALID_TASK_TRANSITIONS, existing.status, body.status)) {
    return NextResponse.json(
      { error: `Invalid task transition: ${existing.status} -> ${body.status}` },
      { status: 400 }
    );
  }

  // Enforce completion evidence when marking Done
  if (body.status === "done") {
    const ev = body.completion_evidence || existing.completion_evidence;
    if (!ev || String(ev).trim().length < 3) {
      return NextResponse.json(
        { error: "Completion evidence is required before marking a task Done (يرجى إرفاق دليل الإنجاز قبل إغلاق المهمة)" },
        { status: 400 }
      );
    }
  }

  db.prepare(`
    UPDATE tasks
    SET status = COALESCE(?, status),
        priority = COALESCE(?, priority),
        assignee_id = COALESCE(?, assignee_id),
        completion_evidence = COALESCE(?, completion_evidence),
        blocker_reason = COALESCE(?, blocker_reason),
        actual_hours = COALESCE(?, actual_hours),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(
    body.status ?? null,
    body.priority ?? null,
    body.assignee_id ?? null,
    body.completion_evidence ?? null,
    body.blocker_reason ?? null,
    body.actual_hours ?? null,
    body.id
  );

  logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "TASK_UPDATED", entityType: "task", entityId: body.id, details: body });
  return NextResponse.json({ ok: true });
}
