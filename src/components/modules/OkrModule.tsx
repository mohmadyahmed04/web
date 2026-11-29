"use client";

import React, { useEffect, useState } from "react";
import { Target, Plus, GitBranch, CheckCircle2, AlertCircle } from "lucide-react";
import { hasPerm, type Locale, type SessionUser } from "../types";

interface KeyResult {
  id: string;
  objective_id: string;
  title: string;
  metric_unit: string;
  baseline_value: number;
  target_value: number;
  current_value: number;
  weight: number;
  is_assumption: number;
  evidence: string | null;
}

interface ObjectiveItem {
  id: string;
  pillar_id: string;
  level: string;
  title: string;
  description: string;
  deadline: string;
  status: string;
  is_assumption: number;
  outcomeProgress: number;
  taskCompletionPct: number;
  tasksTotal: number;
  tasksDone: number;
  keyResults: KeyResult[];
  linkedProjects: Array<{ id: string; name: string; phase: string }>;
}

export function OkrModule({ user, locale }: { user: SessionUser; locale: Locale }) {
  const [pillars, setPillars] = useState<Array<{ id: string; code: string; title: string; title_ar: string }>>([]);
  const [objectives, setObjectives] = useState<ObjectiveItem[]>([]);
  const [view, setView] = useState<"list" | "map">("list");
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [pillarId, setPillarId] = useState("pil-1");
  const [level, setLevel] = useState("quarterly");
  const [deadline, setDeadline] = useState("2027-02-28");
  const [krEdits, setKrEdits] = useState<Record<string, string>>({});

  const isAr = locale === "ar";
  const canManage = hasPerm(user, "okr.manage");

  const load = async () => {
    const res = await fetch("/api/objectives");
    if (res.ok) {
      const json = await res.json();
      setPillars(json.pillars || []);
      setObjectives(json.objectives || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  async function createObjective(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await fetch("/api/objectives", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, pillar_id: pillarId, level, deadline }),
    });
    setTitle("");
    setShowForm(false);
    load();
  }

  async function updateKr(krId: string) {
    const val = Number(krEdits[krId]);
    if (!Number.isFinite(val)) return;
    await fetch("/api/objectives", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "key_result", id: krId, current_value: val }),
    });
    load();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">{isAr ? "الأهداف والنتائج الرئيسية وخريطة الاستراتيجية" : "Objectives, OKRs & Strategy Map"}</h1>
          <p className="text-xs text-[#64748B]">
            {isAr
              ? "يُحسب تقدم الأهداف من النتائج الرئيسية القابلة للقياس (Key Results) بشكل مستقل عن نسبة إتمام المهام."
              : "Objective outcome progress is calculated strictly from weighted Key Results, separate from task completion."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setView("list")}
            className={`px-3 py-1.5 rounded-md text-xs cursor-pointer ${view === "list" ? "bg-[#38BDF8] text-[#0B1220] font-semibold" : "szx-btn-ghost"}`}
          >
            {isAr ? "قائمة OKRs" : "OKR List"}
          </button>
          <button
            onClick={() => setView("map")}
            className={`px-3 py-1.5 rounded-md text-xs cursor-pointer flex items-center gap-1 ${view === "map" ? "bg-[#38BDF8] text-[#0B1220] font-semibold" : "szx-btn-ghost"}`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>{isAr ? "خريطة الاستراتيجية" : "Strategy Map"}</span>
          </button>
          {canManage && (
            <button onClick={() => setShowForm(!showForm)} className="szx-btn-primary text-xs flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? "هدف جديد" : "New Objective"}</span>
            </button>
          )}
        </div>
      </div>

      {showForm && (
        <form onSubmit={createObjective} className="szx-card p-4 grid md:grid-cols-4 gap-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isAr ? "عنوان الهدف الاستراتيجي..." : "Objective title..."}
            className="szx-input md:col-span-2"
            required
          />
          <select value={pillarId} onChange={(e) => setPillarId(e.target.value)} className="szx-input">
            {pillars.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code}: {isAr ? p.title_ar : p.title}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <select value={level} onChange={(e) => setLevel(e.target.value)} className="szx-input flex-1">
              <option value="annual">Annual</option>
              <option value="quarterly">Quarterly</option>
              <option value="monthly">Monthly</option>
              <option value="department">Department</option>
              <option value="individual">Individual</option>
            </select>
            <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="szx-input" />
          </div>
          <div className="md:col-span-4 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="szx-btn-ghost text-xs">
              {isAr ? "إلغاء" : "Cancel"}
            </button>
            <button type="submit" className="szx-btn-primary text-xs">
              {isAr ? "حفظ الهدف" : "Create Objective"}
            </button>
          </div>
        </form>
      )}

      {view === "map" ? (
        <div className="space-y-4">
          {pillars.map((pil) => {
            const pilObjs = objectives.filter((o) => o.pillar_id === pil.id);
            return (
              <div key={pil.id} className="szx-card p-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="px-2 py-0.5 rounded bg-[#38BDF8]/15 text-[#38BDF8] text-xs font-bold">{pil.code}</span>
                  <h2 className="text-sm font-bold">{isAr ? pil.title_ar : pil.title}</h2>
                </div>
                {pilObjs.length === 0 ? (
                  <p className="text-xs text-[#64748B]">{isAr ? "لا توجد أهداف مرتبطة بعد" : "No linked objectives yet"}</p>
                ) : (
                  <div className="grid md:grid-cols-2 gap-3">
                    {pilObjs.map((obj) => (
                      <div key={obj.id} className="szx-elevated p-3 space-y-2 border-r-2 border-[#38BDF8]">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold">{obj.title}</span>
                          <span className="text-[#38BDF8] font-bold">{obj.outcomeProgress}% KR</span>
                        </div>
                        <div className="text-[11px] text-[#94A3B8]">
                          {isAr ? "المشاريع المرتبطة:" : "Linked Projects:"} {obj.linkedProjects.length} •{" "}
                          {isAr ? "إتمام المهام:" : "Task Completion:"} {obj.tasksDone}/{obj.tasksTotal} ({obj.taskCompletionPct}%)
                        </div>
                        <div className="space-y-1">
                          {obj.keyResults.map((kr) => (
                            <div key={kr.id} className="text-[11px] flex justify-between bg-[#0B1220]/50 px-2 py-1 rounded">
                              <span className="truncate">{kr.title}</span>
                              <span className="text-[#22C55E] shrink-0">
                                {kr.current_value ?? 0} / {kr.target_value} {kr.metric_unit}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {objectives.map((obj) => (
            <div key={obj.id} className="szx-card p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-[#172033] text-[#38BDF8] uppercase">{obj.level}</span>
                    {obj.is_assumption === 1 && (
                      <span className="px-2 py-0.5 rounded bg-[#F59E0B]/15 text-[#F59E0B]">
                        {isAr ? "افتراض تخطيطي" : "Planning Assumption"}
                      </span>
                    )}
                    <span className="text-[#64748B]">{obj.deadline}</span>
                  </div>
                  <h2 className="text-base font-bold mt-1 flex items-center gap-2">
                    <Target className="w-4 h-4 text-[#38BDF8]" />
                    <span>{obj.title}</span>
                  </h2>
                  <p className="text-xs text-[#94A3B8] mt-0.5">{obj.description}</p>
                </div>

                <div className="flex items-center gap-3 text-xs">
                  <div className="szx-elevated px-3 py-1.5 text-center">
                    <div className="text-[10px] text-[#64748B]">{isAr ? "تقدم النتائج (OKR)" : "Outcome Progress"}</div>
                    <div className="text-base font-bold text-[#38BDF8]">{obj.outcomeProgress}%</div>
                  </div>
                  <div className="szx-elevated px-3 py-1.5 text-center">
                    <div className="text-[10px] text-[#64748B]">{isAr ? "إنجاز المهام" : "Task Completion"}</div>
                    <div className="text-base font-bold text-[#CBD5E1]">{obj.taskCompletionPct}%</div>
                  </div>
                </div>
              </div>

              {/* Key Results Table */}
              <div className="space-y-2 pt-2 border-t border-[#1F2A40]">
                {obj.keyResults.map((kr) => {
                  const pct = kr.target_value > 0 ? Math.min(100, Math.round(((kr.current_value || 0) / kr.target_value) * 100)) : 0;
                  return (
                    <div key={kr.id} className="szx-elevated p-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex-1 min-w-[220px]">
                        <div className="flex items-center gap-1.5 font-medium">
                          {pct >= 100 ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#22C55E]" />
                          ) : (
                            <AlertCircle className="w-3.5 h-3.5 text-[#38BDF8]" />
                          )}
                          <span>{kr.title}</span>
                        </div>
                        <div className="w-full h-1.5 bg-[#0B1220] rounded-full mt-1.5 overflow-hidden">
                          <div className="h-full bg-[#38BDF8]" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[#94A3B8]">
                          {kr.current_value ?? 0} / {kr.target_value} {kr.metric_unit} ({pct}%)
                        </span>
                        {canManage && (
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              step="any"
                              placeholder={String(kr.current_value ?? 0)}
                              value={krEdits[kr.id] ?? ""}
                              onChange={(e) => setKrEdits({ ...krEdits, [kr.id]: e.target.value })}
                              className="szx-input w-20 py-1 text-xs"
                            />
                            <button onClick={() => updateKr(kr.id)} className="szx-btn-ghost py-1 px-2 text-[11px]">
                              {isAr ? "تحديث" : "Update"}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
