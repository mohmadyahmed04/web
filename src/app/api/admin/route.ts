import { NextResponse } from "next/server";
import { getDb, newId } from "@/lib/db/client";
import { requireAuth, logAudit } from "@/lib/auth/session";
import { canModifyUserRole, hasPermission } from "@/lib/auth/rbac";
import { PHASE2_INTEGRATIONS } from "@/lib/integrations/adapter";

export async function GET() {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  const db = getDb();
  const orgId = auth.user.organizationId;

  const departments = db
    .prepare("SELECT * FROM departments WHERE organization_id = ? ORDER BY id ASC")
    .all(orgId);

  // Never include password_hash or employee_compensation in general employee directory!
  const employees = db
    .prepare(
      `SELECT e.id, e.email, e.full_name, e.full_name_ar, e.job_title, e.job_title_ar,
              e.department_id, e.weekly_capacity_hours, e.availability_status, e.responsibilities, e.is_active
       FROM employees e WHERE e.organization_id = ? ORDER BY e.id ASC`
    )
    .all(orgId) as Array<Record<string, unknown>>;

  const empRoles = db
    .prepare("SELECT er.employee_id, r.id as role_id, r.name, r.name_ar FROM employee_roles er JOIN roles r ON r.id = er.role_id")
    .all() as Array<{ employee_id: string; role_id: string; name: string; name_ar: string }>;

  const tasks = db
    .prepare("SELECT assignee_id, estimated_hours, actual_hours, status FROM tasks WHERE organization_id = ?")
    .all(orgId) as Array<{ assignee_id: string; estimated_hours: number; actual_hours: number; status: string }>;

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
  const dataQualityIssues = hasPermission(auth.user.roles, "data_quality.view")
    ? db
        .prepare("SELECT * FROM data_quality_issues ORDER BY CASE status WHEN 'open' THEN 1 ELSE 2 END, CASE severity WHEN 'critical' THEN 1 WHEN 'high' THEN 2 ELSE 3 END")
        .all()
    : [];
  const meetings = db.prepare("SELECT * FROM meetings ORDER BY meeting_date ASC").all();
  const importJobs = hasPermission(auth.user.roles, "import.manage")
    ? db.prepare("SELECT * FROM import_jobs ORDER BY created_at DESC LIMIT 30").all()
    : [];
  const auditLogs = hasPermission(auth.user.roles, "audit.view")
    ? db.prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100").all()
    : [];

  const pendingRegistrations = hasPermission(auth.user.roles, "admin.manage")
    ? db
        .prepare(
          `SELECT e.id, e.email, e.full_name, e.full_name_ar, e.job_title, e.created_at, om.status as membership_status
           FROM employees e
           JOIN organization_memberships om ON om.employee_id = e.id AND om.organization_id = e.organization_id
           WHERE e.organization_id = ? AND om.status = 'pending'
           ORDER BY e.created_at DESC`
        )
        .all(orgId)
    : [];

  return NextResponse.json({
    departments,
    employees: enrichedEmployees,
    pendingRegistrations,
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

  // Override §12 & §14: Audit logs are strictly immutable
  if (body.type === "audit_log") {
    logAudit({
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "AUTHZ_DENIED",
      entityType: "audit_logs",
      entityId: body.id || null,
      details: { reason: "immutable_audit_log" },
    });
    return NextResponse.json({ error: "Forbidden — audit logs are immutable" }, { status: 403 });
  }

  // Gmail Registration Approval / Rejection (CEO Mostafa Halel & CMO/CTO Ahmed Mohamady)
  if (body.type === "approve_user" || body.type === "reject_user") {
    if (!hasPermission(auth.user.roles, "admin.manage")) {
      logAudit({
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "AUTHZ_DENIED",
        entityType: "user_approval",
        entityId: String(body.target_employee_id),
      });
      return NextResponse.json({ error: "Forbidden — CEO or CTO/Admin approval required" }, { status: 403 });
    }
    const targetId = String(body.target_employee_id);
    if (body.type === "approve_user") {
      const roleId = String(body.role_id || "role-emp");
      db.exec("BEGIN TRANSACTION");
      try {
        db.prepare(
          "UPDATE employees SET is_active = 1, availability_status = 'available', updated_at = datetime('now') WHERE id = ? AND organization_id = ?"
        ).run(targetId, auth.user.organizationId);
        db.prepare(
          "UPDATE organization_memberships SET status = 'active', updated_at = datetime('now') WHERE employee_id = ? AND organization_id = ?"
        ).run(targetId, auth.user.organizationId);
        db.prepare("INSERT OR IGNORE INTO employee_roles (employee_id, role_id) VALUES (?, ?)").run(targetId, roleId);
        db.prepare(
          `INSERT INTO permission_change_history (id, organization_id, actor_id, target_employee_id, role_id, change_type, reason)
           VALUES (?, ?, ?, ?, ?, 'granted', 'Approved Gmail registration')`
        ).run(newId("pch"), auth.user.organizationId, auth.user.id, targetId, roleId);
        db.exec("COMMIT");
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
      logAudit({
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "USER_REGISTRATION_APPROVED",
        entityType: "employee",
        entityId: targetId,
        details: { assignedRoleId: roleId },
      });
      return NextResponse.json({ ok: true, status: "approved" });
    } else {
      db.prepare(
        "UPDATE organization_memberships SET status = 'rejected', updated_at = datetime('now') WHERE employee_id = ? AND organization_id = ?"
      ).run(targetId, auth.user.organizationId);
      db.prepare("UPDATE employees SET is_active = 0 WHERE id = ? AND organization_id = ?").run(targetId, auth.user.organizationId);
      logAudit({
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "USER_REGISTRATION_REJECTED",
        entityType: "employee",
        entityId: targetId,
      });
      return NextResponse.json({ ok: true, status: "rejected" });
    }
  }

  // Override §4 & §14: Role modification — strictly blocks self-privilege escalation!
  if (body.type === "role_assignment") {
    if (!canModifyUserRole(auth.user.id, String(body.target_employee_id), auth.user.roles)) {
      logAudit({
        actorId: auth.user.id,
        actorEmail: auth.user.email,
        action: "AUTHZ_DENIED",
        entityType: "role_assignment",
        entityId: String(body.target_employee_id),
        details: { reason: auth.user.id === body.target_employee_id ? "self_privilege_escalation_blocked" : "missing_admin_manage" },
      });
      return NextResponse.json(
        { error: "Forbidden — self-privilege escalation or unauthorized role change denied" },
        { status: 403 }
      );
    }

    if (body.action === "grant") {
      db.prepare("INSERT OR IGNORE INTO employee_roles (employee_id, role_id) VALUES (?, ?)").run(
        body.target_employee_id,
        body.role_id
      );
    } else if (body.action === "revoke") {
      db.prepare("DELETE FROM employee_roles WHERE employee_id = ? AND role_id = ?").run(
        body.target_employee_id,
        body.role_id
      );
    }
    db.prepare(
      `INSERT INTO permission_change_history (id, organization_id, actor_id, target_employee_id, role_id, change_type, reason)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      newId("pch"),
      auth.user.organizationId,
      auth.user.id,
      body.target_employee_id,
      body.role_id,
      body.action === "revoke" ? "revoked" : "granted",
      body.reason || ""
    );
    logAudit({
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "ROLE_ASSIGNMENT_CHANGED",
      entityType: "employee_roles",
      entityId: String(body.target_employee_id),
      details: { role_id: body.role_id, action: body.action },
    });
    return NextResponse.json({ ok: true });
  }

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

export async function DELETE() {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;
  logAudit({
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: "AUTHZ_DENIED",
    entityType: "audit_logs",
    details: { reason: "delete_audit_logs_forbidden" },
  });
  return NextResponse.json({ error: "Forbidden — deleting audit logs is prohibited" }, { status: 403 });
}
