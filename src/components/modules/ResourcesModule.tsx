"use client";

import React, { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import {
  Wallet,
  Package,
  BookOpen,
  FileText,
  Lock,
  Plus,
  Download,
  Printer,
  CheckCircle2,
  ShieldAlert,
} from "lucide-react";
import { formatEgp, hasPerm, type Locale, type ModuleKey, type SessionUser } from "../types";

export function ResourcesModule({
  user,
  locale,
  activeSection,
}: {
  user: SessionUser;
  locale: Locale;
  activeSection: ModuleKey;
}) {
  const [finance, setFinance] = useState<{
    summary: Record<string, number | null>;
    expenses: Array<Record<string, unknown>>;
    receivables: Array<Record<string, unknown>>;
  } | null>(null);
  const [products, setProducts] = useState<{ products: Array<Record<string, unknown>>; canSeeCosts: boolean }>({
    products: [],
    canSeeCosts: false,
  });
  const [knowledge, setKnowledge] = useState<{
    pages: Array<Record<string, unknown>>;
    sourceDocuments: Array<{ name: string; sizeBytes: number; updatedAt: string }>;
  }>({ pages: [], sourceDocuments: [] });
  const [reports, setReports] = useState<Array<Record<string, unknown>>>([]);

  const [expForm, setExpForm] = useState({ title: "", category: "Marketing", classification: "marketing_expense", amount_egp: "" });
  const [cashInput, setCashInput] = useState("");
  const [repType, setRepType] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [repNotes, setRepNotes] = useState("");
  const [kbTitle, setKbTitle] = useState("");
  const [kbContent, setKbContent] = useState("");
  const [showForm, setShowForm] = useState(false);

  const isAr = locale === "ar";

  const load = async () => {
    if (activeSection === "finance" && hasPerm(user, "finance.view")) {
      const r = await fetch("/api/finance");
      if (r.ok) setFinance(await r.json());
    }
    if (activeSection === "products") {
      const r = await fetch("/api/products");
      if (r.ok) setProducts(await r.json());
    }
    if (activeSection === "knowledge" || activeSection === "documents") {
      const r = await fetch("/api/knowledge");
      if (r.ok) setKnowledge(await r.json());
    }
    if (activeSection === "reports") {
      const r = await fetch("/api/reports");
      if (r.ok) {
        const j = await r.json();
        setReports(j.reports || []);
      }
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection]);

  async function addExpense(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...expForm, amount_egp: Number(expForm.amount_egp) }),
    });
    setExpForm({ title: "", category: "Marketing", classification: "marketing_expense", amount_egp: "" });
    setShowForm(false);
    load();
  }

  async function saveConfirmedCash() {
    await fetch("/api/finance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "confirmed_cash", confirmed_available_cash_egp: cashInput === "" ? null : Number(cashInput) }),
    });
    setCashInput("");
    load();
  }

  async function createReport(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ report_type: repType, qualitative_notes: repNotes }),
    });
    setRepNotes("");
    setShowForm(false);
    load();
  }

  async function approveReport(id: string) {
    await fetch("/api/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "approved" }),
    });
    load();
  }

  function exportReportsExcel() {
    const rows = reports.map((r) => {
      const m = JSON.parse(String(r.snapshot_json || r.metrics_json || "{}"));
      return {
        ID: r.id,
        Type: r.report_type,
        Period: r.period_label,
        Author: r.full_name,
        Status: r.status,
        Notes: r.qualitative_notes,
        Metrics: JSON.stringify(m),
      };
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Reports");
    XLSX.writeFile(wb, `SUB_ZERO_X_Reports_${new Date().toISOString().slice(0, 10)}.xlsx`);
  }

  async function createKbPage(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/knowledge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: kbTitle, content: kbContent, category: "Standard Operating Procedures" }),
    });
    setKbTitle("");
    setKbContent("");
    setShowForm(false);
    load();
  }

  // 1. FINANCIAL MANAGEMENT
  if (activeSection === "finance") {
    if (!finance) return <div className="szx-card p-6 text-xs text-[#64748B]">Loading financial ledger...</div>;
    const s = finance.summary;
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Wallet className="w-5 h-5 text-[#38BDF8]" />
              <span>{isAr ? "الإدارة المالية والميزانيات" : "Financial & Budget Management"}</span>
            </h1>
            <p className="text-xs text-[#64748B]">
              {isAr
                ? "تدقيق الميزانية التاريخية (16,000 ج.م) مع فصل المديونية الشخصية (7,000 ج.م) عن مصروفات التسويق (8,269 ج.م)"
                : "Operational financial tracking: historical 16,000 EGP budget with 7,000 EGP personal debt strictly isolated from 8,269 EGP marketing spend"}
            </p>
          </div>
          {hasPerm(user, "finance.manage") && (
            <button onClick={() => setShowForm(!showForm)} className="szx-btn-primary text-xs flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? "تسجيل مصروف / التزام" : "Log Expense"}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="szx-card p-3.5">
            <div className="text-[10px] text-[#64748B]">{isAr ? "الميزانية التاريخية المعتمدة" : "Historical Budget"}</div>
            <div className="text-lg font-bold mt-1">{formatEgp(s.approvedHistoricalBudget, locale)}</div>
          </div>
          <div className="szx-card p-3.5">
            <div className="text-[10px] text-[#64748B]">{isAr ? "مصروفات والتزامات التسويق" : "Marketing Spend"}</div>
            <div className="text-lg font-bold text-[#38BDF8] mt-1">{formatEgp(s.marketingSpend, locale)}</div>
            <div className="text-[10px] text-[#64748B]">{s.utilizationPct}% utilized</div>
          </div>
          <div className="szx-card p-3.5 border-[#EF4444]/40">
            <div className="text-[10px] text-[#EF4444]">{isAr ? "مديونية شخصية (ليست تسويقاً)" : "Personal Debt (Isolated)"}</div>
            <div className="text-lg font-bold text-[#EF4444] mt-1">{formatEgp(s.personalDebtTotal, locale)}</div>
          </div>
          <div className="szx-card p-3.5">
            <div className="text-[10px] text-[#64748B]">{isAr ? "الرصيد الدفتري (بدون / مع الدين)" : "Conditional Balances"}</div>
            <div className="text-sm font-bold text-[#F59E0B] mt-1">
              {formatEgp(s.remainingWithoutDebt, locale)} / {formatEgp(s.remainingWithDebt, locale)}
            </div>
            <div className="text-[10px] text-[#64748B]">{isAr ? "لا يمثل نقدية مؤكدة" : "Not confirmed cash"}</div>
          </div>
          <div className="szx-card p-3.5">
            <div className="text-[10px] text-[#64748B]">{isAr ? "النقدية المتاحة المؤكدة" : "Confirmed Cash"}</div>
            <div className="text-lg font-bold text-[#22C55E] mt-1">
              {s.confirmedCash !== null ? formatEgp(s.confirmedCash, locale) : "N/A"}
            </div>
            {hasPerm(user, "finance.approve") && (
              <div className="flex gap-1 mt-1.5">
                <input
                  type="number"
                  placeholder="EGP"
                  value={cashInput}
                  onChange={(e) => setCashInput(e.target.value)}
                  className="szx-input w-20 py-0.5 text-[11px]"
                />
                <button onClick={saveConfirmedCash} className="szx-btn-ghost py-0.5 px-2 text-[10px]">
                  {isAr ? "اعتماد" : "Set"}
                </button>
              </div>
            )}
          </div>
        </div>

        {showForm && (
          <form onSubmit={addExpense} className="szx-card p-4 grid md:grid-cols-4 gap-3">
            <input value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} placeholder={isAr ? "بيان المصروف..." : "Expense title..."} className="szx-input" required />
            <select value={expForm.classification} onChange={(e) => setExpForm({ ...expForm, classification: e.target.value })} className="szx-input">
              <option value="marketing_expense">Marketing Expense</option>
              <option value="ai_subscription">AI Subscription</option>
              <option value="advertising">Advertising</option>
              <option value="operations">Operations</option>
              <option value="personal_debt">Personal Debt (Isolated)</option>
            </select>
            <input type="number" value={expForm.amount_egp} onChange={(e) => setExpForm({ ...expForm, amount_egp: e.target.value })} placeholder="Amount EGP" className="szx-input" required />
            <button type="submit" className="szx-btn-primary text-xs">{isAr ? "حفظ القيد" : "Record Entry"}</button>
          </form>
        )}

        <div className="szx-card overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#1F2A40] text-[#64748B]">
                <th className="p-3 text-right">{isAr ? "البند" : "Entry"}</th>
                <th className="p-3 text-right">{isAr ? "التصنيف" : "Classification"}</th>
                <th className="p-3 text-right">{isAr ? "المبلغ" : "Amount"}</th>
                <th className="p-3 text-right">{isAr ? "حالة السداد" : "Payment"}</th>
                <th className="p-3 text-right">{isAr ? "الموافقة" : "Approval"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2A40]/60">
              {finance.expenses.map((e) => (
                <tr key={String(e.id)}>
                  <td className="p-3 font-medium">
                    {String(e.title)}
                    <div className="text-[10px] text-[#64748B]">{String(e.notes || "")}</div>
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] ${e.classification === "personal_debt" ? "bg-[#EF4444]/15 text-[#EF4444]" : "bg-[#38BDF8]/15 text-[#38BDF8]"}`}>
                      {String(e.classification)}
                    </span>
                  </td>
                  <td className="p-3 font-bold">{formatEgp(Number(e.amount_egp), locale)}</td>
                  <td className="p-3">{String(e.payment_status)}</td>
                  <td className="p-3">{String(e.approval_status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 2. PRODUCT CATALOG (Strict RBAC for Manufacturing Costs & Min Authorized Prices)
  if (activeSection === "products") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Package className="w-5 h-5 text-[#38BDF8]" />
              <span>{isAr ? "كتالوج منتجات التبريد التجاري (SUB ZERO X)" : "Commercial Refrigeration Product Catalog"}</span>
            </h1>
            <p className="text-xs text-[#64748B]">
              {products.canSeeCosts
                ? isAr ? "صلاحية كاملة: تكاليف التصنيع والحد الأدنى للأسعار مرئية لدورك." : "Authorized: Manufacturing costs and minimum authorized prices visible."
                : isAr ? "حماية الصلاحيات: تكاليف التصنيع والحد الأدنى للأسعار محجوبة من الخادم لدورك." : "RBAC Enforced: Manufacturing costs and minimum prices are redacted server-side for your role."}
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {products.products.map((p) => (
            <div key={String(p.id)} className="szx-card p-4 space-y-2.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] text-[#38BDF8]">{String(p.sku)}</span>
                  <h2 className="text-sm font-bold mt-0.5">{isAr ? String(p.name_ar) : String(p.name)}</h2>
                </div>
                {Number(p.spec_verified) === 0 && (
                  <span className="px-2 py-0.5 rounded bg-[#F59E0B]/15 text-[#F59E0B] text-[10px] flex items-center gap-1 shrink-0">
                    <ShieldAlert className="w-3 h-3" /> {isAr ? "بانتظار التدقيق" : "Unverified"}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] szx-elevated p-2.5">
                <div><span className="text-[#64748B]">Capacity:</span> {String(p.capacity_liters)}</div>
                <div><span className="text-[#64748B]">Cooling:</span> {String(p.cooling_system)}</div>
                <div><span className="text-[#64748B]">Materials:</span> {String(p.materials)}</div>
                <div><span className="text-[#64748B]">Warranty:</span> {String(p.warranty)}</div>
              </div>

              <div className="pt-2 border-t border-[#1F2A40] flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-[#64748B]">{isAr ? "السعر المعتمد" : "Approved Selling Price"}</div>
                  <div className="font-bold text-[#38BDF8]">
                    {p.approved_selling_price_egp ? formatEgp(Number(p.approved_selling_price_egp), locale) : "N/A (Verify Week 1)"}
                  </div>
                </div>

                {products.canSeeCosts ? (
                  <div className="text-left">
                    <div className="text-[10px] text-[#64748B]">{isAr ? "تكلفة التصنيع (BOM)" : "Mfg Cost (BOM)"}</div>
                    <div className="font-bold text-[#F59E0B]">
                      {p.manufacturing_cost_egp ? formatEgp(Number(p.manufacturing_cost_egp), locale) : "Pending Audit"}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-[10px] text-[#64748B]">
                    <Lock className="w-3 h-3" />
                    <span>{isAr ? "التكلفة محمية" : "Cost Restricted"}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 3. REPORTING SYSTEM (Auto-Compiled + Immutable Approval Snapshots + Excel/Print Export)
  if (activeSection === "reports") {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#38BDF8]" />
              <span>{isAr ? "نظام التقارير المجمعة والاعتماد التاريخي" : "Structured Reporting & Immutable Snapshots"}</span>
            </h1>
            <p className="text-xs text-[#64748B]">
              {isAr
                ? "تجميع تلقائي من قاعدة البيانات • سير عمل Draft → Submitted → Approved مع تجميد لقطة تاريخية غير قابلة للتعديل"
                : "Auto-compiled from live database • Approval freezes an immutable historical snapshot"}
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={exportReportsExcel} className="szx-btn-ghost text-xs flex items-center gap-1">
              <Download className="w-3.5 h-3.5" /> Excel
            </button>
            <button onClick={() => window.print()} className="szx-btn-ghost text-xs flex items-center gap-1">
              <Printer className="w-3.5 h-3.5" /> PDF / Print
            </button>
            <button onClick={() => setShowForm(!showForm)} className="szx-btn-primary text-xs flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> {isAr ? "توليد تقرير جديد" : "Compile Report"}
            </button>
          </div>
        </div>

        {showForm && (
          <form onSubmit={createReport} className="szx-card p-4 space-y-3">
            <div className="flex gap-3">
              <select value={repType} onChange={(e) => setRepType(e.target.value as typeof repType)} className="szx-input">
                <option value="daily">Daily Report</option>
                <option value="weekly">Weekly Report</option>
                <option value="monthly">Monthly Report</option>
              </select>
              <input
                value={repNotes}
                onChange={(e) => setRepNotes(e.target.value)}
                placeholder={isAr ? "الملاحظات النوعية والتوصيات..." : "Qualitative findings and explanations..."}
                className="szx-input flex-1"
                required
              />
              <button type="submit" className="szx-btn-primary text-xs">{isAr ? "تجميع وإرسال" : "Compile & Submit"}</button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {reports.length === 0 ? (
            <div className="szx-card p-8 text-center text-xs text-[#64748B]">
              {isAr ? "لم يتم إنشاء تقارير بعد. اضغط على (توليد تقرير جديد) لتجميع الأرقام الحالية من قاعدة البيانات." : "No reports generated yet. Click Compile Report to assemble live metrics."}
            </div>
          ) : (
            reports.map((r) => {
              const metrics = JSON.parse(String(r.snapshot_json || r.metrics_json || "{}"));
              const mObj = metrics.metrics || metrics;
              return (
                <div key={String(r.id)} className="szx-card p-4 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#38BDF8]/15 text-[#38BDF8] uppercase font-bold">
                        {String(r.report_type)}
                      </span>
                      <span className="font-bold">{String(r.period_label)}</span>
                      <span className="text-[#64748B]">• {String(r.full_name_ar || r.full_name)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded font-semibold ${r.status === "approved" ? "bg-[#22C55E]/15 text-[#22C55E]" : "bg-[#F59E0B]/15 text-[#F59E0B]"}`}>
                        {String(r.status).toUpperCase()} {r.snapshot_json ? "• FROZEN SNAPSHOT" : ""}
                      </span>
                      {r.status !== "approved" && hasPerm(user, "reports.approve") && (
                        <button onClick={() => approveReport(String(r.id))} className="szx-btn-primary py-1 text-[11px] flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> {isAr ? "اعتماد وتجميد" : "Approve & Freeze"}
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-[#CBD5E1]">{String(r.qualitative_notes || "")}</p>
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-2 szx-elevated p-2.5 text-[11px]">
                    <div>Tasks Done: <strong>{mObj.tasksDone ?? 0}</strong></div>
                    <div>Hours: <strong>{mObj.hoursLogged ?? 0}h</strong></div>
                    <div>Leads: <strong>{mObj.totalLeads ?? 0}</strong></div>
                    <div>Qualified: <strong>{mObj.qualifiedLeads ?? 0}</strong></div>
                    <div>Won: <strong>{mObj.wonDeals ?? 0}</strong></div>
                    <div>Collected: <strong>{formatEgp(mObj.collectedEgp ?? 0, locale)}</strong></div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // 4. KNOWLEDGE BASE & ORIGINAL PRESERVED DOCUMENTS
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#38BDF8]" />
            <span>
              {activeSection === "documents"
                ? isAr ? "المستندات الأصلية المحفوظة" : "Preserved Source Documents"
                : isAr ? "قاعدة المعرفة الداخلية (Knowledge Base)" : "Company Knowledge Base"}
            </span>
          </h1>
        </div>
        {hasPerm(user, "knowledge.edit") && (
          <button onClick={() => setShowForm(!showForm)} className="szx-btn-primary text-xs flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> {isAr ? "صفحة معرفة جديدة" : "New Knowledge Page"}
          </button>
        )}
      </div>

      {/* Preserved Original Source Files */}
      <div className="szx-card p-4 space-y-2.5">
        <h2 className="text-sm font-bold text-[#38BDF8]">
          {isAr ? "ملفات المصدر الأصلية المحفوظة (/source_documents)" : "Preserved Original Source Documents (/source_documents)"}
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {knowledge.sourceDocuments.map((doc) => (
            <div key={doc.name} className="szx-elevated p-3 text-xs space-y-1">
              <div className="font-semibold truncate" dir="ltr">{doc.name}</div>
              <div className="text-[10px] text-[#64748B]">{Math.round(doc.sizeBytes / 1024)} KB • Ingested & Traceable</div>
            </div>
          ))}
        </div>
      </div>

      {showForm && (
        <form onSubmit={createKbPage} className="szx-card p-4 space-y-3">
          <input value={kbTitle} onChange={(e) => setKbTitle(e.target.value)} placeholder={isAr ? "عنوان الصفحة..." : "Page title..."} className="szx-input w-full" required />
          <textarea rows={4} value={kbContent} onChange={(e) => setKbContent(e.target.value)} placeholder={isAr ? "المحتوى والإجراءات..." : "SOP / Playbook content..."} className="szx-input w-full" required />
          <button type="submit" className="szx-btn-primary text-xs">{isAr ? "حفظ الصفحة" : "Publish Page"}</button>
        </form>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {knowledge.pages.map((p) => (
          <div key={String(p.id)} className="szx-card p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="px-2 py-0.5 rounded bg-[#172033] text-[#38BDF8] text-[10px]">{String(p.category)}</span>
              <span className="text-[10px] text-[#64748B]">{String(p.source_file || "")}</span>
            </div>
            <h3 className="text-sm font-bold">{String(p.title)}</h3>
            <p className="text-[#CBD5E1] whitespace-pre-wrap line-clamp-5 leading-relaxed">{String(p.content)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
