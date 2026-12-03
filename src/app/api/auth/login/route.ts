import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getDb } from "@/lib/db/client";
import { setSessionCookie, logAudit } from "@/lib/auth/session";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email or password format" }, { status: 400 });
    }

    const db = getDb();
    const emp = db
      .prepare(
        `SELECT e.id, e.email, e.password_hash, e.full_name, e.full_name_ar, e.is_active,
                om.status as membership_status
         FROM employees e
         LEFT JOIN organization_memberships om ON om.employee_id = e.id AND om.organization_id = e.organization_id
         WHERE lower(e.email) = lower(?)`
      )
      .get(parsed.data.email) as
      | {
          id: string;
          email: string;
          password_hash: string;
          full_name: string;
          full_name_ar: string;
          is_active: number;
          membership_status: string | null;
        }
      | undefined;

    if (!emp) {
      return NextResponse.json({ error: "Invalid credentials / بيانات الدخول غير صحيحة" }, { status: 401 });
    }

    const ok = bcrypt.compareSync(parsed.data.password, emp.password_hash);
    if (!ok) {
      return NextResponse.json({ error: "Invalid credentials / بيانات الدخول غير صحيحة" }, { status: 401 });
    }

    if (emp.membership_status === "pending" || (!emp.is_active && emp.membership_status !== "suspended")) {
      return NextResponse.json(
        { error: "حسابك بانتظار موافقة الإدارة التنفيذية (Mostafa Halel أو Ahmed Mohamady) قبل الدخول." },
        { status: 403 }
      );
    }

    if (!emp.is_active || emp.membership_status === "suspended" || emp.membership_status === "rejected") {
      return NextResponse.json({ error: "الحساب موقوف أو مرفوض — تواصل مع الإدارة." }, { status: 403 });
    }

    const res = NextResponse.json({
      ok: true,
      user: { id: emp.id, email: emp.email, fullName: emp.full_name, fullNameAr: emp.full_name_ar },
    });
    setSessionCookie(res, emp.id);
    logAudit({
      actorId: emp.id,
      actorEmail: emp.email,
      action: "USER_LOGIN",
      entityType: "employee",
      entityId: emp.id,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed" },
      { status: 500 }
    );
  }
}
