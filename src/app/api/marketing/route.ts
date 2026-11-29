import { NextResponse } from "next/server";
import { getDb, newId } from "@/lib/db/client";
import { requireAuth, logAudit } from "@/lib/auth/session";
import { computeIceScore, safeDivide } from "@/lib/engines/kpi-engine";

export async function GET() {
  const auth = await requireAuth("marketing.view");
  if ("error" in auth) return auth.error;

  const db = getDb();
  const org = db.prepare("SELECT marketing_weekly_hours_cap, content_weekly_hours_cap, content_daily_hours_cap FROM organizations LIMIT 1").get();
  const channels = db.prepare("SELECT * FROM marketing_channels ORDER BY id ASC").all();
  const content = db.prepare("SELECT * FROM content_items ORDER BY day_number ASC").all() as Array<Record<string, unknown>>;
  const experiments = db.prepare("SELECT * FROM experiments ORDER BY ice_score DESC, rank_order ASC").all();
  const opps = db.prepare("SELECT * FROM opportunities").all() as Array<Record<string, unknown>>;
  const expenses = db.prepare("SELECT * FROM expenses").all() as Array<{ amount_egp: number; classification: string }>;

  // Live 9-stage funnel derived strictly from CRM records
  const stageOrder = ["Identified", "Contacted", "Responded", "Qualified", "Discovery", "Quotation", "Negotiation", "Won"];
  const funnel = stageOrder.map((st) => ({
    stage: st,
    count: opps.filter((o) => o.sales_stage === st).length,
  }));
  const collectedCount = opps.filter((o) => Number(o.collected_egp) > 0).length;
  funnel.push({ stage: "Collected", count: collectedCount });

  const totalLeads = opps.length;
  const qualifiedLeads = opps.filter((o) => Number(o.is_qualified) === 1).length;
  const wonDeals = opps.filter((o) => o.commercial_status === "Won").length;
  const marketingSourcedRev = opps
    .filter((o) => o.commercial_status === "Won" && o.first_touch_source !== "Unknown")
    .reduce((s, o) => s + (Number(o.opportunity_value_egp) || 0), 0);

  const marketingSpend = expenses
    .filter((e) => ["marketing_expense", "ai_subscription", "advertising"].includes(e.classification))
    .reduce((s, e) => s + e.amount_egp, 0);
  const aiToolsCost = expenses
    .filter((e) => e.classification === "ai_subscription")
    .reduce((s, e) => s + e.amount_egp, 0);
  const contentHours = content.reduce((s, c) => s + (Number(c.actual_hours) || 0), 0);

  const metrics = {
    cpl: safeDivide(marketingSpend, totalLeads),
    cpql: safeDivide(marketingSpend, qualifiedLeads),
    cac: safeDivide(marketingSpend, wonDeals),
    qualificationRate: safeDivide(qualifiedLeads, totalLeads),
    leadToSaleConversion: safeDivide(wonDeals, totalLeads),
    marketingSourcedRevenue: marketingSourcedRev,
    aiToolsCost,
    contentProductionHours: contentHours,
    qualifiedPerContentHour: safeDivide(qualifiedLeads, contentHours),
  };

  return NextResponse.json({
    workloadCaps: org,
    funnel,
    metrics,
    channels,
    content,
    experiments,
  });
}

