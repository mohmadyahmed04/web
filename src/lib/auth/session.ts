// SUB ZERO X OS — Real Session Authentication & Audit Logging
// Uses bcryptjs password verification + HMAC-SHA256 signed HttpOnly cookie.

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
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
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

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const verified = verifySessionToken(token);
  if (!verified) return null;

  const db = getDb();
  const emp = db
    .prepare(
      `SELECT id, email, full_name, full_name_ar, job_title, job_title_ar, department_id, is_active
       FROM employees WHERE id = ?`
    )
    .get(verified.sub) as
    | {
        id: string;
        email: string;
        full_name: string;
        full_name_ar: string;
        job_title: string;
        job_title_ar: string;
        department_id: string | null;
        is_active: number;
      }
    | undefined;

  if (!emp || !emp.is_active) return null;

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

export async function requireAuth(
  requiredPermission?: Permission
): Promise<{ user: AuthenticatedUser } | { error: NextResponse }> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      error: NextResponse.json({ error: "Unauthorized — please sign in" }, { status: 401 }),
    };
  }
  if (requiredPermission && !hasPermission(user.roles, requiredPermission)) {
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
