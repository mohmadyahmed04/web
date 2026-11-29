"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  TrendingUp,
  Target,
  Activity,
  FileWarning,
  ArrowUpRight,
} from "lucide-react";
import { formatEgp, formatNum, hasPerm, type Locale, type ModuleKey, type SessionUser } from "../types";

interface ExecutiveData {
  organization: {
    name: string;
    strategic_period: string;
    vision_text: string;
    vision_status: string;
    mission_text: string;
    mission_status: string;
    sales_whatsapp: string;
  };
  overallStrategicProgress: number;
  businessHealth: {
    status: string;
    measuredCount: number;
    totalCount: number;
    greenCount: number;
    yellowCount: number;
    redCount: number;
    pctOnTrack: number | null;
  };
  executiveKpis: Array<{
    key: string;
    label: string;
    labelAr: string;
    actual: number | null;
    target: number | null;
    baseline: number | null;
    unit: string;
    period: string;
    source: string;
    owner: string;
    status: string;
  }>;
  financialSummary: {
    approvedHistoricalBudget: number;
    marketingSpend: number;
    personalDebtTotal: number;
    remainingWithoutDebt: number;
    remainingWithDebt: number;
    confirmedCash: number | null;
  };
  cashCollection: { totalDue: number; totalCollected: number; balance: number };
  departmentPerformance: Array<{
    id: string;
    name: string;
    nameAr: string;
    objectivesCount: number;
    tasksTotal: number;
    tasksDone: number;
  }>;
  risks: Array<{ id: string; title: string; category: string; severity: string; mitigation: string }>;
  blockedObjectives: Array<{ id: string; title: string; status: string; risks: string }>;
  pendingDecisions: Array<{ id: string; title: string; category: string; deadline: string; framework_tag: string }>;
  dataQualityAlerts: Array<{ id: string; title: string; severity: string; entity_type: string; source_file: string }>;
  upcomingTasks: Array<{ id: string; code: string; title: string; priority: string; due_date: string; status: string }>;
  recentActivity: Array<{ id: string; actor_email: string; action: string; entity_type: string; created_at: string }>;
}

