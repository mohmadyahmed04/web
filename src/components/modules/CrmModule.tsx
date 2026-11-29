"use client";

import React, { useEffect, useState } from "react";
import { Plus, Handshake, PhoneCall, ShieldAlert, CheckCircle2 } from "lucide-react";
import { formatEgp, hasPerm, type Locale, type ModuleKey, type SessionUser } from "../types";
import { CRM_SALES_STAGES } from "@/lib/engines/crm-engine";

interface Opportunity {
  id: string;
  lead_code: string;
  business_name: string;
  segment: string | null;
  city: string | null;
  phone: string | null;
  product_interest: string | null;
  opportunity_value_egp: number | null;
  sales_stage: string;
  commercial_status: string;
  payment_status: string;
  delivery_status: string;
  after_sales_status: string;
  first_touch_source: string;
  source_evidence: string | null;
  is_verified: number;
  is_qualified: number;
  computed_score: number | null;
  computed_class: string;
  computed_probability: number;
  computed_weighted_egp: number;
  due_egp: number | null;
  collected_egp: number | null;
  computed_balance_egp: number | null;
  invoice_id: string | null;
  next_follow_up: string | null;
  notes: string | null;
  data_classification: string;
}

interface Partner {
  id: string;
  code: string;
  business_name: string;
  category: string;
  city: string;
  phone: string;
  terms_approved: number;
  activation_status: string;
  referrals_count: number;
  orders_count: number;
  revenue_egp: number;
  outstanding_egp: number;
}

