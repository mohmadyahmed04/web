"use client";

import React, { useEffect, useState } from "react";
import {
  CheckSquare,
  Clock,
  Focus,
  FolderKanban,
  Plus,
  Calendar as CalendarIcon,
  Send,
  AlertTriangle,
} from "lucide-react";
import type { Locale, ModuleKey, SessionUser } from "../types";

interface ProjectItem {
  id: string;
  name: string;
  phase: string;
  phase_ar: string;
  week_number: number;
  deliverables: string;
  start_date: string;
  end_date: string;
  planned_hours: number;
  actual_hours: number;
  planned_budget_egp: number;
  kpi_target: string;
  status: string;
}

interface TaskItem {
  id: string;
  code: string;
  project_id: string;
  objective_id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  assignee_id: string;
  due_date: string;
  estimated_hours: number;
  actual_hours: number;
  expected_deliverable: string;
  acceptance_criteria: string;
  completion_evidence: string | null;
  blocker_reason: string | null;
}

const STATUSES = ["backlog", "todo", "in_progress", "blocked", "in_review", "done"] as const;

export function OperationsModule({
  user,
  locale,
  activeSection,
}: {
  user: SessionUser;
  locale: Locale;
  activeSection: ModuleKey;
}) {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [employees, setEmployees] = useState<Array<{ id: string; full_name: string; full_name_ar: string }>>([]);
  const [meetings, setMeetings] = useState<Array<{ id: string; title: string; meeting_date: string; attendees: string; agenda: string }>>([]);
  const [focusMode, setFocusMode] = useState(false);
  const [taskView, setTaskView] = useState<"kanban" | "table" | "timeline">("kanban");
  const [showNewTask, setShowNewTask] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newProjectId, setNewProjectId] = useState("proj-w1");
  const [newPriority, setNewPriority] = useState("high");
  const [newEstHours, setNewEstHours] = useState("3");
  const [evidenceInput, setEvidenceInput] = useState<Record<string, string>>({});
  const [logHoursTask, setLogHoursTask] = useState<string>("");
  const [logHoursVal, setLogHoursVal] = useState("1.5");
  const [dailyNotes, setDailyNotes] = useState("");
  const [dailyBlockers, setDailyBlockers] = useState("");
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const isAr = locale === "ar";

  const load = async () => {
    const [pRes, aRes] = await Promise.all([fetch("/api/projects"), fetch("/api/admin")]);
    if (pRes.ok) {
      const pj = await pRes.json();
      setProjects(pj.projects || []);
      setTasks(pj.tasks || []);
      setEmployees(pj.employees || []);
    }
    if (aRes.ok) {
      const aj = await aRes.json();
      setMeetings(aj.meetings || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  async function createTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newTitle,
        project_id: newProjectId,
        priority: newPriority,
        estimated_hours: Number(newEstHours) || 2,
      }),
    });
    setNewTitle("");
    setShowNewTask(false);
    load();
  }

  async function updateTaskStatus(taskId: string, status: string) {
    setFeedbackMsg(null);
    const res = await fetch("/api/projects", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: taskId,
        status,
        completion_evidence: evidenceInput[taskId] || undefined,
      }),
    });
    if (!res.ok) {
      const err = await res.json();
      setFeedbackMsg(err.error || "Cannot update task");
      return;
    }
    load();
  }

  async function submitTimeLog(e: React.FormEvent) {
    e.preventDefault();
    if (!logHoursTask) return;
    await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "time_entry", task_id: logHoursTask, hours: Number(logHoursVal) }),
    });
    setFeedbackMsg(isAr ? "تم تسجيل ساعات العمل بنجاح" : "Working time logged");
    load();
  }

  async function submitQuickDailyReport(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        report_type: "daily",
        qualitative_notes: dailyNotes,
        blockers: dailyBlockers,
      }),
    });
    setDailyNotes("");
    setDailyBlockers("");
    setFeedbackMsg(isAr ? "تم إرسال التقرير اليومي وتجميع الأرقام تلقائياً" : "Daily report compiled and submitted");
  }

  const myTasks = tasks.filter((t) => t.assignee_id === user.id || user.roles.includes("ceo"));
  const activeMyTasks = myTasks.filter((t) => t.status !== "done" && t.status !== "cancelled");

  // 1. MY WORKSPACE
  if (activeSection === "my-workspace") {
    const displayedTasks = focusMode ? activeMyTasks.slice(0, 3) : activeMyTasks;
    return (
      <div className="space-y-4">
        <div className="szx-card p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold">
              {isAr ? `صباح الخير، ${user.fullNameAr}` : `Good morning, ${user.fullName}`}
            </h1>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              {isAr ? user.jobTitleAr : user.jobTitle} • {activeMyTasks.length}{" "}
              {isAr ? "مهام نشطة قيد التنفيذ" : "active tasks assigned"}
            </p>
          </div>
          <button
            onClick={() => setFocusMode(!focusMode)}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              focusMode ? "bg-[#22C55E] text-[#0B1220]" : "bg-[#38BDF8] text-[#0B1220]"
            }`}
          >
            <Focus className="w-4 h-4" />
            <span>{focusMode ? (isAr ? "إيقاف وضع التركيز" : "Exit Focus Mode") : (isAr ? "وضع التركيز (أهم 3 مهام)" : "Focus Mode (Top 3)")}</span>
          </button>
        </div>

        {feedbackMsg && (
          <div className="p-3 rounded-md bg-[#38BDF8]/15 border border-[#38BDF8]/40 text-xs text-[#38BDF8]">
            {feedbackMsg}
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-4">
          {/* Active Tasks */}
          <div className="lg:col-span-7 szx-card p-4 space-y-3">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-[#38BDF8]" />
              <span>{focusMode ? (isAr ? "أهم 3 أولويات اليوم" : "Today's Top 3 Priorities") : (isAr ? "مهامي النشطة" : "My Active Tasks")}</span>
            </h2>
            <div className="space-y-2.5">
              {displayedTasks.slice(0, 10).map((t) => (
                <div key={t.id} className="szx-elevated p-3 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono text-[#38BDF8]">{t.code}</span>
                      <div className="font-semibold mt-0.5">{t.title}</div>
                      <div className="text-[11px] text-[#64748B] mt-0.5">
                        {isAr ? "الاستحقاق:" : "Due:"} {t.due_date} • {t.actual_hours}/{t.estimated_hours}h
                      </div>
                    </div>
                    <select
                      value={t.status}
                      onChange={(e) => updateTaskStatus(t.id, e.target.value)}
                      className="szx-input py-1 text-[11px]"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      placeholder={isAr ? "أضف دليل الإنجاز قبل تحويلها إلى Done..." : "Add completion evidence before marking Done..."}
                      value={evidenceInput[t.id] || ""}
                      onChange={(e) => setEvidenceInput({ ...evidenceInput, [t.id]: e.target.value })}
                      className="szx-input flex-1 py-1 text-[11px]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Time Logging + Quick Daily Report + Meetings */}
          <div className="lg:col-span-5 space-y-4">
            <form onSubmit={submitTimeLog} className="szx-card p-4 space-y-3">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#38BDF8]" />
                <span>{isAr ? "تسجيل ساعات العمل" : "Log Working Hours"}</span>
              </h3>
              <select
                value={logHoursTask}
                onChange={(e) => setLogHoursTask(e.target.value)}
                className="szx-input w-full text-xs"
                required
              >
                <option value="">{isAr ? "اختر المهمة..." : "Select task..."}</option>
                {activeMyTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.code}: {t.title}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={logHoursVal}
                  onChange={(e) => setLogHoursVal(e.target.value)}
                  className="szx-input w-24 text-xs"
                />
                <button type="submit" className="szx-btn-primary text-xs flex-1">
                  {isAr ? "تسجيل الساعات" : "Log Hours"}
                </button>
              </div>
            </form>

            <form onSubmit={submitQuickDailyReport} className="szx-card p-4 space-y-3">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Send className="w-4 h-4 text-[#22C55E]" />
                <span>{isAr ? "إرسال التقرير اليومي السريع" : "Submit Daily Report"}</span>
              </h3>
              <textarea
                rows={3}
                value={dailyNotes}
                onChange={(e) => setDailyNotes(e.target.value)}
                placeholder={isAr ? "ما تم إنجازه اليوم ونتائج المتابعات..." : "Work completed today & key findings..."}
                className="szx-input w-full text-xs"
                required
              />
              <input
                value={dailyBlockers}
                onChange={(e) => setDailyBlockers(e.target.value)}
                placeholder={isAr ? "المعوقات (Blockers) إن وجدت..." : "Blockers (if any)..."}
                className="szx-input w-full text-xs"
              />
              <button type="submit" className="szx-btn-primary w-full text-xs">
                {isAr ? "تجميع وإرسال التقرير اليومي" : "Compile & Submit Daily Report"}
              </button>
            </form>

            <div className="szx-card p-4 space-y-2">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-[#F59E0B]" />
                <span>{isAr ? "الاجتماعات القادمة" : "Upcoming Meetings"}</span>
              </h3>
              {meetings.map((m) => (
                <div key={m.id} className="szx-elevated p-2.5 text-xs">
                  <div className="font-semibold">{m.title}</div>
                  <div className="text-[10px] text-[#64748B] mt-0.5">{m.meeting_date} • {m.attendees}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. PROJECTS — 13-Week 3-Phase Roadmap
  if (activeSection === "projects") {
    const phases = [
      { key: "Days 1–30: Diagnosis & Validation", ar: "المرحلة 1 (الأيام 1–30): التشخيص والتحقق" },
      { key: "Days 31–60: Optimization & Repeatability", ar: "المرحلة 2 (الأيام 31–60): التحسين والتكرار" },
      { key: "Days 61–90: Scaling & Growth", ar: "المرحلة 3 (الأيام 61–90): التوسع والنمو" },
    ];
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold">{isAr ? "خارطة التنفيذ (13 أسبوعاً / 90 يوماً)" : "90-Day Execution Roadmap (13 Weeks)"}</h1>
          <p className="text-xs text-[#64748B]">
            {isAr ? "مستوردة من SUB_ZERO_X_90_Day_Execution.xlsx ومقسمة إلى 3 مراحل استراتيجية" : "Ingested from SUB_ZERO_X_90_Day_Execution.xlsx across 3 strategic phases"}
          </p>
        </div>

        {phases.map((ph) => {
          const phaseProjects = projects.filter((p) => p.phase === ph.key);
          return (
            <div key={ph.key} className="space-y-2.5">
              <h2 className="text-sm font-bold text-[#38BDF8] flex items-center gap-2">
                <FolderKanban className="w-4 h-4" />
                <span>{isAr ? ph.ar : ph.key}</span>
              </h2>
              <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
                {phaseProjects.map((p) => {
                  const pTasks = tasks.filter((t) => t.project_id === p.id);
                  const done = pTasks.filter((t) => t.status === "done").length;
                  return (
                    <div key={p.id} className="szx-card p-4 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm">{p.name}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-[#172033] text-[#94A3B8]">
                          {p.start_date} → {p.end_date}
                        </span>
                      </div>
                      <p className="text-[#94A3B8] line-clamp-2">{p.deliverables}</p>
                      <div className="flex items-center justify-between pt-2 border-t border-[#1F2A40] text-[11px]">
                        <span>{isAr ? "الساعات:" : "Hours:"} {p.actual_hours}/{p.planned_hours}h</span>
                        <span>{isAr ? "المهام:" : "Tasks:"} {done}/{pTasks.length}</span>
                        <span className="text-[#38BDF8]">{p.kpi_target}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // 3. MEETINGS / CALENDAR
  if (activeSection === "meetings" || activeSection === "calendar") {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold">
          {activeSection === "meetings" ? (isAr ? "الاجتماعات وبنود العمل" : "Meetings & Action Items") : (isAr ? "التقويم التشغيلي" : "Operational Calendar")}
        </h1>
        <div className="grid md:grid-cols-2 gap-4">
          {meetings.map((m) => (
            <div key={m.id} className="szx-card p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-sm">{m.title}</h2>
                <span className="text-[#38BDF8]">{m.meeting_date}</span>
              </div>
              <div className="text-[#94A3B8]">{m.attendees}</div>
              <div className="szx-elevated p-2.5 whitespace-pre-wrap">{m.agenda}</div>
            </div>
          ))}
        </div>
        <div className="szx-card p-4">
          <h2 className="text-sm font-bold mb-3">{isAr ? "المواعيد النهائية للمهام القادمة" : "Upcoming Task Deadlines"}</h2>
          <div className="space-y-1.5 text-xs">
            {tasks.slice(0, 15).map((t) => (
              <div key={t.id} className="flex items-center justify-between py-1.5 border-b border-[#1F2A40]/60">
                <span><strong className="text-[#38BDF8]">{t.code}</strong> — {t.title}</span>
                <span className="text-[#94A3B8]">{t.due_date} • {t.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 4. TASKS (Kanban / Table / Timeline)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">{isAr ? "إدارة المهام والتنفيذ" : "Task Management"}</h1>
          <p className="text-xs text-[#64748B]">
            {tasks.length} {isAr ? "مهمة مرتبطة بخطة الـ 90 يوماً — إغلاق المهمة يتطلب دليل إنجاز موثق" : "tasks linked to the 90-day roadmap — completion requires verified evidence"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(["kanban", "table", "timeline"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setTaskView(v)}
              className={`px-3 py-1.5 rounded-md text-xs uppercase cursor-pointer ${taskView === v ? "bg-[#38BDF8] text-[#0B1220] font-semibold" : "szx-btn-ghost"}`}
            >
              {v}
            </button>
          ))}
          <button onClick={() => setShowNewTask(!showNewTask)} className="szx-btn-primary text-xs flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? "مهمة جديدة" : "New Task"}</span>
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-3 rounded-md bg-[#EF4444]/15 border border-[#EF4444]/40 text-xs text-[#FCA5A5] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {showNewTask && (
        <form onSubmit={createTask} className="szx-card p-4 grid md:grid-cols-4 gap-3">
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder={isAr ? "عنوان المهمة..." : "Task title..."}
            className="szx-input md:col-span-2"
            required
          />
          <select value={newProjectId} onChange={(e) => setNewProjectId(e.target.value)} className="szx-input">
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <div className="flex gap-2">
            <select value={newPriority} onChange={(e) => setNewPriority(e.target.value)} className="szx-input flex-1">
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <input type="number" value={newEstHours} onChange={(e) => setNewEstHours(e.target.value)} className="szx-input w-20" placeholder="Hrs" />
          </div>
          <div className="md:col-span-4 flex justify-end gap-2">
            <button type="button" onClick={() => setShowNewTask(false)} className="szx-btn-ghost text-xs">{isAr ? "إلغاء" : "Cancel"}</button>
            <button type="submit" className="szx-btn-primary text-xs">{isAr ? "إنشاء المهمة" : "Create Task"}</button>
          </div>
        </form>
      )}

      {taskView === "kanban" ? (
        <div className="grid md:grid-cols-3 xl:grid-cols-6 gap-3">
          {STATUSES.map((st) => {
            const colTasks = tasks.filter((t) => t.status === st);
            return (
              <div key={st} className="szx-card p-3 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold uppercase pb-2 border-b border-[#1F2A40]">
                  <span>{st.replace("_", " ")}</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#172033] text-[#38BDF8]">{colTasks.length}</span>
                </div>
                <div className="space-y-2 max-h-[540px] overflow-y-auto">
                  {colTasks.map((t) => (
                    <div key={t.id} className="szx-elevated p-2.5 text-xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono text-[#38BDF8]">{t.code}</span>
                        <span className={`text-[10px] px-1.5 rounded ${t.priority === "high" || t.priority === "critical" ? "bg-[#EF4444]/15 text-[#EF4444]" : "bg-[#64748B]/20 text-[#94A3B8]"}`}>
                          {t.priority}
                        </span>
                      </div>
                      <div className="font-medium leading-snug">{t.title}</div>
                      <div className="text-[10px] text-[#64748B]">{t.due_date} • {t.estimated_hours}h</div>
                      <input
                        placeholder={isAr ? "دليل الإنجاز..." : "Evidence..."}
                        value={evidenceInput[t.id] || ""}
                        onChange={(e) => setEvidenceInput({ ...evidenceInput, [t.id]: e.target.value })}
                        className="szx-input w-full py-1 text-[10px]"
                      />
                      <select
                        value={t.status}
                        onChange={(e) => updateTaskStatus(t.id, e.target.value)}
                        className="szx-input w-full py-1 text-[10px]"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="szx-card overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#1F2A40] text-[#64748B]">
                <th className="p-3 text-right">ID</th>
                <th className="p-3 text-right">{isAr ? "المهمة" : "Task"}</th>
                <th className="p-3 text-right">{isAr ? "المسؤول" : "Assignee"}</th>
                <th className="p-3 text-right">{isAr ? "الحالة" : "Status"}</th>
                <th className="p-3 text-right">{isAr ? "الاستحقاق" : "Due"}</th>
                <th className="p-3 text-right">{isAr ? "الساعات" : "Hours"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2A40]/60">
              {tasks.map((t) => {
                const emp = employees.find((e) => e.id === t.assignee_id);
                return (
                  <tr key={t.id}>
                    <td className="p-3 font-mono text-[#38BDF8]">{t.code}</td>
                    <td className="p-3 font-medium">{t.title}</td>
                    <td className="p-3 text-[#94A3B8]">{emp ? (isAr ? emp.full_name_ar : emp.full_name) : "—"}</td>
                    <td className="p-3">{t.status}</td>
                    <td className="p-3">{t.due_date}</td>
                    <td className="p-3">{t.actual_hours} / {t.estimated_hours}h</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
