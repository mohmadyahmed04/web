import { NextResponse } from "next/server";
import { clearSessionCookie, getCurrentUser, logAudit } from "@/lib/auth/session";

export async function POST() {
  const user = await getCurrentUser();
  if (user) {
    logAudit({
      actorId: user.id,
      actorEmail: user.email,
      action: "USER_LOGOUT",
      entityType: "employee",
      entityId: user.id,
    });
  }
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
