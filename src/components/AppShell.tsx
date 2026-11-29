"use client";

import React, { useEffect, useState } from "react";
import {
  Snowflake,
  LayoutDashboard,
  Compass,
  Target,
  BarChart3,
  Gavel,
  UserCheck,
  FolderKanban,
  CheckSquare,
  Calendar,
  MessageSquare,
  Video,
  Megaphone,
  Briefcase,
  UserPlus,
  Handshake,
  Clapperboard,
  Beaker,
  Package,
  BookOpen,
  FileArchive,
  Wallet,
  FileText,
  Users,
  Shield,
  DatabaseZap,
  Upload,
  Plug,
  Settings,
  ScrollText,
  Search,
  Sun,
  Moon,
  Languages,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import type { Permission } from "@/lib/auth/rbac";
import { hasPerm, type Locale, type ModuleKey, type SessionUser } from "./types";
import { ExecutiveModule } from "./modules/ExecutiveModule";
import { StrategyModule } from "./modules/StrategyModule";
import { OkrModule } from "./modules/OkrModule";
import { OperationsModule } from "./modules/OperationsModule";
import { CrmModule } from "./modules/CrmModule";
import { MarketingModule } from "./modules/MarketingModule";
import { KpiSimulatorModule } from "./modules/KpiSimulatorModule";
import { ResourcesModule } from "./modules/ResourcesModule";
import { GovernanceModule } from "./modules/GovernanceModule";

interface NavItem {
  key: ModuleKey;
  labelEn: string;
  labelAr: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: Permission;
}

interface NavGroup {
  groupEn: string;
  groupAr: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    groupEn: "EXECUTIVE",
    groupAr: "الإدارة التنفيذية",
    items: [
      { key: "executive", labelEn: "Executive Command Center", labelAr: "مركز القيادة التنفيذية", icon: LayoutDashboard, permission: "executive.view" },
      { key: "strategy", labelEn: "Company Strategy", labelAr: "استراتيجية الشركة", icon: Compass, permission: "strategy.view" },
      { key: "okrs", labelEn: "Objectives & OKRs", labelAr: "الأهداف والنتائج (OKRs)", icon: Target, permission: "okr.view" },
      { key: "kpis", labelEn: "KPI Center & Simulator", labelAr: "مركز المؤشرات والمحاكي", icon: BarChart3, permission: "kpi.view" },
      { key: "decisions", labelEn: "Decision Center", labelAr: "مركز القرارات", icon: Gavel, permission: "decisions.view" },
    ],
  },
  {
    groupEn: "OPERATIONS",
    groupAr: "العمليات والتنفيذ",
    items: [
      { key: "my-workspace", labelEn: "My Workspace", labelAr: "مساحة عملي اليومية", icon: UserCheck },
      { key: "projects", labelEn: "Projects (90-Day)", labelAr: "المشاريع (خطة 90 يوماً)", icon: FolderKanban, permission: "tasks.view" },
      { key: "tasks", labelEn: "Tasks", labelAr: "المهام والتنفيذ", icon: CheckSquare, permission: "tasks.view" },
      { key: "calendar", labelEn: "Calendar", labelAr: "التقويم", icon: Calendar, permission: "tasks.view" },
      { key: "communication", labelEn: "Team Communication", labelAr: "التواصل الداخلي (Slack)", icon: MessageSquare, permission: "communication.use" },
      { key: "meetings", labelEn: "Meetings", labelAr: "الاجتماعات", icon: Video, permission: "tasks.view" },
    ],
  },
  {
    groupEn: "GROWTH",
    groupAr: "النمو والمبيعات",
    items: [
      { key: "marketing", labelEn: "Marketing Command Center", labelAr: "مركز قيادة التسويق", icon: Megaphone, permission: "marketing.view" },
      { key: "crm", labelEn: "Sales CRM", labelAr: "نظام المبيعات (CRM)", icon: Briefcase, permission: "crm.view" },
      { key: "leads", labelEn: "Lead Generation", labelAr: "توليد الفرص (Leads)", icon: UserPlus, permission: "crm.view" },
      { key: "partners", labelEn: "Distribution & Partnerships", labelAr: "التوزيع والشراكات", icon: Handshake, permission: "crm.view" },
      { key: "content", labelEn: "Content Studio", labelAr: "استوديو المحتوى", icon: Clapperboard, permission: "marketing.view" },
      { key: "experiments", labelEn: "Marketing Experiments", labelAr: "مختبر التجارب (ICE)", icon: Beaker, permission: "marketing.view" },
    ],
  },
  {
    groupEn: "RESOURCES",
    groupAr: "الموارد والتقارير",
    items: [
      { key: "products", labelEn: "Product Catalog", labelAr: "كتالوج المنتجات", icon: Package, permission: "products.view" },
      { key: "knowledge", labelEn: "Knowledge Base", labelAr: "قاعدة المعرفة", icon: BookOpen, permission: "knowledge.view" },
      { key: "documents", labelEn: "Documents", labelAr: "المستندات الأصلية", icon: FileArchive, permission: "knowledge.view" },
      { key: "finance", labelEn: "Financial Management", labelAr: "الإدارة المالية", icon: Wallet, permission: "finance.view" },
      { key: "reports", labelEn: "Reports", labelAr: "التقارير المجمعة", icon: FileText, permission: "reports.view" },
    ],
  },
  {
    groupEn: "ADMINISTRATION",
    groupAr: "الإدارة والحوكمة",
    items: [
      { key: "employees", labelEn: "Employees & Departments", labelAr: "الموظفون والأقسام", icon: Users },
      { key: "roles", labelEn: "Roles & Permissions", labelAr: "الأدوار والصلاحيات", icon: Shield, permission: "admin.manage" },
      { key: "data-quality", labelEn: "Data Quality Center", labelAr: "مركز جودة البيانات", icon: DatabaseZap, permission: "data_quality.view" },
      { key: "import", labelEn: "Import Center", labelAr: "مركز الاستيراد", icon: Upload, permission: "import.manage" },
      { key: "integrations", labelEn: "Integrations", labelAr: "التكاملات (Phase 2)", icon: Plug },
      { key: "settings", labelEn: "Settings", labelAr: "الإعدادات", icon: Settings },
      { key: "audit", labelEn: "Audit Logs", labelAr: "سجل التدقيق", icon: ScrollText, permission: "audit.view" },
    ],
  },
];

