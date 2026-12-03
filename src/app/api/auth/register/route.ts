import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getDb, newId } from "@/lib/db/client";
import { logAudit } from "@/lib/auth/session";

const registerSchema = z.object({
  fullName: z.string().min(2, "الاسم مطلوب"),
  email: z
    .string()
    .email("صيغة البريد غير صحيحة")
    .refine((v) => v.toLowerCase().endsWith("@gmail.com"), {
      message: "يرجى التسجيل باستخدام حساب Gmail (@gmail.com)",
    }),
  password: z.string().min(8, "كلمة المرور يجب أن تكون 8 أحرف على الأقل"),
  jobTitle: z.string().min(2).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "بيانات التسجيل غير صالحة" },
        { status: 400 }
      );
    }

    const db = getDb();
    const email = parsed.data.email.trim().toLowerCase();
    const existing = db
      .prepare("SELECT id FROM employees WHERE lower(email) = lower(?)")
      .get(email) as { id: string } | undefined;

    if (existing) {
      return NextResponse.json(
        { error: "هذا البريد الإلكتروني مسجل بالفعل — إذا كان قيد المراجعة يرجى انتظار موافقة الإدارة." },
        { status: 409 }
      );
    }

    const empId = newId("emp-req");
    const hash = bcrypt.hashSync(parsed.data.password, 10);

    // Zero-Trust: New Gmail sign-ups start INACTIVE & PENDING until approved by CEO (Mostafa Halel) or CMO/CTO (Ahmed Mohamady)
    db.exec("BEGIN TRANSACTION");
    try {
      db.prepare(`
        INSERT INTO employees (
          id, organization_id, email, password_hash, full_name, full_name_ar,
          job_title, job_title_ar, department_id, weekly_capacity_hours,
          availability_status, responsibilities, is_active
        ) VALUES (?, 'org-subzerox', ?, ?, ?, ?, ?, ?, 'dept-ops', 40, 'pending_approval', 'Pending executive role assignment', 0)
      `).run(
        empId,
        email,
        hash,
        parsed.data.fullName.trim(),
        parsed.data.fullName.trim(),
        parsed.data.jobTitle?.trim() || "Team Member",
        parsed.data.jobTitle?.trim() || "عضو فريق"
      );

      db.prepare(`
        INSERT INTO organization_memberships (id, organization_id, employee_id, status)
        VALUES (?, 'org-subzerox', ?, 'pending')
      `).run(`om-${empId}`, empId);

      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    logAudit({
      actorId: empId,
      actorEmail: email,
      action: "USER_REGISTRATION_REQUESTED",
      entityType: "employee",
      entityId: empId,
      details: { fullName: parsed.data.fullName, status: "pending_approval" },
    });

    return NextResponse.json(
      {
        ok: true,
        status: "pending_approval",
        message:
          "تم استلام طلب التسجيل بحساب Gmail بنجاح. حسابك الآن بانتظار موافقة CEO (Mostafa Halel) أو CMO/CTO (Ahmed Mohamady) قبل تفعيل الدخول.",
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed" },
      { status: 500 }
    );
  }
}
