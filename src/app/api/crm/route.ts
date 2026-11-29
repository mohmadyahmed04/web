import { NextResponse } from "next/server";
import { getDb, newId } from "@/lib/db/client";
import { requireAuth, logAudit } from "@/lib/auth/session";
import {
  computeLeadScore,
  computeReceivableBalance,
  computeStageProbability,
  computeWeightedOpenValue,
} from "@/lib/engines/crm-engine";

export async function GET() {
  const auth = await requireAuth("crm.view");
  if ("error" in auth) return auth.error;

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT o.*, a.business_name, a.segment, a.city, a.phone, a.website, a.social_url, a.public_source_url, a.contact_consent
       FROM opportunities o
       JOIN accounts a ON a.id = o.account_id
       ORDER BY o.created_at DESC`
    )
    .all() as Array<Record<string, unknown>>;

  const activities = db
    .prepare("SELECT * FROM sales_activities ORDER BY activity_date DESC, created_at DESC LIMIT 100")
    .all();

  const employees = db.prepare("SELECT id, full_name, full_name_ar FROM employees").all();
  const products = db.prepare("SELECT id, sku, name, name_ar, approved_selling_price_egp FROM products").all();
  const partners = db.prepare("SELECT id, code, business_name FROM partners").all();

  const enriched = rows.map((r) => {
    const { score, classification } = computeLeadScore({
      icp: r.score_icp !== null ? Number(r.score_icp) : null,
      need: r.score_need !== null ? Number(r.score_need) : null,
      timing: r.score_timing !== null ? Number(r.score_timing) : null,
      fit: r.score_fit !== null ? Number(r.score_fit) : null,
      decision: r.score_decision !== null ? Number(r.score_decision) : null,
      value: r.score_value !== null ? Number(r.score_value) : null,
      isVerified: Number(r.is_verified) === 1,
    });
    const probability = computeStageProbability(String(r.commercial_status), String(r.sales_stage));
    const weightedOpenEgp = computeWeightedOpenValue(
      String(r.commercial_status),
      String(r.sales_stage),
      r.opportunity_value_egp !== null ? Number(r.opportunity_value_egp) : null
    );
    const balanceEgp = computeReceivableBalance(
      r.due_egp !== null ? Number(r.due_egp) : null,
      r.collected_egp !== null ? Number(r.collected_egp) : null
    );
    return {
      ...r,
      computed_score: score,
      computed_class: classification,
      computed_probability: probability,
      computed_weighted_egp: weightedOpenEgp,
      computed_balance_egp: balanceEgp,
    } as Record<string, unknown> & {
      computed_score: number | null;
      computed_class: string;
      computed_probability: number;
      computed_weighted_egp: number;
      computed_balance_egp: number | null;
    };
  });

  const openOpps = enriched.filter((o) => o.commercial_status === "Open");
  const wonOpps = enriched.filter((o) => o.commercial_status === "Won");
  const lostOpps = enriched.filter((o) => o.commercial_status === "Lost");

  const summary = {
    openCount: openOpps.length,
    qualifiedOpenCount: openOpps.filter((o) => Number(o.is_qualified) === 1).length,
    pipelineValueEgp: openOpps.reduce((s, o) => s + (Number(o.opportunity_value_egp) || 0), 0),
    weightedPipelineEgp: openOpps.reduce((s, o) => s + o.computed_weighted_egp, 0),
    wonCount: wonOpps.length,
    wonValueEgp: wonOpps.reduce((s, o) => s + (Number(o.opportunity_value_egp) || 0), 0),
    lostCount: lostOpps.length,
    totalDueEgp: enriched.reduce((s, o) => s + (Number(o.due_egp) || 0), 0),
    totalCollectedEgp: enriched.reduce((s, o) => s + (Number(o.collected_egp) || 0), 0),
  };

  return NextResponse.json({
    opportunities: enriched,
    activities,
    summary,
    employees,
    products,
    partners,
  });
}

export async function POST(req: Request) {
  const auth = await requireAuth("crm.manage");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();

  if (body.type === "activity") {
    const id = newId("act");
    db.prepare(`
      INSERT INTO sales_activities (id, opportunity_id, activity_date, channel, summary, response, next_action, next_date, owner_id, evidence)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      body.opportunity_id,
      body.activity_date || new Date().toISOString().slice(0, 10),
      body.channel || "WhatsApp",
      body.summary,
      body.response || "",
      body.next_action || "",
      body.next_date || null,
      auth.user.id,
      body.evidence || ""
    );
    if (body.next_date) {
      db.prepare("UPDATE opportunities SET next_follow_up = ?, updated_at = datetime('now') WHERE id = ?").run(body.next_date, body.opportunity_id);
    }
    logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "CRM_ACTIVITY_LOGGED", entityType: "sales_activity", entityId: id });
    return NextResponse.json({ ok: true, id }, { status: 201 });
  }

  // Duplicate detection by business_name + phone
  const dup = db
    .prepare("SELECT id, business_name FROM accounts WHERE lower(business_name) = lower(?) AND (phone = ? OR ? IS NULL)")
    .get(body.business_name, body.phone || null, body.phone || null) as { id: string } | undefined;

  const accountId = dup ? dup.id : newId("acc");
  if (!dup) {
    db.prepare(`
      INSERT INTO accounts (id, business_name, segment, city, phone, website, social_url, public_source_url, contact_consent)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      accountId,
      body.business_name,
      body.segment || null,
      body.city || null,
      body.phone || null,
      body.website || null,
      body.social_url || null,
      body.public_source_url || null,
      body.contact_consent || "unknown"
    );
  }

  const count = (db.prepare("SELECT COUNT(*) as c FROM opportunities").get() as { c: number }).c;
  const oppId = newId("opp");
  const leadCode = `LEAD-${String(count + 1).padStart(3, "0")}`;

  db.prepare(`
    INSERT INTO opportunities (
      id, lead_code, account_id, partner_id, product_id, product_interest,
      opportunity_value_egp, sales_stage, commercial_status, payment_status,
      delivery_status, after_sales_status, first_touch_source, source_evidence,
      last_touch_source, campaign, is_verified, is_qualified,
      score_icp, score_need, score_timing, score_fit, score_decision, score_value,
      owner_id, next_follow_up, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Unpaid', 'Pending', 'Not Started', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    oppId,
    leadCode,
    accountId,
    body.partner_id || null,
    body.product_id || null,
    body.product_interest || null,
    body.opportunity_value_egp !== undefined && body.opportunity_value_egp !== "" ? Number(body.opportunity_value_egp) : null,
    body.sales_stage || "Identified",
    body.commercial_status || "Open",
    body.first_touch_source || "Unknown",
    body.source_evidence || null,
    body.last_touch_source || null,
    body.campaign || null,
    body.is_verified ? 1 : 0,
    body.is_qualified ? 1 : 0,
    body.score_icp ?? null,
    body.score_need ?? null,
    body.score_timing ?? null,
    body.score_fit ?? null,
    body.score_decision ?? null,
    body.score_value ?? null,
    body.owner_id || auth.user.id,
    body.next_follow_up || null,
    body.notes || null
  );

  logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "CRM_OPPORTUNITY_CREATED", entityType: "opportunity", entityId: oppId, details: { leadCode, business: body.business_name } });
  return NextResponse.json({ ok: true, id: oppId, lead_code: leadCode }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth("crm.manage");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();

  db.prepare(`
    UPDATE opportunities
    SET sales_stage = COALESCE(?, sales_stage),
        commercial_status = COALESCE(?, commercial_status),
        payment_status = COALESCE(?, payment_status),
        delivery_status = COALESCE(?, delivery_status),
        after_sales_status = COALESCE(?, after_sales_status),
        is_verified = COALESCE(?, is_verified),
        is_qualified = COALESCE(?, is_qualified),
        score_icp = COALESCE(?, score_icp),
        score_need = COALESCE(?, score_need),
        score_timing = COALESCE(?, score_timing),
        score_fit = COALESCE(?, score_fit),
        score_decision = COALESCE(?, score_decision),
        score_value = COALESCE(?, score_value),
        quote_date = COALESCE(?, quote_date),
        quote_value_egp = COALESCE(?, quote_value_egp),
        due_egp = COALESCE(?, due_egp),
        collected_egp = COALESCE(?, collected_egp),
        delivery_date = COALESCE(?, delivery_date),
        lost_reason = COALESCE(?, lost_reason),
        next_follow_up = COALESCE(?, next_follow_up),
        notes = COALESCE(?, notes),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(
    body.sales_stage ?? null,
    body.commercial_status ?? null,
    body.payment_status ?? null,
    body.delivery_status ?? null,
    body.after_sales_status ?? null,
    body.is_verified !== undefined ? (body.is_verified ? 1 : 0) : null,
    body.is_qualified !== undefined ? (body.is_qualified ? 1 : 0) : null,
    body.score_icp ?? null,
    body.score_need ?? null,
    body.score_timing ?? null,
    body.score_fit ?? null,
    body.score_decision ?? null,
    body.score_value ?? null,
    body.quote_date ?? null,
    body.quote_value_egp ?? null,
    body.due_egp ?? null,
    body.collected_egp ?? null,
    body.delivery_date ?? null,
    body.lost_reason ?? null,
    body.next_follow_up ?? null,
    body.notes ?? null,
    body.id
  );

  logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "CRM_OPPORTUNITY_UPDATED", entityType: "opportunity", entityId: body.id, details: body });
  return NextResponse.json({ ok: true });
}
