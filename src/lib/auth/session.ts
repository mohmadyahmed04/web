// SUB ZERO X OS — Zero-Trust Session Authentication & Audit Logging
// Override §2, §11, §12:
// - Verifies live active organization membership & employee active status on EVERY request
// - Immediately rejects suspended/offboarded employees even with previously valid session cookies
// - Logs all failed authorization attempts (AUTHZ_DENIED) to immutable audit_logs

import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getDb, newId } from "@/lib/db/client";
import { getEffectivePermissions, hasPermission, type Permission } from "@/lib/auth/rbac";

const COOKIE_NAME = "szx_session";
const SESSION_SECRET =
  process.env.SESSION_SECRET || "subzerox-dev-local-hmac-secret-change-in-prod-2026";

export interface AuthenticatedUser {
  id: string;
  organizationId: string;
  email: string;
  fullName: string;
  fullNameAr: string;
  jobTitle: string;
  jobTitleAr: string;
  departmentId: string | null;
  roles: string[];
  permissions: Permission[];
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payloadB64)
    .digest("base64url");
}

export function createSessionToken(employeeId: string): string {
  const payload = JSON.stringify({
    sub: employeeId,
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  });
  const payloadB64 = Buffer.from(payload).toString("base64url");
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token: string): { sub: string } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const expected = signPayload(payloadB64);
  if (
    sig.length !== expected.length ||
    !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
  ) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf-8")) as {
      sub: string;
      exp: number;
    };
    if (!parsed.sub || Date.now() > parsed.exp) return null;
    return { sub: parsed.sub };
  } catch {
    return null;
  }
}

export function resolveUserByEmployeeId(employeeId: string): AuthenticatedUser | null {
  const db = getDb();
  const emp = db
    .prepare(
      `SELECT e.id, e.organization_id, e.email, e.full_name, e.full_name_ar,
              e.job_title, e.job_title_ar, e.department_id, e.is_active,
              om.status as membership_status
       FROM employees e
       LEFT JOIN organization_memberships om
         ON om.employee_id = e.id AND om.organization_id = e.organization_id
       WHERE e.id = ?`
    )
    .get(employeeId) as
    | {
        id: string;
        organization_id: string;
        email: string;
        full_name: string;
        full_name_ar: string;
        job_title: string;
        job_title_ar: string;
        department_id: string | null;
        is_active: number;
        membership_status: string | null;
      }
    | undefined;

  // Override §11: Immediately reject inactive, suspended, or offboarded employees
  if (!emp || !emp.is_active) return null;
  if (emp.membership_status && emp.membership_status !== "active") return null;

  const roleRows = db
    .prepare(
      `SELECT r.name FROM roles r
       JOIN employee_roles er ON er.role_id = r.id
       WHERE er.employee_id = ?`
    )
    .all(emp.id) as Array<{ name: string }>;

  const roles = roleRows.map((r) => r.name);
  const permissions = Array.from(getEffectivePermissions(roles));

  return {
    id: emp.id,
    organizationId: emp.organization_id,
    email: emp.email,
    fullName: emp.full_name,
    fullNameAr: emp.full_name_ar,
    jobTitle: emp.job_title,
    jobTitleAr: emp.job_title_ar,
    departmentId: emp.department_id,
    roles,
    permissions,
  };
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const verified = verifySessionToken(token);
  if (!verified) return null;

  return resolveUserByEmployeeId(verified.sub);
}

export async function requireAuth(
  requiredPermission?: Permission
): Promise<{ user: AuthenticatedUser } | { error: NextResponse }> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      error: NextResponse.json({ error: "Unauthorized — active authenticated session required" }, { status: 401 }),
    };
  }
  if (requiredPermission && !hasPermission(user.roles, requiredPermission)) {
    logAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "AUTHZ_DENIED",
      entityType: "permission",
      entityId: requiredPermission,
      details: { organizationId: user.organizationId, roles: user.roles, requiredPermission },
    });
    return {
      error: NextResponse.json(
        { error: `Forbidden — missing permission: ${requiredPermission}` },
        { status: 403 }
      ),
    };
  }
  return { user };
}

export function setSessionCookie(response: NextResponse, employeeId: string): void {
  const token = createSessionToken(employeeId);
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function logAudit(params: {
  actorId: string | null;
  actorEmail: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
}): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO audit_logs (id, actor_id, actor_email, action, entity_type, entity_id, details_json)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    newId("aud"),
    params.actorId,
    params.actorEmail,
    params.action,
    params.entityType,
    params.entityId ?? null,
    params.details ? JSON.stringify(params.details) : null
  );
}
