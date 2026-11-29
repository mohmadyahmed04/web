"use client";

import React, { useEffect, useState } from "react";
import { BookOpen, CheckCircle2, ShieldAlert, Layers, Plus, History } from "lucide-react";
import { hasPerm, type Locale, type SessionUser } from "../types";

interface StrategyData {
  pillars: Array<{ id: string; code: string; title: string; title_ar: string; description: string }>;
  strategies: Array<{
    id: string;
    category: string;
    title: string;
    content: string;
    version: number;
    status: string;
    source_file: string;
    updated_at: string;
  }>;
  rootCauses: Array<{
    id: string;
    problem: string;
    hypothesis: string;
    evidence: string;
    confidence: string;
    action: string;
    priority: string;
  }>;
  competitors: Array<{
    id: string;
    name: string;
    evidence: string;
    strength: string;
    unknowns: string;
    source_url: string;
  }>;
  risks: Array<{ id: string; title: string; category: string; severity: string; mitigation: string }>;
}

export function StrategyModule({ user, locale }: { user: SessionUser; locale: Locale }) {
  const [data, setData] = useState<StrategyData | null>(null);
  const [tab, setTab] = useState<"sections" | "pillars" | "root-causes" | "competitors" | "risks">("sections");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [showNew, setShowNew] = useState(false);

  const isAr = locale === "ar";
  const canEdit = hasPerm(user, "strategy.edit");
  const canApprove = hasPerm(user, "strategy.approve");

  const load = async () => {
    const res = await fetch("/api/strategy");
    if (res.ok) {
      const json = await res.json();
      setData(json);
      if (!selectedId && json.strategies.length > 0) {
        setSelectedId(json.strategies[0].id);
        setEditContent(json.strategies[0].content);
      }
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function saveStrategy(id: string, status?: string) {
    await fetch("/api/strategy", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, content: editContent, status }),
    });
    load();
  }

  async function createStrategy(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await fetch("/api/strategy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newTitle, content: newContent, category: "Master Strategy" }),
    });
    setNewTitle("");
    setNewContent("");
    setShowNew(false);
    load();
  }

  if (!data) return <div className="szx-card p-6 text-xs text-[#64748B]">Loading strategy workspace...</div>;

  const activeSec = data.strategies.find((s) => s.id === selectedId) || data.strategies[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">{isAr ? "مركز استراتيجية الشركة" : "Company Strategy Center"}</h1>
          <p className="text-xs text-[#64748B]">
            {isAr
              ? "مساحة استراتيجية بإصدارات موثقة مستوردة من SUB_ZERO_X_Master_Plan.docx"
              : "Version-controlled company strategy ingested from SUB_ZERO_X_Master_Plan.docx"}
          </p>
        </div>
        {canEdit && (
          <button onClick={() => setShowNew(!showNew)} className="szx-btn-primary flex items-center gap-1.5 text-xs">
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? "إضافة صفحة استراتيجية" : "New Strategy Section"}</span>
          </button>
        )}
      </div>

      {showNew && (
        <form onSubmit={createStrategy} className="szx-card p-4 space-y-3">
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder={isAr ? "عنوان القسم الاستراتيجي..." : "Strategy section title..."}
            className="szx-input w-full"
            required
          />
          <textarea
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            rows={4}
            placeholder={isAr ? "المحتوى الاستراتيجي والدليل..." : "Strategic content and evidence..."}
            className="szx-input w-full"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowNew(false)} className="szx-btn-ghost text-xs">
              {isAr ? "إلغاء" : "Cancel"}
            </button>
            <button type="submit" className="szx-btn-primary text-xs">
              {isAr ? "حفظ المسودة" : "Create Draft"}
            </button>
          </div>
        </form>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#1F2A40] pb-2">
        {[
          { k: "sections", label: isAr ? `الخطة الرئيسية (${data.strategies.length})` : `Master Plan (${data.strategies.length})` },
          { k: "pillars", label: isAr ? `الركائز الاستراتيجية (${data.pillars.length})` : `Strategic Pillars (${data.pillars.length})` },
          { k: "root-causes", label: isAr ? `تحليل الأسباب الجذرية (${data.rootCauses.length})` : `Root Causes (${data.rootCauses.length})` },
          { k: "competitors", label: isAr ? `المنافسون (${data.competitors.length})` : `Competitors (${data.competitors.length})` },
          { k: "risks", label: isAr ? `سجل المخاطر (${data.risks.length})` : `Risk Register (${data.risks.length})` },
        ].map((t) => (
          <button
            key={t.k}
            onClick={() => setTab(t.k as typeof tab)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition ${
              tab === t.k ? "bg-[#38BDF8] text-[#0B1220]" : "bg-[#172033] text-[#CBD5E1] hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "sections" && activeSec && (
        <div className="grid lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 szx-card p-3 max-h-[600px] overflow-y-auto space-y-1.5">
            {data.strategies.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setSelectedId(s.id);
                  setEditContent(s.content);
                }}
                className={`w-full text-right p-2.5 rounded-md text-xs transition cursor-pointer flex items-center justify-between gap-2 ${
                  activeSec.id === s.id
                    ? "bg-[#38BDF8]/15 border border-[#38BDF8]/50 text-[#F8FAFC]"
                    : "hover:bg-[#172033] text-[#CBD5E1]"
                }`}
              >
                <span className="line-clamp-1 font-medium">{s.title}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded shrink-0 ${
                    s.status === "approved" ? "bg-[#22C55E]/15 text-[#22C55E]" : "bg-[#F59E0B]/15 text-[#F59E0B]"
                  }`}
                >
                  v{s.version}
                </span>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 szx-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F2A40] pb-3">
              <div>
                <div className="flex items-center gap-2 text-[11px] text-[#64748B]">
                  <BookOpen className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>{activeSec.category}</span>
                  <span>•</span>
                  <span>{activeSec.source_file}</span>
                </div>
                <h2 className="text-base font-bold mt-1">{activeSec.title}</h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs px-2 py-0.5 rounded bg-[#172033] text-[#94A3B8] flex items-center gap-1">
                  <History className="w-3 h-3" /> v{activeSec.version}
                </span>
                <span
                  className={`text-xs px-2 py-0.5 rounded font-medium ${
                    activeSec.status === "approved" ? "bg-[#22C55E]/15 text-[#22C55E]" : "bg-[#F59E0B]/15 text-[#F59E0B]"
                  }`}
                >
                  {activeSec.status}
                </span>
              </div>
            </div>

            {canEdit ? (
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                rows={12}
                className="szx-input w-full text-xs leading-relaxed"
              />
            ) : (
              <div className="text-xs leading-relaxed whitespace-pre-wrap text-[#CBD5E1]">{activeSec.content}</div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              {canEdit && (
                <button onClick={() => saveStrategy(activeSec.id)} className="szx-btn-ghost text-xs">
                  {isAr ? "حفظ نسخة جديدة" : "Save New Version"}
                </button>
              )}
              {canApprove && activeSec.status !== "approved" && (
                <button
                  onClick={() => saveStrategy(activeSec.id, "approved")}
                  className="szx-btn-primary text-xs flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isAr ? "اعتماد استراتيجي (CEO)" : "Approve Strategy (CEO)"}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === "pillars" && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.pillars.map((p) => (
            <div key={p.id} className="szx-card p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#38BDF8] flex items-center gap-1.5">
                  <Layers className="w-4 h-4" /> {p.code}
                </span>
              </div>
              <h3 className="text-sm font-bold">{isAr ? p.title_ar : p.title}</h3>
              <p className="text-xs text-[#94A3B8] leading-relaxed">{p.description}</p>
            </div>
          ))}
        </div>
      )}

      {tab === "root-causes" && (
        <div className="szx-card overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#1F2A40] text-[#64748B]">
                <th className="p-3 text-right">{isAr ? "الأولوية" : "Priority"}</th>
                <th className="p-3 text-right">{isAr ? "المشكلة" : "Problem"}</th>
                <th className="p-3 text-right">{isAr ? "الفرضية" : "Hypothesis"}</th>
                <th className="p-3 text-right">{isAr ? "الدليل" : "Evidence"}</th>
                <th className="p-3 text-right">{isAr ? "الإجراء التصحيحي" : "Action"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2A40]/60">
              {data.rootCauses.map((rc) => (
                <tr key={rc.id}>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${rc.priority === "P0" ? "bg-[#EF4444]/15 text-[#EF4444]" : "bg-[#F59E0B]/15 text-[#F59E0B]"}`}>
                      {rc.priority}
                    </span>
                  </td>
                  <td className="p-3 font-semibold">{rc.problem}</td>
                  <td className="p-3 text-[#CBD5E1]">{rc.hypothesis}</td>
                  <td className="p-3 text-[#94A3B8]">{rc.evidence}</td>
                  <td className="p-3 text-[#38BDF8]">{rc.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "competitors" && (
        <div className="grid md:grid-cols-2 gap-4">
          {data.competitors.map((c) => (
            <div key={c.id} className="szx-card p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#38BDF8]">{c.name}</h3>
                {c.source_url && (
                  <span className="text-[10px] text-[#64748B] truncate max-w-[200px]" dir="ltr">
                    {c.source_url.split("|")[0]}
                  </span>
                )}
              </div>
              <p className="text-[#CBD5E1]"><strong>{isAr ? "الدليل:" : "Evidence:"}</strong> {c.evidence}</p>
              <p className="text-[#22C55E]"><strong>{isAr ? "نقطة القوة:" : "Strength:"}</strong> {c.strength}</p>
              <p className="text-[#F59E0B]"><strong>{isAr ? "غير متحقق:" : "Unknowns:"}</strong> {c.unknowns}</p>
            </div>
          ))}
        </div>
      )}

      {tab === "risks" && (
        <div className="grid md:grid-cols-2 gap-4">
          {data.risks.map((r) => (
            <div key={r.id} className="szx-card p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-[#EF4444]" /> {r.title}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#EF4444]/15 text-[#EF4444] uppercase text-[10px]">
                  {r.severity}
                </span>
              </div>
              <p className="text-[#94A3B8]">{r.mitigation}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
