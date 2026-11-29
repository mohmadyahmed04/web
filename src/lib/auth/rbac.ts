// SUB ZERO X OS — Role-Based Access Control (RBAC)
// Enforced on both backend API routes and frontend navigation/UI.

export type RoleName =
  | "ceo"
  | "cmo"
  | "department_manager"
  | "sales_manager"
  | "sales_rep"
  | "marketing_employee"
  | "finance_employee"
  | "general_employee"
  | "admin";

export type Permission =
  | "executive.view"
  | "strategy.view"
  | "strategy.edit"
  | "strategy.approve"
  | "okr.view"
  | "okr.manage"
  | "kpi.view"
  | "kpi.manage"
  | "tasks.view"
  | "tasks.manage"
  | "crm.view"
  | "crm.manage"
  | "leads.manage"
  | "partners.manage"
  | "marketing.view"
  | "marketing.manage"
  | "content.manage"
  | "experiments.manage"
  | "products.view"
  | "products.view_costs"
  | "products.manage"
  | "finance.view"
  | "finance.manage"
  | "finance.approve"
  | "reports.view"
  | "reports.submit"
  | "reports.approve"
  | "decisions.view"
  | "decisions.create"
  | "decisions.approve"
  | "knowledge.view"
  | "knowledge.edit"
  | "communication.use"
  | "data_quality.view"
  | "data_quality.manage"
  | "import.manage"
  | "admin.manage"
  | "audit.view";

export const ROLE_PERMISSIONS: Record<RoleName, Permission[]> = {
  ceo: [
    "executive.view",
    "strategy.view", "strategy.edit", "strategy.approve",
    "okr.view", "okr.manage",
    "kpi.view", "kpi.manage",
    "tasks.view", "tasks.manage",
    "crm.view", "crm.manage",
    "leads.manage", "partners.manage",
    "marketing.view", "marketing.manage",
    "content.manage", "experiments.manage",
    "products.view", "products.view_costs", "products.manage",
    "finance.view", "finance.manage", "finance.approve",
    "reports.view", "reports.submit", "reports.approve",
    "decisions.view", "decisions.create", "decisions.approve",
    "knowledge.view", "knowledge.edit",
    "communication.use",
    "data_quality.view", "data_quality.manage",
    "import.manage", "admin.manage", "audit.view",
  ],
  cmo: [
    "executive.view",
    "strategy.view", "strategy.edit",
    "okr.view", "okr.manage",
    "kpi.view", "kpi.manage",
    "tasks.view", "tasks.manage",
    "crm.view", "crm.manage",
    "leads.manage", "partners.manage",
    "marketing.view", "marketing.manage",
    "content.manage", "experiments.manage",
    "products.view",
    "finance.view",
    "reports.view", "reports.submit", "reports.approve",
    "decisions.view", "decisions.create", "decisions.approve",
    "knowledge.view", "knowledge.edit",
    "communication.use",
    "data_quality.view", "data_quality.manage",
    "import.manage",
  ],
  department_manager: [
    "strategy.view",
    "okr.view", "okr.manage",
    "kpi.view",
    "tasks.view", "tasks.manage",
    "products.view",
    "reports.view", "reports.submit", "reports.approve",
    "decisions.view", "decisions.create",
    "knowledge.view", "knowledge.edit",
    "communication.use",
  ],
  sales_manager: [
    "strategy.view",
    "okr.view", "okr.manage",
    "kpi.view",
    "tasks.view", "tasks.manage",
    "crm.view", "crm.manage",
    "leads.manage", "partners.manage",
    "products.view",
    "reports.view", "reports.submit", "reports.approve",
    "decisions.view", "decisions.create",
    "knowledge.view", "knowledge.edit",
    "communication.use",
  ],
  sales_rep: [
    "strategy.view",
    "okr.view",
    "tasks.view", "tasks.manage",
    "crm.view", "crm.manage",
    "leads.manage",
    "products.view",
    "reports.view", "reports.submit",
    "knowledge.view",
    "communication.use",
  ],
  marketing_employee: [
    "strategy.view",
    "okr.view",
    "kpi.view",
    "tasks.view", "tasks.manage",
    "crm.view",
    "leads.manage",
    "marketing.view", "marketing.manage",
    "content.manage", "experiments.manage",
    "products.view",
    "reports.view", "reports.submit",
    "knowledge.view", "knowledge.edit",
    "communication.use",
  ],
  finance_employee: [
    "strategy.view",
    "okr.view",
    "kpi.view", "kpi.manage",
    "tasks.view", "tasks.manage",
    "crm.view",
    "products.view", "products.view_costs",
    "finance.view", "finance.manage", "finance.approve",
    "reports.view", "reports.submit", "reports.approve",
    "decisions.view", "decisions.create",
    "knowledge.view",
    "communication.use",
    "data_quality.view", "data_quality.manage",
  ],
  general_employee: [
    "strategy.view",
    "okr.view",
    "tasks.view", "tasks.manage",
    "products.view",
    "reports.view", "reports.submit",
    "knowledge.view",
    "communication.use",
  ],
  admin: [
    // Administrator: technical & permission management WITHOUT automatic access to sensitive financials/costs
    "strategy.view",
    "tasks.view",
    "knowledge.view", "knowledge.edit",
    "communication.use",
    "data_quality.view", "data_quality.manage",
    "import.manage",
    "admin.manage",
    "audit.view",
  ],
};

export function getEffectivePermissions(roles: string[]): Set<Permission> {
  const perms = new Set<Permission>();
  for (const r of roles) {
    const list = ROLE_PERMISSIONS[r as RoleName];
    if (list) {
      for (const p of list) perms.add(p);
    }
  }
  return perms;
}

export function hasPermission(roles: string[], permission: Permission): boolean {
  return getEffectivePermissions(roles).has(permission);
}

export function canAccessChannel(roles: string[], allowedRoles: string[]): boolean {
  if (!allowedRoles || allowedRoles.length === 0) return true;
  if (roles.includes("ceo")) return true;
  return roles.some((r) => allowedRoles.includes(r));
}
