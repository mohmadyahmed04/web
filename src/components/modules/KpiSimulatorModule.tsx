"use client";

import React, { useEffect, useState } from "react";
import { Calculator, BarChart3, AlertTriangle, History } from "lucide-react";
import { computeKpiStatus, simulateRevenue, type ScenarioName } from "@/lib/engines/kpi-engine";
import { formatEgp, formatNum, hasPerm, type Locale, type SessionUser } from "../types";

interface KpiRow {
  id: string;
  code: string;
  name: string;
  category: string;
  definition: string;
  formula_basis: string;
  baseline_raw: string | null;
  con_30: number | null; con_60: number | null; con_90: number | null;
  base_30: number | null; base_60: number | null; base_90: number | null;
  agg_30: number | null; agg_60: number | null; agg_90: number | null;
  actual_30: number | null; actual_60: number | null; actual_90: number | null;
  owner_role: string;
  frequency: string;
  corrective_action: string;
  source_file: string;
  source_row: number;
}

const CATEGORIES = [
  "All",
  "Business",
  "Marketing",
  "Sales",
  "Content",
  "Distribution & Partnerships",
  "Operations",
  "Customer Experience",
];

export function KpiSimulatorModule({ user, locale }: { user: SessionUser; locale: Locale }) {
  const [kpis, setKpis] = useState<KpiRow[]>([]);
  const [historical, setHistorical] = useState<Array<{ id: string; period: string; metric: string; value: number | null; notes: string | null }>>([]);
  const [tab, setTab] = useState<"register" | "simulator" | "historical">("register");
  const [category, setCategory] = useState("All");
  const [scenario, setScenario] = useState<ScenarioName>("Base");
  const [edits, setEdits] = useState<Record<string, string>>({});

  // Revenue Reverse Engineering Simulator State (Forecast Assumption — never actual!)
  const [sim, setSim] = useState({
    targetRevenue: 250000,
    aovEgp: 50000,
    winRate: 0.25,
    quotationRate: 0.6,
    qualificationRate: 0.3,
    outreachConversion: 0.2,
    cacEgp: 2500,
    contributionMarginPct: 0.28,
    unitsPerDeal: 1,
    availableCapacityUnits: 15,
  });

  const isAr = locale === "ar";
  const canManage = hasPerm(user, "kpi.manage");

  const load = async () => {
    const res = await fetch("/api/kpis");
    if (res.ok) {
      const json = await res.json();
      setKpis(json.kpis || []);
      setHistorical(json.historical || []);
      if (json.monthlyManufacturingCapacity) {
        setSim((prev) => ({ ...prev, availableCapacityUnits: json.monthlyManufacturingCapacity }));
      }
    }
  };

  useEffect(() => {
    load();
  }, []);

  async function saveActual(id: string) {
    const val = Number(edits[id]);
    if (!Number.isFinite(val)) return;
    await fetch("/api/kpis", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, actual_30: val }),
    });
    load();
  }

  function applyScenarioPreset(sc: ScenarioName) {
    if (sc === "Conservative") {
      setSim((s) => ({ ...s, aovEgp: 25000, winRate: 0.15, quotationRate: 0.5, qualificationRate: 0.2, outreachConversion: 0.15 }));
    } else if (sc === "Base") {
      setSim((s) => ({ ...s, aovEgp: 50000, winRate: 0.25, quotationRate: 0.6, qualificationRate: 0.3, outreachConversion: 0.2 }));
    } else {
      setSim((s) => ({ ...s, aovEgp: 75000, winRate: 0.35, quotationRate: 0.7, qualificationRate: 0.4, outreachConversion: 0.25 }));
    }
  }

  const simResult = simulateRevenue(sim);
  const filteredKpis = category === "All" ? kpis : kpis.filter((k) => k.category === category);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#38BDF8]" />
            <span>{isAr ? "مركز مؤشرات الأداء (88 KPI) ومحاكي الإيرادات" : "KPI Center (88 KPIs) & Revenue Simulator"}</span>
          </h1>
          <p className="text-xs text-[#64748B]">
            {isAr
              ? "جميع المؤشرات مستوردة من SUB_ZERO_X_KPI_Dashboard.xlsx مع إرجاع N/A عند غياب المدخلات أو القسمة على صفر"
              : "All 88 KPIs ingested from SUB_ZERO_X_KPI_Dashboard.xlsx — returns N/A on missing inputs or zero denominators"}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setTab("register")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${tab === "register" ? "bg-[#38BDF8] text-[#0B1220]" : "szx-btn-ghost"}`}
          >
            {isAr ? `سجل المؤشرات (${kpis.length})` : `KPI Register (${kpis.length})`}
          </button>
          <button
            onClick={() => setTab("simulator")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer flex items-center gap-1 ${tab === "simulator" ? "bg-[#38BDF8] text-[#0B1220]" : "szx-btn-ghost"}`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>{isAr ? "محاكي عكس هندسة الإيرادات" : "Revenue Simulator"}</span>
          </button>
          <button
            onClick={() => setTab("historical")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer flex items-center gap-1 ${tab === "historical" ? "bg-[#38BDF8] text-[#0B1220]" : "szx-btn-ghost"}`}
          >
            <History className="w-3.5 h-3.5" />
            <span>{isAr ? "البيانات التاريخية" : "Historical Periods"}</span>
          </button>
        </div>
      </div>

      {tab === "register" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`px-2.5 py-1 rounded text-xs cursor-pointer ${category === c ? "bg-[#38BDF8]/20 text-[#38BDF8] border border-[#38BDF8]/50" : "bg-[#172033] text-[#94A3B8]"}`}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-[#64748B]">{isAr ? "سيناريو الأهداف:" : "Scenario:"}</span>
              {(["Conservative", "Base", "Aggressive"] as const).map((sc) => (
                <button
                  key={sc}
                  onClick={() => setScenario(sc)}
                  className={`px-2.5 py-1 rounded cursor-pointer ${scenario === sc ? "bg-[#38BDF8] text-[#0B1220] font-semibold" : "szx-btn-ghost"}`}
                >
                  {sc}
                </button>
              ))}
            </div>
          </div>

          <div className="szx-card overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#1F2A40] text-[#64748B]">
                  <th className="p-2.5 text-right">Code</th>
                  <th className="p-2.5 text-right">{isAr ? "المؤشر والتعريف" : "KPI & Definition"}</th>
                  <th className="p-2.5 text-right">{isAr ? "الأساس" : "Baseline"}</th>
                  <th className="p-2.5 text-center">30d ({scenario})</th>
                  <th className="p-2.5 text-center">60d ({scenario})</th>
                  <th className="p-2.5 text-center">90d ({scenario})</th>
                  <th className="p-2.5 text-center">{isAr ? "الفعلي 30d" : "Actual 30d"}</th>
                  <th className="p-2.5 text-center">{isAr ? "الحالة" : "Status"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2A40]/60">
                {filteredKpis.map((k) => {
                  const t30 = scenario === "Conservative" ? k.con_30 : scenario === "Base" ? k.base_30 : k.agg_30;
                  const t60 = scenario === "Conservative" ? k.con_60 : scenario === "Base" ? k.base_60 : k.agg_60;
                  const t90 = scenario === "Conservative" ? k.con_90 : scenario === "Base" ? k.base_90 : k.agg_90;
                  const st = computeKpiStatus(k.actual_30, t30);
                  return (
                    <tr key={k.id} className="hover:bg-[#172033]/40">
                      <td className="p-2.5 font-mono text-[#38BDF8]">{k.code}</td>
                      <td className="p-2.5">
                        <div className="font-semibold">{k.name}</div>
                        <div className="text-[10px] text-[#94A3B8]">{k.definition} • {k.formula_basis}</div>
                      </td>
                      <td className="p-2.5 text-[#94A3B8]">{k.baseline_raw || "N/A"}</td>
                      <td className="p-2.5 text-center">{formatNum(t30)}</td>
                      <td className="p-2.5 text-center">{formatNum(t60)}</td>
                      <td className="p-2.5 text-center font-semibold">{formatNum(t90)}</td>
                      <td className="p-2.5 text-center">
                        {canManage ? (
                          <div className="flex items-center justify-center gap-1">
                            <input
                              type="number"
                              step="any"
                              placeholder={k.actual_30 !== null ? String(k.actual_30) : "N/A"}
                              value={edits[k.id] ?? ""}
                              onChange={(e) => setEdits({ ...edits, [k.id]: e.target.value })}
                              className="szx-input w-16 py-0.5 text-center text-[11px]"
                            />
                            <button onClick={() => saveActual(k.id)} className="szx-btn-ghost py-0.5 px-1.5 text-[10px]">
                              ✓
                            </button>
                          </div>
                        ) : (
                          <span>{formatNum(k.actual_30)}</span>
                        )}
                      </td>
                      <td className="p-2.5 text-center">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                            st === "green"
                              ? "bg-[#22C55E]/15 text-[#22C55E]"
                              : st === "yellow"
                              ? "bg-[#F59E0B]/15 text-[#F59E0B]"
                              : st === "red"
                              ? "bg-[#EF4444]/15 text-[#EF4444]"
                              : "bg-[#64748B]/20 text-[#94A3B8]"
                          }`}
                        >
                          {st === "insufficient_data" ? "N/A" : st.toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "simulator" && (
        <div className="space-y-4">
          <div className="p-3 rounded-lg bg-[#F59E0B]/10 border border-[#F59E0B]/40 text-xs text-[#FCD34D] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {isAr
                ? "تنبيه حوكمة: نتائج المحاكي هي افتراضات تخطيطية (Forecast Assumptions) وليست توقعات معتمدة أو نتائج فعلية."
                : "Governance Notice: Simulated outputs are planning assumptions only — clearly separated from actual results and approved forecasts."}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#94A3B8]">{isAr ? "هدف الإيراد:" : "Revenue Presets:"}</span>
            {[100000, 250000, 500000, 1000000].map((rev) => (
              <button
                key={rev}
                onClick={() => setSim({ ...sim, targetRevenue: rev })}
                className={`px-3 py-1 rounded text-xs cursor-pointer ${sim.targetRevenue === rev ? "bg-[#38BDF8] text-[#0B1220] font-bold" : "szx-btn-ghost"}`}
              >
                {formatEgp(rev, locale)}
              </button>
            ))}
            <span className="text-xs text-[#94A3B8] mr-3">{isAr ? "سيناريو الافتراضات:" : "Assumption Profile:"}</span>
            {(["Conservative", "Base", "Aggressive"] as const).map((sc) => (
              <button key={sc} onClick={() => applyScenarioPreset(sc)} className="szx-btn-ghost text-xs py-1">
                {sc}
              </button>
            ))}
          </div>

          <div className="grid lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 szx-card p-4 grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-[#94A3B8]">Target Revenue (EGP)</span>
                <input type="number" value={sim.targetRevenue} onChange={(e) => setSim({ ...sim, targetRevenue: Number(e.target.value) })} className="szx-input w-full" />
              </label>
              <label className="space-y-1">
                <span className="text-[#94A3B8]">AOV (EGP)</span>
                <input type="number" value={sim.aovEgp} onChange={(e) => setSim({ ...sim, aovEgp: Number(e.target.value) })} className="szx-input w-full" />
              </label>
              <label className="space-y-1">
                <span className="text-[#94A3B8]">Quote Win Rate (0–1)</span>
                <input type="number" step="0.05" value={sim.winRate} onChange={(e) => setSim({ ...sim, winRate: Number(e.target.value) })} className="szx-input w-full" />
              </label>
              <label className="space-y-1">
                <span className="text-[#94A3B8]">Quote / Qualified (0–1)</span>
                <input type="number" step="0.05" value={sim.quotationRate} onChange={(e) => setSim({ ...sim, quotationRate: Number(e.target.value) })} className="szx-input w-full" />
              </label>
              <label className="space-y-1">
                <span className="text-[#94A3B8]">Qualification Rate (0–1)</span>
                <input type="number" step="0.05" value={sim.qualificationRate} onChange={(e) => setSim({ ...sim, qualificationRate: Number(e.target.value) })} className="szx-input w-full" />
              </label>
              <label className="space-y-1">
                <span className="text-[#94A3B8]">Lead / Attempt (0–1)</span>
                <input type="number" step="0.05" value={sim.outreachConversion} onChange={(e) => setSim({ ...sim, outreachConversion: Number(e.target.value) })} className="szx-input w-full" />
              </label>
              <label className="space-y-1">
                <span className="text-[#94A3B8]">CAC (EGP)</span>
                <input type="number" value={sim.cacEgp} onChange={(e) => setSim({ ...sim, cacEgp: Number(e.target.value) })} className="szx-input w-full" />
              </label>
              <label className="space-y-1">
                <span className="text-[#94A3B8]">Capacity (Units/mo)</span>
                <input type="number" value={sim.availableCapacityUnits} onChange={(e) => setSim({ ...sim, availableCapacityUnits: Number(e.target.value) })} className="szx-input w-full" />
              </label>
            </div>

            <div className="lg:col-span-7 szx-card p-4 space-y-4">
              {simResult.exceedsCapacity && (
                <div className="p-3 rounded-md bg-[#EF4444]/15 border border-[#EF4444]/50 text-xs text-[#FCA5A5] flex items-center gap-2 font-semibold">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    {isAr
                      ? `تحذير طاقة إنتاجية: المطلوب (${simResult.requiredUnits} وحدة) يتجاوز الطاقة المتاحة (${sim.availableCapacityUnits} وحدة — ${simResult.capacityUtilizationPct}%)!`
                      : `Production Capacity Exceeded: Required (${simResult.requiredUnits} units) exceeds available capacity (${sim.availableCapacityUnits} units — ${simResult.capacityUtilizationPct}%)!`}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { label: isAr ? "الصفقات المطلوبة" : "Required Deals", val: formatNum(simResult.requiredDeals) },
                  { label: isAr ? "عروض الأسعار المطلوبة" : "Required Quotations", val: formatNum(simResult.requiredQuotations) },
                  { label: isAr ? "الفرص المؤهلة المطلوبة" : "Required Qualified Opps", val: formatNum(simResult.requiredQualified) },
                  { label: isAr ? "العملاء المحتملون (Leads)" : "Required Leads", val: formatNum(simResult.requiredLeads) },
                  { label: isAr ? "محاولات التواصل المطلوبة" : "Required Outreach", val: formatNum(simResult.requiredAttempts) },
                  { label: isAr ? "ميزانية الاستحواذ (CAC)" : "Estimated CAC Budget", val: formatEgp(simResult.estimatedCacBudget, locale) },
                  { label: isAr ? "هامش المساهمة التقديري" : "Est. Contribution Margin", val: formatEgp(simResult.estimatedContributionMargin, locale) },
                  { label: isAr ? "الوحدات الإنتاجية المطلوبة" : "Required Production Units", val: `${formatNum(simResult.requiredUnits)} (${simResult.capacityUtilizationPct ?? "N/A"}%)` },
                ].map((item) => (
                  <div key={item.label} className="szx-elevated p-3">
                    <div className="text-[10px] text-[#64748B]">{item.label}</div>
                    <div className="text-base font-bold text-[#38BDF8] mt-1">{item.val}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "historical" && (
        <div className="szx-card overflow-x-auto">
          <div className="p-3.5 border-b border-[#1F2A40] text-xs text-[#F59E0B]">
            {isAr
              ? "قاعدة سلامة البيانات: كل فترة تاريخية محفوظة بشكل مستقل ولا يجوز دمج فترات غير متجانسة."
              : "Data Integrity Rule: Historical reporting periods are strictly isolated and never merged across unrelated periods."}
          </div>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#1F2A40] text-[#64748B]">
                <th className="p-3 text-right">{isAr ? "الفترة" : "Period"}</th>
                <th className="p-3 text-right">{isAr ? "المؤشر" : "Metric"}</th>
                <th className="p-3 text-right">{isAr ? "القيمة" : "Value"}</th>
                <th className="p-3 text-right">{isAr ? "ملاحظات المصدر" : "Source Notes"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2A40]/60">
              {historical.map((h) => (
                <tr key={h.id}>
                  <td className="p-3 font-semibold text-[#38BDF8]">{h.period}</td>
                  <td className="p-3">{h.metric}</td>
                  <td className="p-3 font-bold">{formatNum(h.value)}</td>
                  <td className="p-3 text-[#94A3B8]">{h.notes || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