export async function POST(req: Request) {
  const auth = await requireAuth("marketing.manage");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();

  if (body.type === "experiment") {
    const id = newId("exp-lab");
    const impact = Number(body.impact) || 7;
    const confidence = Number(body.confidence) || 7;
    const ease = Number(body.ease) || 7;
    const ice = computeIceScore(impact, confidence, ease);
    const count = (db.prepare("SELECT COUNT(*) as c FROM experiments").get() as { c: number }).c;

    db.prepare(`
      INSERT INTO experiments (
        id, rank_order, hypothesis, segment, channel, offer, creative,
        budget_cap_egp, duration_days, primary_kpi, secondary_kpi, min_criteria,
        impact, confidence, ease, ice_score, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, count + 1, body.hypothesis, body.segment || "سوبر", body.channel || "Direct",
      body.offer || "", body.creative || "", Number(body.budget_cap_egp) || 0,
      Number(body.duration_days) || 14, body.primary_kpi || "مؤهلون",
      body.secondary_kpi || "ردود", body.min_criteria || "", impact, confidence, ease, ice,
      body.status || "Backlog"
    );
    logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "EXPERIMENT_CREATED", entityType: "experiment", entityId: id });
    return NextResponse.json({ ok: true, id, ice_score: ice }, { status: 201 });
  }

  if (body.type === "content") {
    const id = newId("cnt");
    const count = (db.prepare("SELECT COUNT(*) as c FROM content_items").get() as { c: number }).c;
    db.prepare(`
      INSERT INTO content_items (
        id, day_number, publish_date, segment, category, goal, hook, script,
        format, cta, platform, kpi_target, hypothesis, max_hours, status, owner_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, count + 1, body.publish_date || new Date().toISOString().slice(0, 10),
      body.segment || "تجار", body.category || "Trust & Proof", body.goal || "إثبات",
      body.hook, body.script || "", body.format || "Reel", body.cta || "",
      body.platform || "FB/IG", body.kpi_target || "طلبات سعر", body.hypothesis || "",
      Number(body.max_hours) || 2, "Planned", auth.user.id
    );
    logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "CONTENT_CREATED", entityType: "content_item", entityId: id });
    return NextResponse.json({ ok: true, id }, { status: 201 });
  }

  return NextResponse.json({ error: "Unknown marketing entity type" }, { status: 400 });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth("marketing.manage");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();

  if (body.type === "content") {
    db.prepare(`
      UPDATE content_items
      SET status = COALESCE(?, status),
          actual_hours = COALESCE(?, actual_hours),
          published_url = COALESCE(?, published_url),
          reach = COALESCE(?, reach),
          views = COALESCE(?, views),
          engagement = COALESCE(?, engagement),
          whatsapp_conversations = COALESCE(?, whatsapp_conversations),
          qualified_leads = COALESCE(?, qualified_leads),
          updated_at = datetime('now')
      WHERE id = ?
    `).run(
      body.status ?? null, body.actual_hours ?? null, body.published_url ?? null,
      body.reach ?? null, body.views ?? null, body.engagement ?? null,
      body.whatsapp_conversations ?? null, body.qualified_leads ?? null, body.id
    );
    logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "CONTENT_UPDATED", entityType: "content_item", entityId: body.id, details: body });
    return NextResponse.json({ ok: true });
  }

  if (body.type === "experiment") {
    db.prepare(`
      UPDATE experiments
      SET status = COALESCE(?, status),
          actual_result = COALESCE(?, actual_result),
          evidence = COALESCE(?, evidence),
          learnings = COALESCE(?, learnings),
          final_decision = COALESCE(?, final_decision),
          updated_at = datetime('now')
      WHERE id = ?
    `).run(
      body.status ?? null, body.actual_result ?? null, body.evidence ?? null,
      body.learnings ?? null, body.final_decision ?? null, body.id
    );
    logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "EXPERIMENT_UPDATED", entityType: "experiment", entityId: body.id, details: body });
    return NextResponse.json({ ok: true });
  }

  if (body.type === "channel") {
    db.prepare(`
      UPDATE marketing_channels
      SET spend_egp = COALESCE(?, spend_egp),
          hours_invested = COALESCE(?, hours_invested),
          leads_count = COALESCE(?, leads_count),
          qualified_count = COALESCE(?, qualified_count),
          won_deals = COALESCE(?, won_deals),
          attributed_revenue_egp = COALESCE(?, attributed_revenue_egp),
          recommended_action = COALESCE(?, recommended_action)
      WHERE id = ?
    `).run(
      body.spend_egp ?? null, body.hours_invested ?? null, body.leads_count ?? null,
      body.qualified_count ?? null, body.won_deals ?? null, body.attributed_revenue_egp ?? null,
      body.recommended_action ?? null, body.id
    );
    logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "CHANNEL_UPDATED", entityType: "marketing_channel", entityId: body.id, details: body });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown update type" }, { status: 400 });
}
