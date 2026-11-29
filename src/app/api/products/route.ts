import { NextResponse } from "next/server";
import { getDb, newId } from "@/lib/db/client";
import { requireAuth, logAudit } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";

export async function GET() {
  const auth = await requireAuth("products.view");
  if ("error" in auth) return auth.error;

  const canSeeCosts = hasPermission(auth.user.roles, "products.view_costs");
  const db = getDb();
  const rows = db.prepare("SELECT * FROM products ORDER BY sku ASC").all() as Array<Record<string, unknown>>;

  // Strict backend redaction of sensitive manufacturing costs & minimum authorized prices
  const products = rows.map((p) => {
    if (canSeeCosts) return p;
    return {
      ...p,
      manufacturing_cost_egp: undefined,
      min_authorized_price_egp: undefined,
      cost_redacted: true,
    };
  });

  return NextResponse.json({ products, canSeeCosts });
}

export async function POST(req: Request) {
  const auth = await requireAuth("products.manage");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();
  const id = newId("prod");
  db.prepare(`
    INSERT INTO products (
      id, sku, name, name_ar, model, category, dimensions, capacity_liters,
      compressor, refrigerant, materials, cooling_system, warranty,
      manufacturing_cost_egp, approved_selling_price_egp, min_authorized_price_egp,
      lead_time_days, available_stock, compatible_segments, spec_verified, price_verified
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id, body.sku, body.name, body.name_ar || body.name, body.model || "",
    body.category || "Custom Cooling", body.dimensions || "TBD", body.capacity_liters || "TBD",
    body.compressor || "TBD", body.refrigerant || "TBD", body.materials || "TBD",
    body.cooling_system || "TBD", body.warranty || "TBD",
    body.manufacturing_cost_egp ?? null, body.approved_selling_price_egp ?? null,
    body.min_authorized_price_egp ?? null, body.lead_time_days ?? null,
    body.available_stock ?? null, body.compatible_segments || "",
    body.spec_verified ? 1 : 0, body.price_verified ? 1 : 0
  );

  logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "PRODUCT_CREATED", entityType: "product", entityId: id, details: { sku: body.sku } });
  return NextResponse.json({ ok: true, id }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth("products.manage");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();
  db.prepare(`
    UPDATE products
    SET dimensions = COALESCE(?, dimensions),
        compressor = COALESCE(?, compressor),
        warranty = COALESCE(?, warranty),
        manufacturing_cost_egp = COALESCE(?, manufacturing_cost_egp),
        approved_selling_price_egp = COALESCE(?, approved_selling_price_egp),
        min_authorized_price_egp = COALESCE(?, min_authorized_price_egp),
        lead_time_days = COALESCE(?, lead_time_days),
        available_stock = COALESCE(?, available_stock),
        spec_verified = COALESCE(?, spec_verified),
        price_verified = COALESCE(?, price_verified),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(
    body.dimensions ?? null, body.compressor ?? null, body.warranty ?? null,
    body.manufacturing_cost_egp ?? null, body.approved_selling_price_egp ?? null,
    body.min_authorized_price_egp ?? null, body.lead_time_days ?? null,
    body.available_stock ?? null,
    body.spec_verified !== undefined ? (body.spec_verified ? 1 : 0) : null,
    body.price_verified !== undefined ? (body.price_verified ? 1 : 0) : null,
    body.id
  );

  logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "PRODUCT_UPDATED", entityType: "product", entityId: body.id, details: body });
  return NextResponse.json({ ok: true });
}
