import { NextResponse } from "next/server";
import { getDb, newId } from "@/lib/db/client";
import { requireAuth, logAudit } from "@/lib/auth/session";

export async function GET() {
  const auth = await requireAuth("crm.view");
  if ("error" in auth) return auth.error;

  const db = getDb();
  const partners = db.prepare("SELECT * FROM partners ORDER BY created_at DESC").all();
  return NextResponse.json({ partners });
}

export async function POST(req: Request) {
  const auth = await requireAuth("partners.manage");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();
  const count = (db.prepare("SELECT COUNT(*) as c FROM partners").get() as { c: number }).c;
  const id = newId("prt");
  const code = `PRT-${String(count + 1).padStart(3, "0")}`;

  db.prepare(`
    INSERT INTO partners (
      id, code, business_name, category, contact_name, phone, city, public_source,
      commercial_terms, terms_approved, activation_status, account_manager_id, next_follow_up, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    code,
    body.business_name,
    body.category || "Refrigeration Distributor",
    body.contact_name || "",
    body.phone || "",
    body.city || "",
    body.public_source || "",
    body.commercial_terms || "Non-exclusive wholesale terms pending BOM sign-off",
    body.terms_approved ? 1 : 0,
    body.activation_status || "prospect",
    auth.user.id,
    body.next_follow_up || null,
    body.notes || ""
  );

  logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "PARTNER_CREATED", entityType: "partner", entityId: id, details: { code, business_name: body.business_name } });
  return NextResponse.json({ ok: true, id, code }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth("partners.manage");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();
  db.prepare(`
    UPDATE partners
    SET activation_status = COALESCE(?, activation_status),
        terms_approved = COALESCE(?, terms_approved),
        referrals_count = COALESCE(?, referrals_count),
        orders_count = COALESCE(?, orders_count),
        revenue_egp = COALESCE(?, revenue_egp),
        outstanding_egp = COALESCE(?, outstanding_egp),
        notes = COALESCE(?, notes),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(
    body.activation_status ?? null,
    body.terms_approved !== undefined ? (body.terms_approved ? 1 : 0) : null,
    body.referrals_count ?? null,
    body.orders_count ?? null,
    body.revenue_egp ?? null,
    body.outstanding_egp ?? null,
    body.notes ?? null,
    body.id
  );

  logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "PARTNER_UPDATED", entityType: "partner", entityId: body.id, details: body });
  return NextResponse.json({ ok: true });
}
