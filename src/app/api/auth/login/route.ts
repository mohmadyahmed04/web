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
        `SELECT id, email, password_hash, full_name, full_name_ar, is_active
         FROM employees WHERE lower(email) = lower(?)`
      )
      .get(parsed.data.email) as
      | {
          id: string;
          email: string;
          password_hash: string;
          full_name: string;
          full_name_ar: string;
          is_active: number;
        }
      | undefined;

    if (!emp || !emp.is_active) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const ok = bcrypt.compareSync(parsed.data.password, emp.password_hash);
    if (!ok) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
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
