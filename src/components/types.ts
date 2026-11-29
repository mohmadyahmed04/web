import type { Permission } from "@/lib/auth/rbac";

export type Locale = "ar" | "en";

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  fullNameAr: string;
  jobTitle: string;
  jobTitleAr: string;
  departmentId: string | null;
  roles: string[];
  permissions: Permission[];
}

export type ModuleKey =
  | "executive"
  | "strategy"
  | "okrs"
  | "kpis"
  | "decisions"
  | "my-workspace"
  | "projects"
  | "tasks"
  | "calendar"
  | "communication"
  | "meetings"
  | "marketing"
  | "crm"
  | "leads"
  | "partners"
  | "content"
  | "experiments"
  | "products"
  | "knowledge"
  | "documents"
  | "finance"
  | "reports"
  | "employees"
  | "roles"
  | "data-quality"
  | "import"
  | "integrations"
  | "settings"
  | "audit";

export function formatEgp(val: number | null | undefined, locale: Locale = "ar"): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return "N/A";
  const formatted = new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-EG", {
    maximumFractionDigits: 0,
  }).format(val);
  return locale === "ar" ? `${formatted} ج.م` : `EGP ${formatted}`;
}

export function formatNum(val: number | null | undefined, suffix = ""): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return "N/A";
  return `${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(val)}${suffix}`;
}

export function hasPerm(user: SessionUser, perm: Permission): boolean {
  return user.permissions.includes(perm);
}
