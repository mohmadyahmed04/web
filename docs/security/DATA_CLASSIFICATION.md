# SUB ZERO X OS — Data Classification & Field Access Matrix

## 1. Data Classification Tiers

| Classification | Description | Examples | Access Policy |
|----------------|-------------|----------|---------------|
| **RESTRICTED — Financial / Debt** | Personal debts, cash ledger, BOM manufacturing costs, min authorized prices | `debt_records`, `product_cost_versions`, `organizations.confirmed_available_cash_egp` | Explicitly authorized CEO & Finance ONLY (`finance.view_debt`, `products.view_costs`). **CMO, Sales, Admin DENIED.** |
| **RESTRICTED — HR / Compensation** | Salaries, employment contracts, private employee details | `employee_compensation` | CEO ONLY (`hr.view_compensation`). **All other roles DENIED.** |
| **CONFIDENTIAL — Commercial** | Sales CRM pipeline, quotations, invoices, marketing budgets | `opportunities`, `invoices`, `expenses` | Scoped by role (`crm.view_all` vs Sales Rep `owner_id` isolation; `finance.view`). **General Employee & Admin DENIED.** |
| **PRIVATE — Communications** | Private department/executive channels & DMs | `channels (is_private=1)`, `messages` | Strict active `channel_members` membership ONLY. **No automatic bypass for CEO or Admin.** |
| **INTERNAL — Operational** | Approved strategies, OKRs, projects, tasks, product catalog (non-cost), public KB | `strategies`, `objectives`, `projects`, `tasks`, `products`, `knowledge_pages` | Active organization members with module permission + record-level task ownership for non-managers. |
| **IMMUTABLE — Audit & Snapshots** | Security audit logs, approved report snapshots, permission change history | `audit_logs`, `report_snapshots`, `permission_change_history` | Append-only. **UPDATE and DELETE denied for all roles.** |
