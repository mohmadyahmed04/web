// SUB ZERO X OS — Zero-Trust, Default-Deny Role-Based & Attribute-Based Access Control
// Enforces Override §2-§6:
// - Default Deny unless explicitly granted
// - Separated permissions for debt_records, employee_compensation, product_cost_versions
// - Record-level scoping (crm.view_all vs crm.view_assigned)
// - Channel access strictly requires active channel_members membership for private channels (even CEO!)
// - No self-privilege escalation

export type RoleName =
  | "ceo"
  | "cmo"
  | "cto"
  | "department_manager"
  | "sales_manager"
  | "sales_rep"
  | "marketing_employee"
  | "finance_employee"
  | "production_manager"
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
  | "tasks.view_all"
  | "tasks.manage"
  | "crm.view"
  | "crm.view_all"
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
  | "finance.view_debt"
  | "finance.manage"
  | "finance.approve"
  | "hr.view_compensation"
  | "reports.view"
  | "reports.submit"
  | "reports.approve"
  | "reports.export"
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
    "tasks.view", "tasks.view_all", "tasks.manage",
    "crm.view", "crm.view_all", "crm.manage",
    "leads.manage", "partners.manage",
    "marketing.view", "marketing.manage",
    "content.manage", "experiments.manage",
    "products.view", "products.view_costs", "products.manage",
    "finance.view", "finance.view_debt", "finance.manage", "finance.approve",
    "hr.view_compensation",
    "reports.view", "reports.submit", "reports.approve", "reports.export",
    "decisions.view", "decisions.create", "decisions.approve",
    "knowledge.view", "knowledge.edit",
    "communication.use",
    "data_quality.view", "data_quality.manage",
    "import.manage", "admin.manage", "audit.view",
  ],
  cmo: [
    // CMO: marketing strategy, growth, CRM, approved marketing budgets.
    // STRICTLY DENIED: finance.view_debt (personal debts), hr.view_compensation, products.view_costs!
    "executive.view",
    "strategy.view", "strategy.edit",
    "okr.view", "okr.manage",
    "kpi.view", "kpi.manage",
    "tasks.view", "tasks.view_all", "tasks.manage",
    "crm.view", "crm.view_all", "crm.manage",
    "leads.manage", "partners.manage",
    "marketing.view", "marketing.manage",
    "content.manage", "experiments.manage",
    "products.view",
    "finance.view",
    "reports.view", "reports.submit", "reports.approve", "reports.export",
    "decisions.view", "decisions.create", "decisions.approve",
    "knowledge.view", "knowledge.edit",
    "communication.use",
    "data_quality.view", "data_quality.manage",
    "import.manage",
  ],
  cto: [
    // CTO: technical architecture, security, RBAC & user registration approvals, audit logs, imports.
    // Still does NOT automatically grant personal debt_records or employee_compensation.
    "executive.view",
    "strategy.view",
    "okr.view",
    "kpi.view",
    "tasks.view", "tasks.view_all", "tasks.manage",
    "products.view",
    "reports.view", "reports.submit",
    "decisions.view", "decisions.create",
    "knowledge.view", "knowledge.edit",
    "communication.use",
    "data_quality.view", "data_quality.manage",
    "import.manage",
    "admin.manage",
    "audit.view",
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
    // Sales Manager: full CRM visibility, NO manufacturing costs unless separately granted
    "strategy.view",
    "okr.view", "okr.manage",
    "kpi.view",
    "tasks.view", "tasks.manage",
    "crm.view", "crm.view_all", "crm.manage",
    "leads.manage", "partners.manage",
    "products.view",
    "reports.view", "reports.submit", "reports.approve",
    "decisions.view", "decisions.create",
    "knowledge.view", "knowledge.edit",
    "communication.use",
  ],
  sales_rep: [
    // Sales Rep: record-level scoped to OWN assigned opportunities only (NO crm.view_all, NO products.view_costs)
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
    // Finance: budgets, expenses, debt_records, product costs, approvals. NO unrelated private conversations.
    "strategy.view",
    "okr.view",
    "kpi.view", "kpi.manage",
    "tasks.view", "tasks.manage",
    "crm.view", "crm.view_all",
    "products.view", "products.view_costs",
    "finance.view", "finance.view_debt", "finance.manage", "finance.approve",
    "reports.view", "reports.submit", "reports.approve", "reports.export",
    "decisions.view", "decisions.create",
    "knowledge.view",
    "communication.use",
    "data_quality.view", "data_quality.manage",
  ],
  production_manager: [
    // Production: specs, capacity, orders, deliveries. NO profits, unrelated customers, or finance.
    "strategy.view",
    "okr.view",
    "tasks.view", "tasks.manage",
    "products.view", "products.manage",
    "reports.view", "reports.submit",
    "knowledge.view",
    "communication.use",
  ],
  general_employee: [
    // Employee: own workspace, assigned tasks, permitted docs, authorized channels. NO CRM, NO Finance, NO HR comp.
    "strategy.view",
    "okr.view",
    "tasks.view", "tasks.manage",
    "products.view",
    "reports.view", "reports.submit",
    "knowledge.view",
    "communication.use",
  ],
  admin: [
    // System Administrator: technical & identity management ONLY.
    // STRICTLY DENIED: finance.view, finance.view_debt, products.view_costs, hr.view_compensation, crm.view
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

/**
 * Override §4 & §9: Private channels require explicit active channel_members membership.
 * Even CEO cannot read a private channel they are not explicitly a member of!
 */
export function canAccessChannel(
  isPrivate: boolean,
  isExplicitMember: boolean
): boolean {
  if (!isPrivate) return true;
  return isExplicitMember;
}

/**
 * Override §4: No user may modify their own roles or approve their own privilege escalation.
 */
export function canModifyUserRole(actorId: string, targetEmployeeId: string, actorRoles: string[]): boolean {
  if (actorId === targetEmployeeId) return false;
  return hasPermission(actorRoles, "admin.manage");
}
