"use client";

import React, { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Beaker, Clapperboard, Plus, Megaphone, Clock } from "lucide-react";
import { formatEgp, formatNum, hasPerm, type Locale, type ModuleKey, type SessionUser } from "../types";

interface MarketingData {
  workloadCaps: {
    marketing_weekly_hours_cap: number;
    content_weekly_hours_cap: number;
    content_daily_hours_cap: number;
  };
  funnel: Array<{ stage: string; count: number }>;
  metrics: {
    cpl: number | null;
    cpql: number | null;
    cac: number | null;
    qualificationRate: number | null;
    leadToSaleConversion: number | null;
    marketingSourcedRevenue: number;
    aiToolsCost: number;
    contentProductionHours: number;
    qualifiedPerContentHour: number | null;
  };
  channels: Array<{
    id: string;
    name: string;
    segment: string;
    cost_model: string;
    time_allocation: string;
    kpi: string;
    criteria: string;
    spend_egp: number;
    hours_invested: number;
    leads_count: number;
    qualified_count: number;
    won_deals: number;
    attributed_revenue_egp: number;
    recommended_action: string;
  }>;
  content: Array<{
    id: string;
    day_number: number;
    publish_date: string;
    segment: string;
    category: string;
    goal: string;
    hook: string;
    script: string;
    format: string;
    cta: string;
    platform: string;
    max_hours: number;
    actual_hours: number;
    status: string;
    views: number | null;
    whatsapp_conversations: number | null;
    qualified_leads: number | null;
  }>;
  experiments: Array<{
    id: string;
    rank_order: number;
    hypothesis: string;
    segment: string;
    channel: string;
    offer: string;
    budget_cap_egp: number;
    duration_days: number;
    primary_kpi: string;
    min_criteria: string;
    impact: number;
    confidence: number;
    ease: number;
    ice_score: number;
    status: string;
    actual_result: string | null;
    learnings: string | null;
  }>;
}

