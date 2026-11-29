import { NextResponse } from "next/server";
import { getDb, newId } from "@/lib/db/client";
import { requireAuth, logAudit } from "@/lib/auth/session";

export async function GET() {
  const auth = await requireAuth("tasks.view");
  if ("error" in auth) return auth.error;

  const db = getDb();
  const projects = db.prepare("SELECT * FROM projects ORDER BY week_number ASC, created_at ASC").all();
  const tasks = db.prepare("SELECT * FROM tasks ORDER BY CASE priority WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END, due_date ASC").all();
  const timeEntries = db.prepare("SELECT * FROM time_entries ORDER BY work_date DESC LIMIT 100").all();
  const employees = db.prepare("SELECT id, full_name, full_name_ar, job_title_ar, weekly_capacity_hours FROM employees").all();
  const objectives = db.prepare("SELECT id, title FROM objectives").all();

  return NextResponse.json({ projects, tasks, timeEntries, employees, objectives });
}

export async function POST(req: Request) {
  const auth = await requireAuth("tasks.manage");
  if ("error" in auth) return auth.error;

  const body = await req.json();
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
    ) VALUES (?, ?, 'org-subzerox', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    code,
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

  // Enforce completion evidence when marking Done
  if (body.status === "done") {
    const existing = db.prepare("SELECT completion_evidence FROM tasks WHERE id = ?").get(body.id) as { completion_evidence: string | null } | undefined;
    const ev = body.completion_evidence || existing?.completion_evidence;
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