export function AppShell({ user, onLogout }: { user: SessionUser; onLogout: () => void }) {
  const defaultModule: ModuleKey = hasPerm(user, "executive.view")
    ? "executive"
    : "my-workspace";

  const [active, setActive] = useState<ModuleKey>(defaultModule);
  const [collapsed, setCollapsed] = useState(false);
  const [locale, setLocale] = useState<Locale>("ar");
  const [dark, setDark] = useState(true);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const [searchResults, setSearchResults] = useState<Array<{ type: string; id: string; title: string; subtitle: string; section: string }>>([]);

  const isAr = locale === "ar";

  useEffect(() => {
    document.documentElement.dir = isAr ? "rtl" : "ltr";
    document.documentElement.lang = locale;
  }, [isAr, locale]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  // Global Cmd/Ctrl + K Shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((o) => !o);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!searchQ.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      const r = await fetch(`/api/search?q=${encodeURIComponent(searchQ)}`);
      if (r.ok) {
        const j = await r.json();
        setSearchResults(j.results || []);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQ]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    onLogout();
  }

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Collapsible Enterprise Sidebar */}
      <aside
        className={`${
          collapsed ? "w-16" : "w-64"
        } shrink-0 border-l border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col transition-all duration-200 h-screen sticky top-0`}
      >
        <div className="p-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-lg bg-[#38BDF8]/15 border border-[#38BDF8]/40 flex items-center justify-center text-[#38BDF8] shrink-0">
              <Snowflake className="w-4 h-4" />
            </div>
            {!collapsed && (
              <div className="truncate">
                <div className="text-sm font-bold tracking-tight">SUB ZERO X OS</div>
                <div className="text-[10px] text-[#38BDF8]">From Strategy to Execution</div>
              </div>
            )}
          </div>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] cursor-pointer"
            title="Toggle Sidebar"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-2.5 space-y-4">
          {NAV_GROUPS.map((grp) => {
            const visibleItems = grp.items.filter((i) => !i.permission || hasPerm(user, i.permission));
            if (visibleItems.length === 0) return null;
            return (
              <div key={grp.groupEn} className="space-y-1">
                {!collapsed && (
                  <div className="px-2 text-[10px] font-bold tracking-wider uppercase text-[var(--text-muted)]">
                    {isAr ? grp.groupAr : grp.groupEn}
                  </div>
                )}
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = active === item.key;
                  return (
                    <button
                      key={item.key}
                      onClick={() => setActive(item.key)}
                      title={isAr ? item.labelAr : item.labelEn}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-medium transition cursor-pointer ${
                        isActive
                          ? "bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/30"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {!collapsed && <span className="truncate">{isAr ? item.labelAr : item.labelEn}</span>}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
          {!collapsed && (
            <div className="truncate">
              <div className="text-xs font-semibold truncate">{isAr ? user.fullNameAr : user.fullName}</div>
              <div className="text-[10px] text-[var(--text-muted)] truncate">{user.roles.join(", ")}</div>
            </div>
          )}
          <button
            onClick={handleLogout}
            title={isAr ? "تسجيل الخروج" : "Sign Out"}
            className="p-1.5 rounded hover:bg-[#EF4444]/15 text-[#EF4444] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Command Bar */}
        <header className="h-14 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 flex items-center justify-between gap-3 sticky top-0 z-20">
          <button
            onClick={() => setCmdOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-muted)] hover:border-[#38BDF8]/50 transition w-64 sm:w-80 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="flex-1 text-right truncate">
              {isAr ? "بحث شامل وإجراءات سريعة..." : "Global search & quick actions..."}
            </span>
            <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-canvas)] border border-[var(--border-subtle)]" dir="ltr">
              ⌘K
            </kbd>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setLocale(isAr ? "en" : "ar")}
              className="szx-btn-ghost py-1.5 px-2.5 text-xs flex items-center gap-1.5"
              title="Switch RTL / LTR Language"
            >
              <Languages className="w-3.5 h-3.5" />
              <span>{isAr ? "EN" : "عربي"}</span>
            </button>
            <button
              onClick={() => setDark(!dark)}
              className="szx-btn-ghost p-1.5"
              title="Toggle Dark / Light Mode"
            >
              {dark ? <Sun className="w-4 h-4 text-[#F59E0B]" /> : <Moon className="w-4 h-4 text-[#38BDF8]" />}
            </button>
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 p-4 md:p-6 max-w-[1600px] w-full mx-auto">
          {active === "executive" && <ExecutiveModule user={user} locale={locale} onNavigate={setActive} />}
          {active === "strategy" && <StrategyModule user={user} locale={locale} />}
          {active === "okrs" && <OkrModule user={user} locale={locale} />}
          {active === "kpis" && <KpiSimulatorModule user={user} locale={locale} />}
          {(active === "my-workspace" || active === "projects" || active === "tasks" || active === "calendar" || active === "meetings") && (
            <OperationsModule user={user} locale={locale} activeSection={active} />
          )}
          {(active === "crm" || active === "leads" || active === "partners") && (
            <CrmModule user={user} locale={locale} activeSection={active} />
          )}
          {(active === "marketing" || active === "content" || active === "experiments") && (
            <MarketingModule user={user} locale={locale} activeSection={active} />
          )}
          {(active === "finance" || active === "products" || active === "knowledge" || active === "documents" || active === "reports") && (
            <ResourcesModule user={user} locale={locale} activeSection={active} />
          )}
          {(active === "decisions" || active === "communication" || active === "employees" || active === "roles" || active === "data-quality" || active === "import" || active === "integrations" || active === "settings" || active === "audit") && (
            <GovernanceModule user={user} locale={locale} activeSection={active} />
          )}
        </main>
      </div>

      {/* Global Search & Quick Actions Command Palette (Ctrl/Cmd + K) */}
      {cmdOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start justify-center pt-20 p-4">
          <div className="w-full max-w-xl szx-card overflow-hidden shadow-2xl">
            <div className="p-3 border-b border-[var(--border-subtle)] flex items-center gap-2">
              <Search className="w-4 h-4 text-[#38BDF8]" />
              <input
                autoFocus
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder={isAr ? "ابحث في المهام، الـ CRM، المنتجات، القرارات، المعرفة..." : "Search tasks, CRM, products, decisions, knowledge..."}
                className="flex-1 bg-transparent outline-none text-sm"
              />
              <button onClick={() => setCmdOpen(false)} className="p-1 text-[var(--text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-3 space-y-3">
              {searchResults.length > 0 ? (
                <div className="space-y-1">
                  {searchResults.map((res) => (
                    <button
                      key={`${res.type}-${res.id}`}
                      onClick={() => {
                        setActive(res.section as ModuleKey);
                        setCmdOpen(false);
                      }}
                      className="w-full text-right p-2 rounded hover:bg-[var(--bg-elevated)] flex items-center justify-between text-xs cursor-pointer"
                    >
                      <span className="font-medium">{res.title}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-[#38BDF8]/15 text-[#38BDF8]">{res.type}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div>
                  <div className="text-[10px] font-bold uppercase text-[var(--text-muted)] mb-2">
                    {isAr ? "إجراءات سريعة" : "Quick Actions"}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {[
                      { label: isAr ? "+ إنشاء مهمة" : "+ Create Task", target: "tasks" as ModuleKey },
                      { label: isAr ? "+ إضافة عميل B2B" : "+ Add B2B Lead", target: "crm" as ModuleKey },
                      { label: isAr ? "+ إنشاء هدف OKR" : "+ Create Objective", target: "okrs" as ModuleKey },
                      { label: isAr ? "+ إرسال تقرير" : "+ Submit Report", target: "reports" as ModuleKey },
                      { label: isAr ? "+ تجربة تسويقية" : "+ New Experiment", target: "experiments" as ModuleKey },
                      { label: isAr ? "+ تسجيل قرار إداري" : "+ Record Decision", target: "decisions" as ModuleKey },
                    ].map((qa) => (
                      <button
                        key={qa.label}
                        onClick={() => {
                          setActive(qa.target);
                          setCmdOpen(false);
                        }}
                        className="szx-elevated p-2.5 text-right hover:border-[#38BDF8]/50 cursor-pointer"
                      >
                        {qa.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
