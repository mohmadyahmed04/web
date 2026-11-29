import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { requireAuth, logAudit } from "@/lib/auth/session";
import seedBundle from "@/data/seed_source_data.json";

export async function GET() {
  const auth = await requireAuth("kpi.view");
  if ("error" in auth) return auth.error;

  const db = getDb();
  const kpis = db.prepare("SELECT * FROM kpi_definitions ORDER BY code ASC").all();
  const historical = db.prepare("SELECT * FROM historical_metrics ORDER BY id ASC").all();
  const org = db.prepare("SELECT monthly_manufacturing_capacity FROM organizations LIMIT 1").get() as { monthly_manufacturing_capacity: number };

  return NextResponse.json({
    kpis,
    historical,
    forecastAssumptions: seedBundle.forecast_assumptions,
    monthlyManufacturingCapacity: org?.monthly_manufacturing_capacity ?? 15,
  });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth("kpi.manage");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();

  db.prepare(`
    UPDATE kpi_definitions
    SET actual_30 = COALESCE(?, actual_30),
        actual_60 = COALESCE(?, actual_60),
        actual_90 = COALESCE(?, actual_90),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(body.actual_30 ?? null, body.actual_60 ?? null, body.actual_90 ?? null, body.id);

  logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "KPI_ACTUAL_UPDATED", entityType: "kpi_definition", entityId: body.id, details: body });
  return NextResponse.json({ ok: true });
}
