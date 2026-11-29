# SUB ZERO X OS — Role-Based Access Control (RBAC) & Permissions Matrix

Permissions are enforced on **both** the Next.js API backend (`src/lib/auth/rbac.ts`) and UI navigation/components. Employees may hold multiple roles; effective permissions are the union of their assigned roles.

## 1. Roles

| Role Key | Display Name | Scope Summary |
|----------|--------------|---------------|
| `ceo` | CEO / المدير التنفيذي | Full strategic, operational, financial, approval, and executive access |
| `cmo` | CMO / مدير التسويق والنمو | Marketing, growth, CRM visibility, content, experiments, team objectives, marketing budget |
| `department_manager` | Department Manager / مدير قسم | Department objectives, projects, tasks, team reports |
| `sales_manager` | Sales Manager / مدير المبيعات | Full CRM, lead gen, partnerships, quotations, product selling prices |
| `sales_rep` | Sales Representative / مسؤول مبيعات | Assigned CRM accounts, leads, activities, quotations (no manufacturing costs) |
| `marketing_employee` | Marketing Employee / مسؤول تسويق | Content studio, experiments, lead gen, marketing tasks, marketing channels |
| `finance_employee` | Finance Employee / مسؤول مالية | Financial management, budgets, expenses, receivables, product costs, approvals |
| `general_employee` | General Employee / موظف | My Workspace, assigned objectives/tasks, authorized channels, public KB, own reports |
| `admin` | System Administrator / مدير النظام | Users, roles, import center, integrations, settings, audit logs (NO automatic access to sensitive financials or product manufacturing costs unless explicitly granted) |

## 2. Permission Matrix

| Permission | CEO | CMO | Dept Mgr | Sales Mgr | Sales Rep | Mktg Emp | Finance | Employee | Admin |
|------------|-----|-----|----------|-----------|-----------|----------|---------|----------|-------|
| `executive.view` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `strategy.edit` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `strategy.approve` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `okr.manage` | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `tasks.manage` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| `crm.view` | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| `crm.manage` | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| `marketing.manage` | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ |
| `finance.view` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ |
| `finance.approve` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ |
| `product.view_costs` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ |
| `decisions.approve` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `reports.approve` | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ | ❌ |
| `admin.manage` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| `data_quality.manage` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ✅ |