export function MarketingModule({
  user,
  locale,
  activeSection,
}: {
  user: SessionUser;
  locale: Locale;
  activeSection: ModuleKey;
}) {
  const [data, setData] = useState<MarketingData | null>(null);
  const [showNewExp, setShowNewExp] = useState(false);
  const [expForm, setExpForm] = useState({
    hypothesis: "",
    segment: "سوبر",
    channel: "Direct",
    offer: "توصية مجانية",
    budget_cap_egp: "0",
    impact: "8",
    confidence: "8",
    ease: "8",
  });

  const isAr = locale === "ar";
  const canManage = hasPerm(user, "marketing.manage");

  const load = async () => {
    const res = await fetch("/api/marketing");
    if (res.ok) setData(await res.json());
  };

  useEffect(() => {
    load();
  }, []);

  async function updateContentStatus(id: string, status: string) {
    await fetch("/api/marketing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "content", id, status }),
    });
    load();
  }

  async function updateExperimentStatus(id: string, status: string) {
    await fetch("/api/marketing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "experiment", id, status }),
    });
    load();
  }

  async function updateChannelAction(id: string, recommended_action: string) {
    await fetch("/api/marketing", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "channel", id, recommended_action }),
    });
    load();
  }

  async function createExperiment(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/marketing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "experiment", ...expForm }),
    });
    setShowNewExp(false);
    setExpForm({ ...expForm, hypothesis: "" });
    load();
  }

  if (!data) return <div className="szx-card p-6 text-xs text-[#64748B]">Loading marketing intelligence...</div>;

  // 1. CONTENT STUDIO (30-Day Plan)
  if (activeSection === "content") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Clapperboard className="w-5 h-5 text-[#38BDF8]" />
              <span>{isAr ? "استوديو المحتوى — خطة الـ 30 يوماً" : "Content Studio — 30-Day Plan"}</span>
            </h1>
            <p className="text-xs text-[#64748B]">
              {isAr
                ? `سقف الإنتاج الأسبوعي: ${data.workloadCaps.content_weekly_hours_cap} ساعات • الحد الأقصى اليومي: ${data.workloadCaps.content_daily_hours_cap} ساعة • لا توجد أرقام منصات مختلقة`
                : `Weekly cap: ${data.workloadCaps.content_weekly_hours_cap}h • Daily max: ${data.workloadCaps.content_daily_hours_cap}h • Manual verified tracking only`}
            </p>
          </div>
        </div>

        <div className="szx-card overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#1F2A40] text-[#64748B]">
                <th className="p-3 text-right">{isAr ? "اليوم" : "Day"}</th>
                <th className="p-3 text-right">{isAr ? "الشريحة والهدف" : "Segment & Goal"}</th>
                <th className="p-3 text-right">{isAr ? "الخطاف (Hook) والسكريبت" : "Hook & Script"}</th>
                <th className="p-3 text-right">{isAr ? "CTA / المنصة" : "CTA / Platform"}</th>
                <th className="p-3 text-right">{isAr ? "الساعات" : "Max Hrs"}</th>
                <th className="p-3 text-right">{isAr ? "الحالة" : "Status"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2A40]/60">
              {data.content.map((c) => (
                <tr key={c.id} className="hover:bg-[#172033]/40">
                  <td className="p-3 font-mono text-[#38BDF8]">
                    D{c.day_number}
                    <div className="text-[10px] text-[#64748B]">{c.publish_date}</div>
                  </td>
                  <td className="p-3">
                    <div className="font-semibold">{c.segment}</div>
                    <div className="text-[10px] text-[#94A3B8]">{c.category}</div>
                  </td>
                  <td className="p-3 max-w-md">
                    <div className="font-semibold">{c.hook}</div>
                    <div className="text-[11px] text-[#94A3B8] mt-0.5 line-clamp-2">{c.script}</div>
                  </td>
                  <td className="p-3">
                    <div className="text-[#38BDF8]">{c.cta}</div>
                    <div className="text-[10px] text-[#64748B]">{c.format} • {c.platform}</div>
                  </td>
                  <td className="p-3">{c.max_hours}h</td>
                  <td className="p-3">
                    {canManage ? (
                      <select
                        value={c.status}
                        onChange={(e) => updateContentStatus(c.id, e.target.value)}
                        className="szx-input py-1 text-[11px]"
                      >
                        <option value="Planned">Planned</option>
                        <option value="In Production">In Production</option>
                        <option value="In Review">In Review</option>
                        <option value="Published">Published</option>
                        <option value="Archived">Archived</option>
                      </select>
                    ) : (
                      <span>{c.status}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 2. MARKETING EXPERIMENTATION LAB (15 ICE-Ranked Experiments)
  if (activeSection === "experiments") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Beaker className="w-5 h-5 text-[#38BDF8]" />
              <span>{isAr ? "مختبر التجارب التسويقية (15 تجربة مرتبة بـ ICE)" : "Marketing Experimentation Lab (ICE-Ranked)"}</span>
            </h1>
            <p className="text-xs text-[#64748B]">
              {isAr ? "مكتبة التجارب تحفظ الفرضيات الناجحة والفاشلة لمنع تكرار نفس الأخطاء." : "Experiment Library preserves successful and failed hypotheses to prevent repeated waste."}
            </p>
          </div>
          {canManage && (
            <button onClick={() => setShowNewExp(!showNewExp)} className="szx-btn-primary text-xs flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? "تجربة جديدة" : "New Experiment"}</span>
            </button>
          )}
        </div>

        {showNewExp && (
          <form onSubmit={createExperiment} className="szx-card p-4 grid md:grid-cols-4 gap-3">
            <input
              value={expForm.hypothesis}
              onChange={(e) => setExpForm({ ...expForm, hypothesis: e.target.value })}
              placeholder={isAr ? "الفرضية التسويقية..." : "Experiment hypothesis..."}
              className="szx-input md:col-span-2"
              required
            />
            <input value={expForm.channel} onChange={(e) => setExpForm({ ...expForm, channel: e.target.value })} placeholder="Channel" className="szx-input" />
            <input type="number" value={expForm.budget_cap_egp} onChange={(e) => setExpForm({ ...expForm, budget_cap_egp: e.target.value })} placeholder="Budget EGP" className="szx-input" />
            <input type="number" min={1} max={10} value={expForm.impact} onChange={(e) => setExpForm({ ...expForm, impact: e.target.value })} placeholder="Impact /10" className="szx-input" />
            <input type="number" min={1} max={10} value={expForm.confidence} onChange={(e) => setExpForm({ ...expForm, confidence: e.target.value })} placeholder="Confidence /10" className="szx-input" />
            <input type="number" min={1} max={10} value={expForm.ease} onChange={(e) => setExpForm({ ...expForm, ease: e.target.value })} placeholder="Ease /10" className="szx-input" />
            <button type="submit" className="szx-btn-primary text-xs">{isAr ? "إضافة للمختبر" : "Add Experiment"}</button>
          </form>
        )}

        <div className="szx-card overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#1F2A40] text-[#64748B]">
                <th className="p-3 text-right">#</th>
                <th className="p-3 text-right">{isAr ? "الفرضية والعرض" : "Hypothesis & Offer"}</th>
                <th className="p-3 text-right">{isAr ? "القناة / الشريحة" : "Channel / Segment"}</th>
                <th className="p-3 text-right">{isAr ? "معيار النجاح" : "Min Criteria"}</th>
                <th className="p-3 text-right">ICE</th>
                <th className="p-3 text-right">{isAr ? "سقف الميزانية" : "Budget Cap"}</th>
                <th className="p-3 text-right">{isAr ? "الحالة" : "Status"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2A40]/60">
              {data.experiments.map((ex) => (
                <tr key={ex.id}>
                  <td className="p-3 font-mono text-[#64748B]">{ex.rank_order}</td>
                  <td className="p-3">
                    <div className="font-semibold">{ex.hypothesis}</div>
                    <div className="text-[10px] text-[#94A3B8]">{ex.offer}</div>
                  </td>
                  <td className="p-3">{ex.channel} • {ex.segment}</td>
                  <td className="p-3 text-[#38BDF8]">{ex.min_criteria} ({ex.primary_kpi})</td>
                  <td className="p-3 font-bold text-[#22C55E]">{ex.ice_score}</td>
                  <td className="p-3">{formatEgp(ex.budget_cap_egp, locale)}</td>
                  <td className="p-3">
                    {canManage ? (
                      <select
                        value={ex.status}
                        onChange={(e) => updateExperimentStatus(ex.id, e.target.value)}
                        className="szx-input py-1 text-[11px]"
                      >
                        {["Backlog", "Approved", "Running", "Completed", "Killed", "Iterating", "Scaling"].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    ) : (
                      <span>{ex.status}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 3. CMO MARKETING COMMAND CENTER
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-[#38BDF8]" />
            <span>{isAr ? "مركز قيادة التسويق والنمو (CMO Command Center)" : "CMO Marketing Command Center"}</span>
          </h1>
          <p className="text-xs text-[#64748B]">
            {isAr
              ? "تحول من النشر إلى نمو B2B قائم على المبيعات • لا يتم التوصية بالتوسع بناءً على المشاهدات فقط"
              : "Sales-led B2B growth system • Never recommends scaling a channel based on views/engagement alone"}
          </p>
        </div>
        <div className="szx-elevated px-3 py-1.5 text-xs flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-[#38BDF8]" />
          <span>
            {isAr
              ? `الحدود الأسبوعية: ${data.workloadCaps.marketing_weekly_hours_cap}س إجمالي | ${data.workloadCaps.content_weekly_hours_cap}س محتوى | ${data.workloadCaps.content_daily_hours_cap}س/يوم`
              : `Caps: ${data.workloadCaps.marketing_weekly_hours_cap}h/wk total | ${data.workloadCaps.content_weekly_hours_cap}h/wk content | ${data.workloadCaps.content_daily_hours_cap}h/day`}
          </span>
        </div>
      </div>

      {/* Marketing Economics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="szx-card p-3.5">
          <div className="text-[11px] text-[#64748B]">CPL / CPQL</div>
          <div className="text-base font-bold mt-1">
            {formatEgp(data.metrics.cpl, locale)} / {formatEgp(data.metrics.cpql, locale)}
          </div>
        </div>
        <div className="szx-card p-3.5">
          <div className="text-[11px] text-[#64748B]">CAC / Marketing-Sourced Rev</div>
          <div className="text-base font-bold mt-1">
            {formatEgp(data.metrics.cac, locale)} / {formatEgp(data.metrics.marketingSourcedRevenue, locale)}
          </div>
        </div>
        <div className="szx-card p-3.5">
          <div className="text-[11px] text-[#64748B]">{isAr ? "تكلفة أدوات الذكاء الاصطناعي" : "AI Tools Subscriptions"}</div>
          <div className="text-base font-bold text-[#F59E0B] mt-1">{formatEgp(data.metrics.aiToolsCost, locale)}</div>
        </div>
        <div className="szx-card p-3.5">
          <div className="text-[11px] text-[#64748B]">{isAr ? "فرص مؤهلة / ساعة محتوى" : "Qualified / Content Hour"}</div>
          <div className="text-base font-bold text-[#38BDF8] mt-1">{formatNum(data.metrics.qualifiedPerContentHour)}</div>
        </div>
      </div>

      {/* 9-Stage Live Funnel Chart */}
      <div className="szx-card p-4">
        <h2 className="text-sm font-bold mb-3">{isAr ? "قمع الاستحواذ والمبيعات الحي (9 مراحل)" : "Live 9-Stage Acquisition & Sales Funnel"}</h2>
        <div className="h-56 w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.funnel}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F2A40" />
              <XAxis dataKey="stage" stroke="#64748B" fontSize={11} />
              <YAxis stroke="#64748B" fontSize={11} allowDecimals={false} />
              <Tooltip contentStyle={{ backgroundColor: "#111827", borderColor: "#1F2A40", color: "#F8FAFC", fontSize: 12 }} />
              <Bar dataKey="count" fill="#38BDF8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 18 Channels Comparison (Kill / Iterate / Scale) */}
      <div className="szx-card overflow-x-auto">
        <div className="p-3.5 border-b border-[#1F2A40] font-bold text-sm">
          {isAr ? "مقارنة قنوات النمو الـ 18 (Kill / Iterate / Scale)" : "18 Growth Channels Comparison (Kill / Iterate / Scale)"}
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[#1F2A40] text-[#64748B]">
              <th className="p-3 text-right">{isAr ? "القناة" : "Channel"}</th>
              <th className="p-3 text-right">{isAr ? "الشريحة" : "Segment"}</th>
              <th className="p-3 text-right">{isAr ? "التكلفة / الوقت" : "Cost / Time"}</th>
              <th className="p-3 text-right">{isAr ? "معيار الحكم" : "Decision Criteria"}</th>
              <th className="p-3 text-right">{isAr ? "الإجراء الموصى" : "Action"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1F2A40]/60">
            {data.channels.map((ch) => (
              <tr key={ch.id}>
                <td className="p-3 font-semibold text-[#38BDF8]">{ch.name}</td>
                <td className="p-3">{ch.segment}</td>
                <td className="p-3 text-[#94A3B8]">{ch.cost_model} • {ch.time_allocation}</td>
                <td className="p-3 max-w-xs text-[#CBD5E1]">{ch.criteria}</td>
                <td className="p-3">
                  {canManage ? (
                    <select
                      value={ch.recommended_action}
                      onChange={(e) => updateChannelAction(ch.id, e.target.value)}
                      className="szx-input py-1 text-[11px]"
                    >
                      <option value="Kill">Kill</option>
                      <option value="Iterate">Iterate</option>
                      <option value="Scale">Scale</option>
                    </select>
                  ) : (
                    <span>{ch.recommended_action}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