export function CrmModule({
  user,
  locale,
  activeSection,
}: {
  user: SessionUser;
  locale: Locale;
  activeSection: ModuleKey;
}) {
  const [opps, setOpps] = useState<Opportunity[]>([]);
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [partners, setPartners] = useState<Partner[]>([]);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({
    business_name: "",
    segment: "Supermarkets & Mini-Markets",
    city: "القاهرة",
    phone: "",
    product_interest: "Single-Door Beverage Display (327L)",
    opportunity_value_egp: "25000",
    first_touch_source: "Direct Outreach",
    source_evidence: "",
    is_verified: true,
    is_qualified: false,
    score_icp: "16",
    score_need: "20",
    score_timing: "15",
    score_fit: "12",
    score_decision: "8",
    score_value: "8",
  });
  const [partnerForm, setPartnerForm] = useState({
    business_name: "",
    category: "Refrigeration Distributor",
    city: "القاهرة",
    phone: "",
    commercial_terms: "Wholesale non-exclusive terms pending BOM approval",
  });

  const isAr = locale === "ar";
  const canManage = hasPerm(user, "crm.manage");

  const load = async () => {
    const [cRes, pRes] = await Promise.all([fetch("/api/crm"), fetch("/api/partners")]);
    if (cRes.ok) {
      const cj = await cRes.json();
      setOpps(cj.opportunities || []);
      setSummary(cj.summary || {});
    }
    if (pRes.ok) {
      const pj = await pRes.json();
      setPartners(pj.partners || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  async function createOpportunity(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/crm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        opportunity_value_egp: Number(form.opportunity_value_egp) || null,
        score_icp: Number(form.score_icp),
        score_need: Number(form.score_need),
        score_timing: Number(form.score_timing),
        score_fit: Number(form.score_fit),
        score_decision: Number(form.score_decision),
        score_value: Number(form.score_value),
      }),
    });
    setShowNew(false);
    setForm({ ...form, business_name: "", phone: "", source_evidence: "" });
    load();
  }

  async function updateOpp(id: string, patch: Record<string, unknown>) {
    await fetch("/api/crm", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...patch }),
    });
    load();
  }

  async function createPartner(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/partners", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(partnerForm),
    });
    setPartnerForm({ ...partnerForm, business_name: "", phone: "" });
    setShowNew(false);
    load();
  }

  // PARTNERSHIPS VIEW
  if (activeSection === "partners") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold">{isAr ? "التوزيع والشراكات الاستراتيجية" : "Distribution & Partnerships"}</h1>
            <p className="text-xs text-[#64748B]">
              {isAr ? "تجار التبريد والموزعون وشركات تجهيز المطاعم والمقاولون" : "Refrigeration distributors, equipment traders, fit-out companies, and contractors"}
            </p>
          </div>
          {canManage && (
            <button onClick={() => setShowNew(!showNew)} className="szx-btn-primary text-xs flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? "إضافة شريك / موزع" : "Add Partner"}</span>
            </button>
          )}
        </div>

        {showNew && (
          <form onSubmit={createPartner} className="szx-card p-4 grid md:grid-cols-4 gap-3">
            <input
              value={partnerForm.business_name}
              onChange={(e) => setPartnerForm({ ...partnerForm, business_name: e.target.value })}
              placeholder={isAr ? "اسم التاجر أو الشركة..." : "Partner business name..."}
              className="szx-input"
              required
            />
            <select
              value={partnerForm.category}
              onChange={(e) => setPartnerForm({ ...partnerForm, category: e.target.value })}
              className="szx-input"
            >
              <option>Refrigeration Distributor</option>
              <option>Equipment Trader</option>
              <option>Restaurant Fit-out Company</option>
              <option>Interior Designer</option>
              <option>Contractor</option>
              <option>Refrigeration Technician</option>
              <option>Referral Partner</option>
            </select>
            <input
              value={partnerForm.city}
              onChange={(e) => setPartnerForm({ ...partnerForm, city: e.target.value })}
              placeholder={isAr ? "المدينة" : "City"}
              className="szx-input"
            />
            <input
              value={partnerForm.phone}
              onChange={(e) => setPartnerForm({ ...partnerForm, phone: e.target.value })}
              placeholder={isAr ? "هاتف تجاري معلن" : "Public business phone"}
              className="szx-input"
            />
            <div className="md:col-span-4 flex justify-end gap-2">
              <button type="button" onClick={() => setShowNew(false)} className="szx-btn-ghost text-xs">{isAr ? "إلغاء" : "Cancel"}</button>
              <button type="submit" className="szx-btn-primary text-xs">{isAr ? "حفظ الشريك" : "Save Partner"}</button>
            </div>
          </form>
        )}

        {partners.length === 0 ? (
          <div className="szx-card p-8 text-center space-y-2">
            <Handshake className="w-8 h-8 text-[#38BDF8] mx-auto" />
            <p className="text-sm font-semibold">{isAr ? "لا يوجد شركاء مسجلون بعد" : "No partners recorded yet"}</p>
            <p className="text-xs text-[#64748B]">
              {isAr ? "ابدأ بإضافة أول 10 تجار تبريد ومجهزي محلات حسب خطة الأسبوع السادس." : "Start onboarding refrigeration traders and fit-out partners per Week 6 roadmap."}
            </p>
          </div>
        ) : (
          <div className="szx-card overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#1F2A40] text-[#64748B]">
                  <th className="p-3 text-right">ID</th>
                  <th className="p-3 text-right">{isAr ? "الشريك" : "Partner"}</th>
                  <th className="p-3 text-right">{isAr ? "الفئة" : "Category"}</th>
                  <th className="p-3 text-right">{isAr ? "المدينة" : "City"}</th>
                  <th className="p-3 text-right">{isAr ? "الحالة" : "Status"}</th>
                  <th className="p-3 text-right">{isAr ? "الإيراد" : "Revenue"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2A40]/60">
                {partners.map((p) => (
                  <tr key={p.id}>
                    <td className="p-3 font-mono text-[#38BDF8]">{p.code}</td>
                    <td className="p-3 font-semibold">{p.business_name}</td>
                    <td className="p-3">{p.category}</td>
                    <td className="p-3">{p.city}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded bg-[#38BDF8]/15 text-[#38BDF8]">{p.activation_status}</span>
                    </td>
                    <td className="p-3">{formatEgp(p.revenue_egp, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // SALES CRM & LEAD GENERATION VIEW
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">
            {activeSection === "leads"
              ? isAr ? "مركز توليد والتحقق من الفرص (Lead Generation)" : "Lead Generation & Verification Center"
              : isAr ? "نظام إدارة المبيعات (Sales CRM)" : "Sales CRM & Pipeline"}
          </h1>
          <p className="text-xs text-[#64748B]">
            {isAr
              ? "13 مرحلة بيع • تقييم تلقائي من 100 نقطة (ICP/20 + Need/25 + Timing/20 + Fit/15 + Decision/10 + Value/10) • فصل كامل لحالات البيع والتحصيل والتسليم"
              : "13 stages • Automatic 0–100 lead scoring • Separated sales, payment, delivery, and after-sales statuses"}
          </p>
        </div>
        {canManage && (
          <button onClick={() => setShowNew(!showNew)} className="szx-btn-primary text-xs flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? "إضافة فرصة / عميل B2B" : "Add B2B Lead / Opportunity"}</span>
          </button>
        )}
      </div>

      {/* CRM Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="szx-card p-3">
          <div className="text-[11px] text-[#64748B]">{isAr ? "الفرص المفتوحة" : "Open Pipeline"}</div>
          <div className="text-lg font-bold mt-1">{formatEgp(summary.pipelineValueEgp ?? 0, locale)}</div>
          <div className="text-[10px] text-[#94A3B8]">{summary.openCount ?? 0} opps</div>
        </div>
        <div className="szx-card p-3">
          <div className="text-[11px] text-[#64748B]">{isAr ? "القيمة المرجّحة" : "Weighted Open"}</div>
          <div className="text-lg font-bold text-[#38BDF8] mt-1">{formatEgp(summary.weightedPipelineEgp ?? 0, locale)}</div>
        </div>
        <div className="szx-card p-3">
          <div className="text-[11px] text-[#64748B]">{isAr ? "الفرص المؤهلة" : "Qualified Open"}</div>
          <div className="text-lg font-bold text-[#22C55E] mt-1">{summary.qualifiedOpenCount ?? 0}</div>
        </div>
        <div className="szx-card p-3">
          <div className="text-[11px] text-[#64748B]">{isAr ? "الصفقات المغلقة (Won)" : "Won Value (Incl. Hist)"}</div>
          <div className="text-lg font-bold mt-1">{formatEgp(summary.wonValueEgp ?? 0, locale)}</div>
          <div className="text-[10px] text-[#94A3B8]">{summary.wonCount ?? 0} won</div>
        </div>
        <div className="szx-card p-3">
          <div className="text-[11px] text-[#64748B]">{isAr ? "المحصّل مقابل المستحق" : "Collected / Due"}</div>
          <div className="text-lg font-bold text-[#F59E0B] mt-1">{formatEgp(summary.totalCollectedEgp ?? 0, locale)}</div>
          <div className="text-[10px] text-[#94A3B8]">of {formatEgp(summary.totalDueEgp ?? 0, locale)}</div>
        </div>
      </div>

      {/* Add New Lead / Opportunity Form */}
      {showNew && (
        <form onSubmit={createOpportunity} className="szx-card p-4 space-y-3">
          <div className="text-xs font-bold text-[#38BDF8]">{isAr ? "تسجيل فرصة B2B جديدة (مع فحص التكرار التلقائي)" : "Create B2B Opportunity (with automatic duplicate detection)"}</div>
          <div className="grid md:grid-cols-4 gap-3">
            <input
              value={form.business_name}
              onChange={(e) => setForm({ ...form, business_name: e.target.value })}
              placeholder={isAr ? "اسم النشاط التجاري *" : "Business Name *"}
              className="szx-input"
              required
            />
            <select value={form.segment} onChange={(e) => setForm({ ...form, segment: e.target.value })} className="szx-input">
              <option>Refrigeration Traders & Distributors</option>
              <option>Supermarkets & Mini-Markets</option>
              <option>Cafés</option>
              <option>Restaurants</option>
              <option>Butchers</option>
              <option>Bakeries & Desserts</option>
              <option>Cheese Retailers</option>
              <option>Commercial Fit-out Partners</option>
            </select>
            <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder={isAr ? "المدينة" : "City"} className="szx-input" />
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder={isAr ? "رقم هاتف النشاط" : "Public business phone"} className="szx-input" />
            <input value={form.product_interest} onChange={(e) => setForm({ ...form, product_interest: e.target.value })} placeholder={isAr ? "المنتج المطلوب" : "Product of interest"} className="szx-input" />
            <input type="number" value={form.opportunity_value_egp} onChange={(e) => setForm({ ...form, opportunity_value_egp: e.target.value })} placeholder="Value EGP" className="szx-input" />
            <select value={form.first_touch_source} onChange={(e) => setForm({ ...form, first_touch_source: e.target.value })} className="szx-input">
              <option>Direct Outreach</option>
              <option>Google Maps</option>
              <option>WhatsApp Inbound</option>
              <option>Facebook Groups</option>
              <option>Partner Referral</option>
              <option>Unknown</option>
            </select>
            <input value={form.source_evidence} onChange={(e) => setForm({ ...form, source_evidence: e.target.value })} placeholder={isAr ? "دليل المصدر أو الاحتياج" : "Source / need evidence"} className="szx-input" />
          </div>

          <div className="grid grid-cols-3 md:grid-cols-6 gap-2 text-xs">
            <label className="flex flex-col gap-1"><span className="text-[10px] text-[#64748B]">ICP /20</span><input type="number" max={20} min={0} value={form.score_icp} onChange={(e) => setForm({ ...form, score_icp: e.target.value })} className="szx-input py-1" /></label>
            <label className="flex flex-col gap-1"><span className="text-[10px] text-[#64748B]">Need /25</span><input type="number" max={25} min={0} value={form.score_need} onChange={(e) => setForm({ ...form, score_need: e.target.value })} className="szx-input py-1" /></label>
            <label className="flex flex-col gap-1"><span className="text-[10px] text-[#64748B]">Timing /20</span><input type="number" max={20} min={0} value={form.score_timing} onChange={(e) => setForm({ ...form, score_timing: e.target.value })} className="szx-input py-1" /></label>
            <label className="flex flex-col gap-1"><span className="text-[10px] text-[#64748B]">Fit /15</span><input type="number" max={15} min={0} value={form.score_fit} onChange={(e) => setForm({ ...form, score_fit: e.target.value })} className="szx-input py-1" /></label>
            <label className="flex flex-col gap-1"><span className="text-[10px] text-[#64748B]">Decision /10</span><input type="number" max={10} min={0} value={form.score_decision} onChange={(e) => setForm({ ...form, score_decision: e.target.value })} className="szx-input py-1" /></label>
            <label className="flex flex-col gap-1"><span className="text-[10px] text-[#64748B]">Value /10</span><input type="number" max={10} min={0} value={form.score_value} onChange={(e) => setForm({ ...form, score_value: e.target.value })} className="szx-input py-1" /></label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex items-center gap-4 text-xs">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={form.is_verified} onChange={(e) => setForm({ ...form, is_verified: e.target.checked })} />
                <span>{isAr ? "بيانات موثقة (Verified)" : "Verified"}</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={form.is_qualified} onChange={(e) => setForm({ ...form, is_qualified: e.target.checked })} />
                <span>{isAr ? "فرصة مؤهلة (Qualified)" : "Qualified"}</span>
              </label>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setShowNew(false)} className="szx-btn-ghost text-xs">{isAr ? "إلغاء" : "Cancel"}</button>
              <button type="submit" className="szx-btn-primary text-xs">{isAr ? "حفظ الفرصة في الـ CRM" : "Save Opportunity"}</button>
            </div>
          </div>
        </form>
      )}

      {/* CRM Table */}
      <div className="szx-card overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-[#1F2A40] text-[#64748B]">
              <th className="p-3 text-right">Lead ID</th>
              <th className="p-3 text-right">{isAr ? "العميل / النشاط" : "Business"}</th>
              <th className="p-3 text-right">{isAr ? "المنتج والقيمة" : "Product & Value"}</th>
              <th className="p-3 text-right">{isAr ? "التقييم" : "Score / Class"}</th>
              <th className="p-3 text-right">{isAr ? "المرحلة والحالة" : "Stage & Status"}</th>
              <th className="p-3 text-right">{isAr ? "المصدر" : "Attribution"}</th>
              <th className="p-3 text-right">{isAr ? "التحصيل والتسليم" : "Payment & Delivery"}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1F2A40]/60">
            {opps.map((o) => (
              <tr key={o.id} className="hover:bg-[#172033]/50">
                <td className="p-3 font-mono text-[#38BDF8]">
                  <div>{o.lead_code}</div>
                  {o.data_classification === "historical" && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#F59E0B]/15 text-[#F59E0B]">HISTORICAL</span>
                  )}
                </td>
                <td className="p-3">
                  <div className="font-semibold">{o.business_name}</div>
                  <div className="text-[10px] text-[#64748B]">{o.segment || "N/A"} {o.city ? `• ${o.city}` : ""}</div>
                  {o.phone && <div className="text-[10px] text-[#94A3B8] flex items-center gap-1 mt-0.5"><PhoneCall className="w-3 h-3" /> {o.phone}</div>}
                </td>
                <td className="p-3">
                  <div>{o.product_interest || "N/A"}</div>
                  <div className="font-bold text-[#F8FAFC]">{formatEgp(o.opportunity_value_egp, locale)}</div>
                  {o.commercial_status === "Open" && (
                    <div className="text-[10px] text-[#38BDF8]">
                      Weighted: {formatEgp(o.computed_weighted_egp, locale)} ({Math.round(o.computed_probability * 100)}%)
                    </div>
                  )}
                </td>
                <td className="p-3">
                  <div className="font-bold">{o.computed_score !== null ? `${o.computed_score}/100` : "N/A"}</div>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                      o.computed_class === "HOT"
                        ? "bg-[#EF4444]/15 text-[#EF4444]"
                        : o.computed_class === "WARM"
                        ? "bg-[#F59E0B]/15 text-[#F59E0B]"
                        : o.computed_class === "NURTURE"
                        ? "bg-[#38BDF8]/15 text-[#38BDF8]"
                        : "bg-[#64748B]/20 text-[#94A3B8]"
                    }`}
                  >
                    {o.computed_class}
                  </span>
                </td>
                <td className="p-3 space-y-1">
                  {canManage ? (
                    <>
                      <select
                        value={o.sales_stage}
                        onChange={(e) => updateOpp(o.id, { sales_stage: e.target.value })}
                        className="szx-input py-1 text-[11px] w-full"
                      >
                        {CRM_SALES_STAGES.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                      <select
                        value={o.commercial_status}
                        onChange={(e) => updateOpp(o.id, { commercial_status: e.target.value })}
                        className="szx-input py-1 text-[11px] w-full"
                      >
                        <option value="Open">Open</option>
                        <option value="Won">Won</option>
                        <option value="Lost">Lost</option>
                        <option value="On Hold">On Hold</option>
                      </select>
                    </>
                  ) : (
                    <div>{o.sales_stage} ({o.commercial_status})</div>
                  )}
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-1">
                    {o.first_touch_source === "Unknown" ? (
                      <ShieldAlert className="w-3.5 h-3.5 text-[#F59E0B]" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E]" />
                    )}
                    <span className="font-medium">{o.first_touch_source}</span>
                  </div>
                  {o.source_evidence && <div className="text-[10px] text-[#64748B] mt-0.5 max-w-[160px]">{o.source_evidence}</div>}
                </td>
                <td className="p-3">
                  <div className="text-[11px]">{o.payment_status}</div>
                  {o.due_egp !== null && (
                    <div className="text-[10px] text-[#94A3B8]">
                      {isAr ? "محصّل:" : "Coll:"} {formatEgp(o.collected_egp, locale)} | {isAr ? "متبقي:" : "Bal:"} {formatEgp(o.computed_balance_egp, locale)}
                    </div>
                  )}
                  <div className="text-[10px] text-[#64748B] mt-0.5">
                    {isAr ? "التسليم:" : "Delivery:"} {o.delivery_status}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