export function ExecutiveModule({
  user,
  locale,
  onNavigate,
}: {
  user: SessionUser;
  locale: Locale;
  onNavigate: (m: ModuleKey) => void;
}) {
  const [data, setData] = useState<ExecutiveData | null>(null);
  const [loading, setLoading] = useState(true);
  const [editingDraft, setEditingDraft] = useState(false);
  const [visionDraft, setVisionDraft] = useState("");
  const [missionDraft, setMissionDraft] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/executive");
    if (res.ok) {
      const json = await res.json();
      setData(json);
      setVisionDraft(json.organization.vision_text || "");
      setMissionDraft(json.organization.mission_text || "");
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  async function saveOrApproveVisionMission(approve: boolean) {
    setSaving(true);
    await fetch("/api/executive", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        vision_text: visionDraft,
        mission_text: missionDraft,
        vision_status: approve ? "approved" : "draft",
        mission_status: approve ? "approved" : "draft",
      }),
    });
    setEditingDraft(false);
    setSaving(false);
    load();
  }

  if (loading || !data) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-36 szx-card" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-24 szx-card" />
          ))}
        </div>
      </div>
    );
  }

  const canApprove = hasPerm(user, "strategy.approve");
  const isAr = locale === "ar";

  return (
    <div className="space-y-5">
      {/* 1. Strategic Direction & Vision/Mission Header */}
      <div className="szx-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
                {data.organization.strategic_period}
              </span>
              <span className="text-[11px] px-2 py-0.5 rounded bg-[#172033] border border-[#1F2A40] text-[#94A3B8]">
                WhatsApp: {data.organization.sales_whatsapp}
              </span>
            </div>
            <h1 className="text-xl font-bold mt-1">
              {isAr ? "مركز القيادة التنفيذية — SUB ZERO X" : "CEO Executive Command Center — SUB ZERO X"}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-left px-3 py-1.5 rounded-lg bg-[#172033] border border-[#1F2A40]">
              <div className="text-[10px] text-[#64748B]">
                {isAr ? "التقدم الاستراتيجي العام (OKRs)" : "Overall Strategic Progress"}
              </div>
              <div className="text-lg font-bold text-[#38BDF8]">{data.overallStrategicProgress}%</div>
            </div>

            <div className="text-left px-3 py-1.5 rounded-lg bg-[#172033] border border-[#1F2A40]">
              <div className="text-[10px] text-[#64748B]">
                {isAr ? "صحة الأعمال (محسوبة بدليل)" : "Business Health (Evidence-Based)"}
              </div>
              <div className="text-sm font-semibold">
                {data.businessHealth.status === "insufficient_data" ? (
                  <span className="text-[#F59E0B]">
                    {isAr
                      ? `بيانات غير كافية (${data.businessHealth.measuredCount}/${data.businessHealth.totalCount})`
                      : `Insufficient Data (${data.businessHealth.measuredCount}/${data.businessHealth.totalCount})`}
                  </span>
                ) : (
                  <span className="text-[#22C55E]">{data.businessHealth.pctOnTrack}% On Track</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Vision & Mission Editable Drafts */}
        <div className="grid md:grid-cols-2 gap-4">
          <div className="szx-elevated p-3.5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-[#38BDF8]">
                {isAr ? "الرؤية الاستراتيجية (Vision)" : "Company Vision"}
              </span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded font-medium ${
                  data.organization.vision_status === "approved"
                    ? "bg-[#22C55E]/15 text-[#22C55E]"
                    : "bg-[#F59E0B]/15 text-[#F59E0B]"
                }`}
              >
                {data.organization.vision_status === "approved"
                  ? isAr ? "معتمدة رسمياً" : "Approved"
                  : isAr ? "مسودة مقترحة للاعتماد" : "Proposed Draft"}
              </span>
            </div>
            {editingDraft ? (
              <textarea
                value={visionDraft}
                onChange={(e) => setVisionDraft(e.target.value)}
                rows={3}
                className="szx-input w-full text-xs"
              />
            ) : (
              <p className="text-xs leading-relaxed text-[#CBD5E1]">{data.organization.vision_text}</p>
            )}
          </div>

          <div className="szx-elevated p-3.5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-[#38BDF8]">
                {isAr ? "الرسالة (Mission)" : "Company Mission"}
              </span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded font-medium ${
                  data.organization.mission_status === "approved"
                    ? "bg-[#22C55E]/15 text-[#22C55E]"
                    : "bg-[#F59E0B]/15 text-[#F59E0B]"
                }`}
              >
                {data.organization.mission_status === "approved"
                  ? isAr ? "معتمدة رسمياً" : "Approved"
                  : isAr ? "مسودة مقترحة للاعتماد" : "Proposed Draft"}
              </span>
            </div>
            {editingDraft ? (
              <textarea
                value={missionDraft}
                onChange={(e) => setMissionDraft(e.target.value)}
                rows={3}
                className="szx-input w-full text-xs"
              />
            ) : (
              <p className="text-xs leading-relaxed text-[#CBD5E1]">{data.organization.mission_text}</p>
            )}
          </div>
        </div>

        {canApprove && (
          <div className="mt-3 flex items-center gap-2 justify-end">
            {editingDraft ? (
              <>
                <button
                  onClick={() => setEditingDraft(false)}
                  className="szx-btn-ghost text-xs"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button
                  disabled={saving}
                  onClick={() => saveOrApproveVisionMission(false)}
                  className="szx-btn-ghost text-xs"
                >
                  {isAr ? "حفظ كمسودة" : "Save Draft"}
                </button>
                <button
                  disabled={saving}
                  onClick={() => saveOrApproveVisionMission(true)}
                  className="szx-btn-primary text-xs"
                >
                  {isAr ? "اعتماد الرؤية والرسالة رسمياً" : "Approve Vision & Mission"}
                </button>
              </>
            ) : (
              <button
                onClick={() => setEditingDraft(true)}
                className="szx-btn-ghost text-xs"
              >
                {isAr ? "تعديل / اعتماد الرؤية والرسالة" : "Edit / Approve Vision & Mission"}
              </button>
            )}
          </div>
        )}
      </div>

      {/* 2. 12 Executive KPI Cards (Real Data — N/A when unavailable) */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#38BDF8]" />
            <span>{isAr ? "مؤشرات الأداء التنفيذية (12 مؤشراً أساسياً)" : "Executive KPI Scorecard (12 Core Metrics)"}</span>
          </h2>
          <button onClick={() => onNavigate("kpis")} className="text-xs text-[#38BDF8] hover:underline flex items-center gap-1 cursor-pointer">
            <span>{isAr ? "فتح سجل الـ 88 مؤشر أداء" : "Open 88-KPI Center"}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
          {data.executiveKpis.map((kpi) => {
            const valStr =
              kpi.actual === null
                ? "N/A"
                : kpi.unit === "EGP"
                ? formatEgp(kpi.actual, locale)
                : kpi.unit === "%"
                ? `${kpi.actual}%`
                : formatNum(kpi.actual);
            const targetStr =
              kpi.target === null
                ? "N/A"
                : kpi.unit === "EGP"
                ? formatEgp(kpi.target, locale)
                : kpi.unit === "%"
                ? `${kpi.target}%`
                : formatNum(kpi.target);

            const statusColor =
              kpi.status === "green"
                ? "text-[#22C55E]"
                : kpi.status === "yellow" || kpi.status === "historical"
                ? "text-[#F59E0B]"
                : kpi.status === "red"
                ? "text-[#EF4444]"
                : "text-[#64748B]";

            return (
              <div
                key={kpi.key}
                onClick={() => onNavigate(kpi.key.includes("pipeline") || kpi.key.includes("qualified") ? "crm" : kpi.key.includes("budget") || kpi.key.includes("marketing") ? "finance" : "kpis")}
                className="szx-card p-3.5 hover:border-[#38BDF8]/50 transition cursor-pointer flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-medium text-[#94A3B8]">
                    {isAr ? kpi.labelAr : kpi.label}
                  </span>
                  <span className={`text-[10px] font-semibold uppercase ${statusColor}`}>
                    {kpi.status === "insufficient_data" ? "N/A" : kpi.status}
                  </span>
                </div>
                <div className="text-lg font-bold my-1.5 tracking-tight">
                  {valStr}
                </div>
                <div className="flex items-center justify-between text-[10px] text-[#64748B] pt-1.5 border-t border-[#1F2A40]/70">
                  <span>{isAr ? `الهدف: ${targetStr}` : `Target: ${targetStr}`}</span>
                  <span>{kpi.source}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Operational Governance Grid: Decisions, Cash Collection, Data Quality Alerts */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Pending Management Decisions */}
        <div className="szx-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#F59E0B]" />
              <span>{isAr ? "قرارات بانتظار الاعتماد" : "Pending Approvals & Decisions"}</span>
            </h3>
            <button onClick={() => onNavigate("decisions")} className="text-xs text-[#38BDF8] hover:underline cursor-pointer">
              {isAr ? "الكل" : "View All"}
            </button>
          </div>
          <div className="space-y-2">
            {data.pendingDecisions.slice(0, 5).map((d) => (
              <div key={d.id} className="szx-elevated p-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium line-clamp-1">{d.title}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#F59E0B]/15 text-[#F59E0B] uppercase shrink-0">
                    {d.framework_tag}
                  </span>
                </div>
                <div className="text-[10px] text-[#64748B] mt-1 flex justify-between">
                  <span>{d.category}</span>
                  <span>{d.deadline}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cash Collection & Financial Audit Snapshot */}
        <div className="szx-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#38BDF8]" />
              <span>{isAr ? "التحصيل النقدي والموقف المالي" : "Cash Collection & Budget Audit"}</span>
            </h3>
            <button onClick={() => onNavigate("finance")} className="text-xs text-[#38BDF8] hover:underline cursor-pointer">
              {isAr ? "المالية" : "Finance"}
            </button>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="szx-elevated p-2.5 flex justify-between">
              <span className="text-[#94A3B8]">{isAr ? "إجمالي الفواتير المستحقة" : "Total Due Receivables"}</span>
              <span className="font-semibold">{formatEgp(data.cashCollection.totalDue, locale)}</span>
            </div>
            <div className="szx-elevated p-2.5 flex justify-between">
              <span className="text-[#94A3B8]">{isAr ? "المحصّل الفعلي" : "Collected Revenue"}</span>
              <span className="font-semibold text-[#22C55E]">{formatEgp(data.cashCollection.totalCollected, locale)}</span>
            </div>
            <div className="szx-elevated p-2.5 flex justify-between">
              <span className="text-[#94A3B8]">{isAr ? "رصيد غير محصّل (يتطلب تأكيد)" : "Outstanding Balance"}</span>
              <span className="font-semibold text-[#F59E0B]">{formatEgp(data.cashCollection.balance, locale)}</span>
            </div>
            <div className="szx-elevated p-2.5 flex justify-between">
              <span className="text-[#94A3B8]">{isAr ? "مديونية شخصية (مفصولة عن التسويق)" : "Personal Debt (Isolated)"}</span>
              <span className="font-semibold text-[#EF4444]">{formatEgp(data.financialSummary.personalDebtTotal, locale)}</span>
            </div>
            <div className="szx-elevated p-2.5 flex justify-between">
              <span className="text-[#94A3B8]">{isAr ? "النقدية المتاحة المؤكدة" : "Confirmed Available Cash"}</span>
              <span className="font-semibold text-[#F59E0B]">
                {data.financialSummary.confirmedCash !== null
                  ? formatEgp(data.financialSummary.confirmedCash, locale)
                  : isAr ? "غير مؤكدة (N/A)" : "Unconfirmed (N/A)"}
              </span>
            </div>
          </div>
        </div>

        {/* Critical Data Quality & Risk Alerts */}
        <div className="szx-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <FileWarning className="w-4 h-4 text-[#EF4444]" />
              <span>{isAr ? "تنبيهات جودة البيانات والمخاطر" : "Data Quality & Risk Alerts"}</span>
            </h3>
            <button onClick={() => onNavigate("data-quality")} className="text-xs text-[#38BDF8] hover:underline cursor-pointer">
              {isAr ? "مركز الجودة" : "DQ Center"}
            </button>
          </div>
          <div className="space-y-2">
            {data.dataQualityAlerts.slice(0, 5).map((dq) => (
              <div key={dq.id} className="szx-elevated p-2.5 text-xs flex items-start gap-2">
                <ShieldAlert
                  className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                    dq.severity === "critical" ? "text-[#EF4444]" : "text-[#F59E0B]"
                  }`}
                />
                <div>
                  <div className="font-medium leading-snug">{dq.title}</div>
                  <div className="text-[10px] text-[#64748B] mt-0.5">
                    {dq.entity_type} • {dq.source_file}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Department Performance & Top Risks */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="szx-card p-4">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Target className="w-4 h-4 text-[#38BDF8]" />
            <span>{isAr ? "أداء الأقسام والتنفيذ" : "Department Performance"}</span>
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[#64748B] border-b border-[#1F2A40]">
                  <th className="py-2 text-right font-medium">{isAr ? "القسم" : "Department"}</th>
                  <th className="py-2 text-center font-medium">{isAr ? "الأهداف" : "Objectives"}</th>
                  <th className="py-2 text-center font-medium">{isAr ? "المهام المنجزة" : "Tasks Done"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2A40]/60">
                {data.departmentPerformance.map((d) => (
                  <tr key={d.id}>
                    <td className="py-2 font-medium">{isAr ? d.nameAr : d.name}</td>
                    <td className="py-2 text-center">{d.objectivesCount}</td>
                    <td className="py-2 text-center">
                      {d.tasksDone} / {d.tasksTotal}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="szx-card p-4">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#EF4444]" />
            <span>{isAr ? "أهم المخاطر التجارية والأنشطة الأخيرة" : "Top Business Risks & Recent Activity"}</span>
          </h3>
          <div className="space-y-2 mb-3">
            {data.risks.map((r) => (
              <div key={r.id} className="szx-elevated p-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{r.title}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#EF4444]/15 text-[#EF4444] uppercase">
                    {r.severity}
                  </span>
                </div>
                <p className="text-[11px] text-[#94A3B8] mt-1">{r.mitigation}</p>
              </div>
            ))}
          </div>
          <div className="pt-2 border-t border-[#1F2A40]">
            <div className="text-[11px] text-[#64748B] mb-1.5">{isAr ? "آخر إجراءات سجل التدقيق" : "Recent Audit Activity"}</div>
            <div className="space-y-1">
              {data.recentActivity.slice(0, 4).map((a) => (
                <div key={a.id} className="text-[11px] flex items-center justify-between text-[#94A3B8]">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3 h-3 text-[#22C55E]" />
                    <span>{a.action}</span>
                  </span>
                  <span dir="ltr" className="text-[10px] text-[#64748B]">
                    {a.actor_email}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
