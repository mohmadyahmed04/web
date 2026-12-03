"use client";

import React, { useEffect, useState } from "react";
import {
  Gavel,
  MessageSquare,
  Users,
  Shield,
  DatabaseZap,
  Upload,
  Plug,
  Settings,
  ScrollText,
  Send,
  Pin,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Plus,
} from "lucide-react";
import { formatEgp, hasPerm, type Locale, type ModuleKey, type SessionUser } from "../types";

export function GovernanceModule({
  user,
  locale,
  activeSection,
}: {
  user: SessionUser;
  locale: Locale;
  activeSection: ModuleKey;
}) {
  const [decisions, setDecisions] = useState<Array<Record<string, unknown>>>([]);
  const [comm, setComm] = useState<{
    channels: Array<{ id: string; name: string; description: string; is_private: number }>;
    activeChannelId: string;
    messages: Array<Record<string, unknown>>;
  }>({ channels: [], activeChannelId: "", messages: [] });
  const [adminData, setAdminData] = useState<{
    departments: Array<Record<string, unknown>>;
    employees: Array<Record<string, unknown>>;
    pendingRegistrations?: Array<Record<string, unknown>>;
    roles: Array<Record<string, unknown>>;
    rolePermissions?: Record<string, string[]>;
    dataQualityIssues: Array<Record<string, unknown>>;
    importJobs: Array<Record<string, unknown>>;
    integrations: Array<Record<string, unknown>>;
    auditLogs: Array<Record<string, unknown>>;
  } | null>(null);
  const [supabaseHealth, setSupabaseHealth] = useState<Record<string, unknown> | null>(null);
  const [approvalRole, setApprovalRole] = useState<Record<string, string>>({});
  const [showAddEmp, setShowAddEmp] = useState(false);
  const [newEmp, setNewEmp] = useState({ full_name: "", email: "", job_title: "", password: "SubZeroX@2026", role_id: "role-emp" });
  const [adminFeedback, setAdminFeedback] = useState<string | null>(null);

  const [msgText, setMsgText] = useState("");
  const [decFilter, setDecFilter] = useState("all");
  const [showNewDec, setShowNewDec] = useState(false);
  const [decForm, setDecForm] = useState({ title: "", category: "Strategy", framework_tag: "start", context: "", financial_impact_egp: "0" });

  // Import Center state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importPreview, setImportPreview] = useState<{
    fileName: string;
    sheetName: string;
    totalRows: number;
    columns: string[];
    previewRows: Array<Record<string, unknown>>;
  } | null>(null);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  const isAr = locale === "ar";

  const loadDecisions = async () => {
    const r = await fetch("/api/decisions");
    if (r.ok) {
      const j = await r.json();
      setDecisions(j.decisions || []);
    }
  };

  const loadComm = async (channelId?: string) => {
    const url = channelId ? `/api/communication?channelId=${channelId}` : "/api/communication";
    const r = await fetch(url);
    if (r.ok) setComm(await r.json());
  };

  const loadAdmin = async () => {
    const [r, h] = await Promise.all([fetch("/api/admin"), fetch("/api/health/supabase")]);
    if (r.ok) setAdminData(await r.json());
    if (h.ok) setSupabaseHealth(await h.json());
  };

  async function handleUserApproval(targetEmployeeId: string, approve: boolean) {
    setAdminFeedback(null);
    const res = await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: approve ? "approve_user" : "reject_user",
        target_employee_id: targetEmployeeId,
        role_id: approvalRole[targetEmployeeId] || "role-emp",
      }),
    });
    if (res.ok) setAdminFeedback(approve ? (isAr ? "تمت الموافقة وتفعيل الحساب بنجاح" : "Account approved & activated") : (isAr ? "تم رفض الطلب" : "Request rejected"));
    loadAdmin();
  }

  async function handleRemoveEmployee(targetEmployeeId: string) {
    setAdminFeedback(null);
    const res = await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "remove_employee", target_employee_id: targetEmployeeId }),
    });
    const j = await res.json();
    if (!res.ok) setAdminFeedback(j.error || "Failed");
    else setAdminFeedback(isAr ? "تم حذف/تعطيل الموظف بنجاح مع الحفاظ على السجلات التاريخية" : "Employee removed cleanly");
    loadAdmin();
  }

  async function handleToggleRole(targetEmployeeId: string, roleId: string, currentlyHas: boolean) {
    setAdminFeedback(null);
    const res = await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "role_assignment",
        target_employee_id: targetEmployeeId,
        role_id: roleId,
        action: currentlyHas ? "revoke" : "grant",
      }),
    });
    const j = await res.json();
    if (!res.ok) setAdminFeedback(j.error || "Forbidden");
    else setAdminFeedback(isAr ? "تم تحديث صلاحيات الموظف وتسجيل التغيير في سجل التدقيق" : "Employee role updated & logged");
    loadAdmin();
  }

  async function handleCreateEmployee(e: React.FormEvent) {
    e.preventDefault();
    setAdminFeedback(null);
    const res = await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "create_employee", ...newEmp }),
    });
    const j = await res.json();
    if (!res.ok) {
      setAdminFeedback(j.error || "Failed");
      return;
    }
    setNewEmp({ full_name: "", email: "", job_title: "", password: "SubZeroX@2026", role_id: "role-emp" });
    setShowAddEmp(false);
    setAdminFeedback(isAr ? "تمت إضافة الموظف وتفعيل حسابه بنجاح" : "Employee created & activated");
    loadAdmin();
  }

  useEffect(() => {
    if (activeSection === "decisions") loadDecisions();
    else if (activeSection === "communication") loadComm();
    else loadAdmin();
  }, [activeSection]);

  async function createDecision(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/decisions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(decForm),
    });
    setDecForm({ title: "", category: "Strategy", framework_tag: "start", context: "", financial_impact_egp: "0" });
    setShowNewDec(false);
    loadDecisions();
  }

  async function approveDecision(id: string, spawnTask: boolean) {
    await fetch("/api/decisions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "approved", spawn_task: spawnTask }),
    });
    loadDecisions();
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!msgText.trim() || !comm.activeChannelId) return;
    await fetch("/api/communication", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel_id: comm.activeChannelId, body: msgText }),
    });
    setMsgText("");
    loadComm(comm.activeChannelId);
  }

  async function messageAction(id: string, action: string) {
    await fetch("/api/communication", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    loadComm(comm.activeChannelId);
  }

  async function resolveDqIssue(id: string) {
    await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "data_quality", id, status: "resolved", resolution_notes: "Verified and resolved by management" }),
    });
    loadAdmin();
  }

  async function handleImportPreview() {
    if (!selectedFile) return;
    setImportFeedback(null);
    const fd = new FormData();
    fd.append("file", selectedFile);
    fd.append("mode", "preview");
    const r = await fetch("/api/import", { method: "POST", body: fd });
    if (r.ok) setImportPreview(await r.json());
  }

  async function handleImportCommit() {
    if (!selectedFile) return;
    const fd = new FormData();
    fd.append("file", selectedFile);
    fd.append("mode", "commit");
    fd.append("targetModule", "crm_leads");
    const r = await fetch("/api/import", { method: "POST", body: fd });
    const j = await r.json();
    if (r.ok) {
      setImportFeedback(`Imported ${j.importedRows} rows (${j.skippedDuplicates} duplicates skipped, ${j.errorRows} errors).`);
      setImportPreview(null);
      loadAdmin();
    } else {
      setImportFeedback(j.error || "Import failed");
    }
  }

  async function rollbackImport(jobId: string) {
    const r = await fetch("/api/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "rollback", jobId }),
    });
    if (r.ok) {
      setImportFeedback("Import job rolled back cleanly.");
      loadAdmin();
    }
  }

  // 1. MANAGEMENT DECISION CENTER (Stop / Start / Continue)
  if (activeSection === "decisions") {
    const filtered = decFilter === "all" ? decisions : decisions.filter((d) => d.framework_tag === decFilter);
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Gavel className="w-5 h-5 text-[#38BDF8]" />
              <span>{isAr ? "مركز قرارات الإدارة (Stop / Start / Continue)" : "Management Decision Center"}</span>
            </h1>
            <p className="text-xs text-[#64748B]">
              {isAr ? "ربط القرارات الاستراتيجية والمالية بمهام تنفيذية مباشرة" : "Connects approved strategic & budget decisions directly to implementation tasks"}
            </p>
          </div>
          {hasPerm(user, "decisions.create") && (
            <button onClick={() => setShowNewDec(!showNewDec)} className="szx-btn-primary text-xs flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> {isAr ? "طلب قرار جديد" : "New Decision"}
            </button>
          )}
        </div>

        <div className="flex gap-2">
          {["all", "stop", "start", "continue", "governance"].map((f) => (
            <button
              key={f}
              onClick={() => setDecFilter(f)}
              className={`px-3 py-1 rounded text-xs uppercase cursor-pointer ${decFilter === f ? "bg-[#38BDF8] text-[#0B1220] font-bold" : "szx-btn-ghost"}`}
            >
              {f}
            </button>
          ))}
        </div>

        {showNewDec && (
          <form onSubmit={createDecision} className="szx-card p-4 grid md:grid-cols-4 gap-3">
            <input value={decForm.title} onChange={(e) => setDecForm({ ...decForm, title: e.target.value })} placeholder={isAr ? "عنوان القرار..." : "Decision title..."} className="szx-input md:col-span-2" required />
            <select value={decForm.framework_tag} onChange={(e) => setDecForm({ ...decForm, framework_tag: e.target.value })} className="szx-input">
              <option value="stop">STOP</option>
              <option value="start">START</option>
              <option value="continue">CONTINUE</option>
              <option value="governance">GOVERNANCE</option>
            </select>
            <input type="number" value={decForm.financial_impact_egp} onChange={(e) => setDecForm({ ...decForm, financial_impact_egp: e.target.value })} placeholder="Financial Impact EGP" className="szx-input" />
            <textarea rows={2} value={decForm.context} onChange={(e) => setDecForm({ ...decForm, context: e.target.value })} placeholder={isAr ? "السياق والأدلة المتاحة..." : "Business context & evidence..."} className="szx-input md:col-span-3" />
            <button type="submit" className="szx-btn-primary text-xs">{isAr ? "رفع القرار" : "Submit Decision"}</button>
          </form>
        )}

        <div className="space-y-3">
          {filtered.map((d) => (
            <div key={String(d.id)} className="szx-card p-4 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded font-bold uppercase text-[10px] ${
                    d.framework_tag === "stop" ? "bg-[#EF4444]/15 text-[#EF4444]" : d.framework_tag === "start" ? "bg-[#22C55E]/15 text-[#22C55E]" : "bg-[#38BDF8]/15 text-[#38BDF8]"
                  }`}>
                    {String(d.framework_tag)}
                  </span>
                  <h2 className="text-sm font-bold">{String(d.title)}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded font-semibold ${d.status === "approved" ? "bg-[#22C55E]/15 text-[#22C55E]" : "bg-[#F59E0B]/15 text-[#F59E0B]"}`}>
                    {String(d.status).toUpperCase()}
                  </span>
                  {d.status === "pending" && hasPerm(user, "decisions.approve") && (
                    <button onClick={() => approveDecision(String(d.id), true)} className="szx-btn-primary py-1 text-[11px]">
                      {isAr ? "اعتماد + إنشاء مهمة تنفيذ" : "Approve + Spawn Task"}
                    </button>
                  )}
                </div>
              </div>
              <p className="text-[#CBD5E1]">{String(d.context || "")}</p>
              <div className="flex flex-wrap gap-4 text-[11px] text-[#64748B]">
                <span>Impact: {formatEgp(Number(d.financial_impact_egp || 0), locale)}</span>
                <span>Deadline: {String(d.deadline || "N/A")}</span>
                <span>Source: {String(d.source_file || "Internal")}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 2. TEAM COMMUNICATION — INTERNAL SLACK
  if (activeSection === "communication") {
    return (
      <div className="grid lg:grid-cols-12 gap-4 min-h-[600px]">
        <div className="lg:col-span-3 szx-card p-3 space-y-1.5">
          <div className="text-xs font-bold text-[#38BDF8] px-2 pb-2 border-b border-[#1F2A40] flex items-center gap-1.5">
            <MessageSquare className="w-4 h-4" />
            <span>{isAr ? "قنوات التواصل الداخلي" : "Internal Channels"}</span>
          </div>
          {comm.channels.map((ch) => (
            <button
              key={ch.id}
              onClick={() => loadComm(ch.id)}
              className={`w-full text-right px-2.5 py-2 rounded-md text-xs transition cursor-pointer flex items-center justify-between ${
                comm.activeChannelId === ch.id ? "bg-[#38BDF8]/15 text-[#38BDF8] font-semibold" : "hover:bg-[#172033] text-[#CBD5E1]"
              }`}
            >
              <span dir="ltr">{ch.name}</span>
              {ch.is_private === 1 && <span className="text-[9px] text-[#F59E0B]">PRIVATE</span>}
            </button>
          ))}
        </div>

        <div className="lg:col-span-9 szx-card p-4 flex flex-col justify-between">
          <div className="space-y-3 overflow-y-auto max-h-[480px] pb-4">
            {comm.messages.map((m) => (
              <div key={String(m.id)} className="szx-elevated p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#38BDF8]">{isAr ? String(m.full_name_ar) : String(m.full_name)}</span>
                    <span className="text-[10px] text-[#64748B]">{String(m.job_title_ar)}</span>
                    {Number(m.is_pinned) === 1 && <Pin className="w-3 h-3 text-[#F59E0B]" />}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => messageAction(String(m.id), "toggle_pin")} className="text-[10px] text-[#94A3B8] hover:text-white cursor-pointer">Pin</button>
                    <button onClick={() => messageAction(String(m.id), "convert_to_task")} className="text-[10px] text-[#38BDF8] hover:underline cursor-pointer">→ Task</button>
                    <button onClick={() => messageAction(String(m.id), "convert_to_decision")} className="text-[10px] text-[#F59E0B] hover:underline cursor-pointer">→ Decision</button>
                    <button onClick={() => messageAction(String(m.id), "convert_to_knowledge")} className="text-[10px] text-[#22C55E] hover:underline cursor-pointer">→ KB</button>
                  </div>
                </div>
                <p className="text-[#F8FAFC] leading-relaxed">{String(m.body)}</p>
                {Boolean(m.converted_entity_type) && (
                  <div className="text-[10px] text-[#22C55E]">
                    Converted to {String(m.converted_entity_type)}: {String(m.converted_entity_id)}
                  </div>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={sendMessage} className="flex gap-2 pt-3 border-t border-[#1F2A40]">
            <input
              value={msgText}
              onChange={(e) => setMsgText(e.target.value)}
              placeholder={isAr ? "اكتب رسالة للفريق (يمكن تحويل أي رسالة إلى مهمة أو قرار)..." : "Write a message (any message can be converted into a Task or Decision)..."}
              className="szx-input flex-1"
            />
            <button type="submit" className="szx-btn-primary flex items-center gap-1.5">
              <Send className="w-3.5 h-3.5" />
              <span>{isAr ? "إرسال" : "Send"}</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!adminData) return <div className="szx-card p-6 text-xs text-[#64748B]">Loading administration workspace...</div>;

  // 3. DATA QUALITY CENTER
  if (activeSection === "data-quality") {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <DatabaseZap className="w-5 h-5 text-[#F59E0B]" />
          <span>{isAr ? "مركز جودة البيانات (Data Quality Center)" : "Data Quality Center"}</span>
        </h1>
        <div className="space-y-2.5">
          {adminData.dataQualityIssues.map((dq) => (
            <div key={String(dq.id)} className="szx-card p-4 text-xs flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 max-w-3xl">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded uppercase text-[10px] font-bold ${dq.severity === "critical" ? "bg-[#EF4444]/15 text-[#EF4444]" : "bg-[#F59E0B]/15 text-[#F59E0B]"}`}>
                    {String(dq.severity)}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#172033] text-[#94A3B8] text-[10px]">{String(dq.category)}</span>
                  <span className="font-bold text-sm">{String(dq.title)}</span>
                </div>
                <p className="text-[#CBD5E1]">{String(dq.description)}</p>
                <div className="text-[10px] text-[#64748B]">
                  {String(dq.source_file)} • {String(dq.source_sheet)} (Row {String(dq.source_row)})
                </div>
              </div>
              {dq.status === "open" ? (
                <button onClick={() => resolveDqIssue(String(dq.id))} className="szx-btn-primary text-xs">
                  {isAr ? "تحديد كمحلول" : "Mark Resolved"}
                </button>
              ) : (
                <span className="text-[#22C55E] font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Resolved
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 4. IMPORT CENTER (Real Excel/CSV Upload, Preview, Duplicate Detection & Rollback)
  if (activeSection === "import") {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <Upload className="w-5 h-5 text-[#38BDF8]" />
          <span>{isAr ? "مركز استيراد البيانات (Excel / CSV Import Center)" : "Import Center (Excel / CSV)"}</span>
        </h1>

        <div className="szx-card p-4 space-y-3 text-xs">
          <p className="text-[#94A3B8]">
            {isAr
              ? "ارفع ملف Excel أو CSV للمعاينة واكتشاف التكرار واستيراده مباشرة إلى CRM مع إمكانية التراجع (Rollback)."
              : "Upload an Excel (.xlsx) or CSV file to preview columns, detect duplicates, commit to CRM, and rollback if needed."}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="szx-input text-xs"
            />
            <button onClick={handleImportPreview} disabled={!selectedFile} className="szx-btn-ghost text-xs">
              {isAr ? "معاينة الأعمدة" : "Preview File"}
            </button>
            {importPreview && (
              <button onClick={handleImportCommit} className="szx-btn-primary text-xs">
                {isAr ? `تنفيذ الاستيراد (${importPreview.totalRows} صف)` : `Commit Import (${importPreview.totalRows} rows)`}
              </button>
            )}
          </div>

          {importFeedback && (
            <div className="p-2.5 rounded bg-[#38BDF8]/15 text-[#38BDF8] font-medium">{importFeedback}</div>
          )}

          {importPreview && (
            <div className="szx-elevated p-3 space-y-2">
              <div className="font-bold">
                {importPreview.fileName} — Sheet: {importPreview.sheetName} ({importPreview.totalRows} rows)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {importPreview.columns.map((c) => (
                  <span key={c} className="px-2 py-0.5 rounded bg-[#0B1220] text-[#38BDF8] text-[10px]">{c}</span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="szx-card overflow-x-auto">
          <div className="p-3 border-b border-[#1F2A40] font-bold text-xs">{isAr ? "سجل عمليات الاستيراد" : "Import History & Rollback"}</div>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#1F2A40] text-[#64748B]">
                <th className="p-3 text-right">File</th>
                <th className="p-3 text-right">Imported</th>
                <th className="p-3 text-right">Duplicates</th>
                <th className="p-3 text-right">Status</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2A40]/60">
              {adminData.importJobs.map((j) => (
                <tr key={String(j.id)}>
                  <td className="p-3 font-medium">{String(j.file_name)}</td>
                  <td className="p-3 text-[#22C55E]">{String(j.imported_rows)} / {String(j.total_rows)}</td>
                  <td className="p-3 text-[#F59E0B]">{String(j.skipped_duplicates)}</td>
                  <td className="p-3">{String(j.status)}</td>
                  <td className="p-3">
                    {j.status === "completed" && (
                      <button onClick={() => rollbackImport(String(j.id))} className="text-[#EF4444] hover:underline flex items-center gap-1 cursor-pointer">
                        <RotateCcw className="w-3 h-3" /> Rollback
                      </button>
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

  // 5. PHASE 2 INTEGRATIONS CENTER
  if (activeSection === "integrations") {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Plug className="w-5 h-5 text-[#38BDF8]" />
            <span>{isAr ? "مركز التكاملات المستقبلية (المرحلة الثانية)" : "Integration Center (Phase 2 Architecture)"}</span>
          </h1>
          <p className="text-xs text-[#F59E0B] mt-1">
            {isAr
              ? "المرحلة الأولى تعمل يدوياً بالكامل بدون مفاتيح خارجية — جميع التكاملات التالية غير متصلة (Not Connected) ومجهزة معمارياً للمرحلة الثانية."
              : "Phase 1 requires zero external API keys. All integrations below are explicitly Not Connected and architected for Phase 2."}
          </p>
        </div>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
          {adminData.integrations.map((intg) => (
            <div key={String(intg.id)} className="szx-card p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-sm">{String(intg.name)}</h2>
                <span className="px-2 py-0.5 rounded bg-[#64748B]/20 text-[#94A3B8] text-[10px] font-semibold">
                  Not Connected
                </span>
              </div>
              <div className="text-[10px] text-[#38BDF8]">{String(intg.category)}</div>
              <p className="text-[#CBD5E1]">{isAr ? String(intg.purposeAr) : String(intg.purpose)}</p>
              <div className="text-[10px] text-[#64748B] pt-1 border-t border-[#1F2A40]">
                Expected Data: {String(intg.expectedData)}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 6. AUDIT LOGS
  if (activeSection === "audit") {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <ScrollText className="w-5 h-5 text-[#38BDF8]" />
          <span>{isAr ? "سجل التدقيق الأمني والعمليات (Audit Logs)" : "Security & Operations Audit Logs"}</span>
        </h1>
        <div className="szx-card overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#1F2A40] text-[#64748B]">
                <th className="p-3 text-right">Timestamp</th>
                <th className="p-3 text-right">Actor</th>
                <th className="p-3 text-right">Action</th>
                <th className="p-3 text-right">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2A40]/60">
              {adminData.auditLogs.map((a) => (
                <tr key={String(a.id)}>
                  <td className="p-3 font-mono text-[11px] text-[#64748B]" dir="ltr">{String(a.created_at)}</td>
                  <td className="p-3" dir="ltr">{String(a.actor_email || "system")}</td>
                  <td className="p-3 font-semibold text-[#38BDF8]">{String(a.action)}</td>
                  <td className="p-3">{String(a.entity_type)} ({String(a.entity_id || "—")})</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 7. EMPLOYEES, DEPARTMENTS, ROLES & SETTINGS
  const canAdmin = hasPerm(user, "admin.manage");
  const pendingList = adminData.pendingRegistrations || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold flex items-center gap-2">
          {activeSection === "roles" ? <Shield className="w-5 h-5 text-[#38BDF8]" /> : activeSection === "settings" ? <Settings className="w-5 h-5 text-[#38BDF8]" /> : <Users className="w-5 h-5 text-[#38BDF8]" />}
          <span>
            {activeSection === "roles"
              ? isAr ? "إدارة الأدوار والصلاحيات (RBAC)" : "Roles & Permissions Management"
              : activeSection === "settings"
              ? isAr ? "إعدادات النظام والبيئة" : "System Settings"
              : isAr ? "الموظفون وطلبات الانضمام بالـ Gmail" : "Employees & Gmail Approvals"}
          </span>
        </h1>
        {canAdmin && activeSection !== "settings" && (
          <div className="flex items-center gap-2">
            <button onClick={loadAdmin} className="szx-btn-ghost text-xs">
              {isAr ? "تحديث الطلبات" : "Refresh"}
            </button>
            <button onClick={() => setShowAddEmp(!showAddEmp)} className="szx-btn-primary text-xs flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? "إضافة موظف جديد" : "Add Employee"}</span>
            </button>
          </div>
        )}
      </div>

      {adminFeedback && (
        <div className="p-3 rounded-md bg-[#38BDF8]/15 border border-[#38BDF8]/40 text-xs text-[#38BDF8]">
          {adminFeedback}
        </div>
      )}

      {/* Live Supabase <-> Vercel Connection Diagnostics */}
      {supabaseHealth && (
        <div className="szx-card p-4 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm text-[#38BDF8]">
              {isAr ? "فحص ربط Supabase مع Vercel" : "Supabase ↔ Vercel Live Connection Check"}
            </span>
            <span
              className={`px-2 py-0.5 rounded font-semibold text-[10px] ${
                supabaseHealth.connected ? "bg-[#22C55E]/15 text-[#22C55E]" : "bg-[#F59E0B]/15 text-[#F59E0B]"
              }`}
            >
              {supabaseHealth.connected ? "CONNECTED • RLS ACTIVE" : "SQLITE FALLBACK (ENV MISSING)"}
            </span>
          </div>
          <p className="text-[#CBD5E1]">{String(supabaseHealth.migrationHint || supabaseHealth.message || "")}</p>
        </div>
      )}

      {/* Direct Add Employee Form */}
      {showAddEmp && canAdmin && (
        <form onSubmit={handleCreateEmployee} className="szx-card p-4 grid md:grid-cols-5 gap-3 text-xs">
          <input
            value={newEmp.full_name}
            onChange={(e) => setNewEmp({ ...newEmp, full_name: e.target.value })}
            placeholder={isAr ? "الاسم الكامل *" : "Full Name *"}
            className="szx-input"
            required
          />
          <input
            type="email"
            value={newEmp.email}
            onChange={(e) => setNewEmp({ ...newEmp, email: e.target.value })}
            placeholder="member@gmail.com *"
            className="szx-input text-left"
            dir="ltr"
            required
          />
          <input
            value={newEmp.job_title}
            onChange={(e) => setNewEmp({ ...newEmp, job_title: e.target.value })}
            placeholder={isAr ? "المسمى الوظيفي" : "Job Title"}
            className="szx-input"
          />
          <select
            value={newEmp.role_id}
            onChange={(e) => setNewEmp({ ...newEmp, role_id: e.target.value })}
            className="szx-input"
          >
            {adminData.roles.map((r) => (
              <option key={String(r.id)} value={String(r.id)}>
                {isAr ? String(r.name_ar) : String(r.name)}
              </option>
            ))}
          </select>
          <button type="submit" className="szx-btn-primary text-xs">
            {isAr ? "إنشاء وتفعيل الحساب" : "Create & Activate"}
          </button>
        </form>
      )}

      {/* ALWAYS-VISIBLE Pending Gmail Registration Approvals Panel */}
      {canAdmin && (
        <div className="szx-card p-4 space-y-3 border-[#38BDF8]/40">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#38BDF8]">
              {isAr
                ? `طلبات تسجيل الدخول بالـ Gmail بانتظار الموافقة (${pendingList.length})`
                : `Pending Gmail Sign-Up Requests (${pendingList.length})`}
            </h2>
            <span className="text-[11px] text-[#64748B]">
              {isAr ? "أي موظف يسجل من شاشة الدخول بالـ Gmail يظهر هنا للموافقة وتحديد صلاحياته" : "New @gmail.com registrations appear here for approval"}
            </span>
          </div>

          {pendingList.length === 0 ? (
            <div className="szx-elevated p-3 text-xs text-[#94A3B8]">
              {isAr
                ? "لا توجد طلبات انضمام معلقة حالياً. عندما يسجل أي شخص جديد عبر تبويب (تسجيل جديد بالـ Gmail) في شاشة الدخول سيظهر طلبه هنا فوراً."
                : "No pending requests right now. New Gmail sign-ups from the login screen will appear here immediately."}
            </div>
          ) : (
            <div className="space-y-2">
              {pendingList.map((req) => {
                const rid = String(req.id);
                return (
                  <div key={rid} className="szx-elevated p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-bold">{String(req.full_name)}</div>
                      <div className="text-[#38BDF8]" dir="ltr">{String(req.email)}</div>
                      <div className="text-[10px] text-[#64748B]">{String(req.job_title)} • {String(req.created_at)}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={approvalRole[rid] || "role-emp"}
                        onChange={(e) => setApprovalRole({ ...approvalRole, [rid]: e.target.value })}
                        className="szx-input py-1 text-xs"
                      >
                        {adminData.roles.map((r) => (
                          <option key={String(r.id)} value={String(r.id)}>
                            {isAr ? String(r.name_ar) : String(r.name)}
                          </option>
                        ))}
                      </select>
                      <button onClick={() => handleUserApproval(rid, true)} className="szx-btn-primary py-1 text-xs">
                        {isAr ? "موافقة وتفعيل" : "Approve"}
                      </button>
                      <button onClick={() => handleUserApproval(rid, false)} className="szx-btn-ghost py-1 text-xs text-[#EF4444]">
                        {isAr ? "رفض" : "Reject"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Active Employees + Interactive Role Editor + Remove Employee */}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
        {adminData.employees.map((e) => {
          const empId = String(e.id);
          const empRoles = (e.roles as Array<{ role_id: string; name: string; name_ar: string }>) || [];
          const isSelf = empId === user.id;
          const overloaded = Boolean(e.overloaded);
          return (
            <div key={empId} className="szx-card p-4 space-y-2.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-bold text-sm">{isAr ? String(e.full_name_ar) : String(e.full_name)}</h2>
                  <div className="text-[#94A3B8]">{isAr ? String(e.job_title_ar) : String(e.job_title)}</div>
                  <div className="text-[10px] text-[#38BDF8] mt-0.5" dir="ltr">{String(e.email)}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  {overloaded && (
                    <span className="px-2 py-0.5 rounded bg-[#EF4444]/15 text-[#EF4444] text-[10px] flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> Overload
                    </span>
                  )}
                  {canAdmin && !isSelf && (
                    <button
                      onClick={() => handleRemoveEmployee(empId)}
                      className="px-2 py-1 rounded bg-[#EF4444]/15 text-[#EF4444] hover:bg-[#EF4444]/25 text-[10px] font-semibold cursor-pointer"
                    >
                      {isAr ? "حذف الموظف" : "Remove"}
                    </button>
                  )}
                </div>
              </div>

              {/* Interactive Role Chips for CEO / CMO-CTO */}
              <div className="space-y-1.5">
                <div className="text-[10px] text-[#64748B]">
                  {canAdmin && !isSelf
                    ? isAr ? "اضغط على أي دور لإضافته أو سحبه:" : "Click any role to grant/revoke:"
                    : isAr ? "الأدوار الحالية:" : "Assigned Roles:"}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {canAdmin && !isSelf
                    ? adminData.roles.map((r) => {
                        const rId = String(r.id);
                        const activeRole = empRoles.some((er) => er.role_id === rId || er.name === r.name);
                        return (
                          <button
                            key={rId}
                            type="button"
                            onClick={() => handleToggleRole(empId, rId, activeRole)}
                            className={`px-2 py-0.5 rounded text-[10px] transition cursor-pointer border ${
                              activeRole
                                ? "bg-[#38BDF8] text-[#0B1220] border-[#38BDF8] font-bold"
                                : "bg-[#172033] text-[#94A3B8] border-[#1F2A40] hover:border-[#38BDF8]/50"
                            }`}
                          >
                            {activeRole ? "✓ " : "+ "}
                            {String(r.name)}
                          </button>
                        );
                      })
                    : empRoles.map((r) => (
                        <span key={r.name} className="px-2 py-0.5 rounded bg-[#38BDF8]/15 text-[#38BDF8] text-[10px] font-semibold">
                          {r.name}
                        </span>
                      ))}
                </div>
              </div>

              <div className="pt-2 border-t border-[#1F2A40] flex justify-between text-[11px] text-[#64748B]">
                <span>Tasks: {String(e.activeTasksCount)}</span>
                <span>Workload: {String(e.assignedHours)}h / {String(e.weekly_capacity_hours)}h</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Role Permissions Reference Table on Roles Tab */}
      {activeSection === "roles" && adminData.rolePermissions && (
        <div className="szx-card p-4 space-y-3">
          <h2 className="text-sm font-bold text-[#38BDF8]">
            {isAr ? "مصفوفة الصلاحيات التفصيلية لكل دور" : "Detailed Permissions Matrix by Role"}
          </h2>
          <div className="grid md:grid-cols-2 gap-3 text-xs">
            {Object.entries(adminData.rolePermissions).map(([roleKey, perms]) => (
              <div key={roleKey} className="szx-elevated p-3 space-y-1.5">
                <div className="font-bold uppercase text-[#38BDF8]">{roleKey} ({perms.length})</div>
                <div className="flex flex-wrap gap-1">
                  {perms.map((p) => (
                    <span key={p} className="px-1.5 py-0.5 rounded bg-[#0B1220] text-[#CBD5E1] text-[10px]">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
