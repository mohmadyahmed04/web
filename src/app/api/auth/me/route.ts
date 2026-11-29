import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db/client";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
  }
  const db = getDb();
  const org = db.prepare("SELECT * FROM organizations LIMIT 1").get();
  return NextResponse.json({ authenticated: true, user, organization: org });
}
