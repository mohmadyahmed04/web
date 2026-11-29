import { NextResponse } from "next/server";
import { getDb, newId } from "@/lib/db/client";
import { requireAuth, logAudit } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { PHASE2_INTEGRATIONS } from "@/lib/integrations/adapter";

export async function GET() {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  const db = getDb();
  const departments = db.prepare("SELECT * FROM departments ORDER BY id ASC").all();
  const employees = db
    .prepare(
      `SELECT e.id, e.email, e.full_name, e.full_name_ar, e.job_title, e.job_title_ar,
              e.department_id, e.weekly_capacity_hours, e.availability_status, e.responsibilities, e.is_active
       FROM employees e ORDER BY e.id ASC`
    )
    .all() as Array<Record<string, unknown>>;

  const empRoles = db
    .prepare("SELECT er.employee_id, r.id as role_id, r.name, r.name_ar FROM employee_roles er JOIN roles r ON r.id = er.role_id")
    .all() as Array<{ employee_id: string; role_id: string; name: string; name_ar: string }>;

  const tasks = db.prepare("SELECT assignee_id, estimated_hours, actual_hours, status FROM tasks").all() as Array<{
    assignee_id: string;
    estimated_hours: number;
    actual_hours: number;
    status: string;
  }>;

  const enrichedEmployees = employees.map((e) => {
    const myTasks = tasks.filter((t) => t.assignee_id === e.id && t.status !== "done" && t.status !== "cancelled");
    const assignedHours = myTasks.reduce((s, t) => s + (Number(t.estimated_hours) || 0), 0);
    const cap = Number(e.weekly_capacity_hours) || 40;
    return {
      ...e,
      roles: empRoles.filter((r) => r.employee_id === e.id),
      activeTasksCount: myTasks.length,
      assignedHours,
      overloaded: assignedHours > cap,
    };
  });

  const roles = db.prepare("SELECT * FROM roles").all();
  const dataQualityIssues = db.prepare("SELECT * FROM data_quality_issues ORDER BY CASE status WHEN 'open' THEN 1 ELSE 2 END, CASE severity WHEN 'critical' THEN 1 WHEN 'high' THEN 2 ELSE 3 END").all();
  const meetings = db.prepare("SELECT * FROM meetings ORDER BY meeting_date ASC").all();
  const importJobs = db.prepare("SELECT * FROM import_jobs ORDER BY created_at DESC LIMIT 30").all();
  const auditLogs = hasPermission(auth.user.roles, "audit.view")
    ? db.prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100").all()
    : [];

  return NextResponse.json({
    departments,
    employees: enrichedEmployees,
    roles,
    dataQualityIssues,
    meetings,
    importJobs,
    integrations: PHASE2_INTEGRATIONS,
    auditLogs,
  });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();

  if (body.type === "data_quality") {
    if (!hasPermission(auth.user.roles, "data_quality.manage")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    db.prepare(`
      UPDATE data_quality_issues
      SET status = COALESCE(?, status),
          resolution_notes = COALESCE(?, resolution_notes),
          resolved_by = CASE WHEN ? = 'resolved' THEN ? ELSE resolved_by END,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(body.status ?? null, body.resolution_notes ?? null, body.status ?? null, auth.user.id, body.id);
    logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "DATA_QUALITY_UPDATED", entityType: "data_quality_issue", entityId: body.id, details: body });
    return NextResponse.json({ ok: true });
  }

  if (body.type === "meeting") {
    const id = newId("mtg");
    db.prepare(`
      INSERT INTO meetings (id, title, meeting_date, attendees, agenda, action_items, owner_id, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'scheduled')
    `).run(id, body.title, body.meeting_date, body.attendees || "", body.agenda || "", body.action_items || "", auth.user.id);
    return NextResponse.json({ ok: true, id }, { status: 201 });
  }

  return NextResponse.json({ error: "Unknown admin action" }, { status: 400 });
}
