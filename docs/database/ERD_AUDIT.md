# SUB ZERO X OS — Database Integrity Audit & Relationship Catalog

## 1. Normalization & Separation Audit (Override §1)

| Domain | Tables Implemented | Sensitive / Versioned Separation | Deletion Policy | Org Isolation |
|--------|--------------------|----------------------------------|-----------------|---------------|
| **A. Identity & RBAC** | `organizations`, `departments`, `employees`, `organization_memberships`, `roles`, `employee_roles`, `permission_change_history`, `audit_logs` | `employee_compensation` separated from `employees`; self-escalation blocked by DB `CHECK (actor_id <> target_employee_id)` | `RESTRICT` (preserve historical records on offboarding) | `organization_id` + `RESTRICTIVE` RLS |
| **B. Strategy & OKRs** | `strategies`, `strategy_versions`, `strategic_pillars`, `objectives`, `key_results`, `kpi_definitions`, `historical_metrics`, `root_causes`, `competitors`, `risks` | `strategy_versions` preserves immutable history; targets strictly separated from actuals (`null` when missing) | `RESTRICT` | `organization_id` |
| **C. Projects & Tasks** | `projects`, `tasks`, `task_dependencies`, `time_entries`, `meetings` | Circular dependencies prevented via DFS (`wouldCreateCircularDependency`); evidence required for `done` | `SET NULL` / `RESTRICT` | `organization_id` |
| **D. CRM & Sales** | `accounts`, `opportunities`, `opportunity_stage_history`, `sales_activities`, `partners` | Account, Opportunity, Invoice, and Payment Allocation modeled as distinct entities; `sales_stage`, `commercial_status`, `payment_status`, `delivery_status`, `after_sales_status` independent | `RESTRICT` | Owner-scoped (`owner_id`) for `sales_rep` |
| **E. Products & Orders** | `products`, `product_price_versions`, `product_cost_versions`, `invoices`, `payment_allocations` | `product_cost_versions` (BOM & min price) strictly isolated from `products`; historical selling prices immutable | `RESTRICT` | `organization_id` + `RESTRICTIVE` RLS |
| **F. Finance** | `expenses`, `debt_records`, `invoices`, `payment_allocations` | `debt_records` (`7,000 EGP`) strictly isolated from marketing `expenses` (`8,269 EGP`) with `CHECK (is_marketing_expense = 0)`; integer piaster math prevents float drift | `RESTRICT` | `organization_id` + `RESTRICTIVE` RLS |
| **G. Marketing & Content** | `marketing_channels`, `content_items`, `experiments` | Manual verified metrics only; ICE score computed centrally | `RESTRICT` | Org-scoped |
| **I–K. Comm, Reports & DQ** | `channels`, `channel_members`, `messages`, `knowledge_pages`, `reports`, `report_snapshots`, `decisions`, `data_quality_issues`, `import_jobs` | `channel_members` enforces private channel membership even for CEO; `report_snapshots` freezes approved reports | `RESTRICT` / Immutable | Active membership + `audit_logs` |

## 2. Source Reconciliation Summary (All 4 Files / 20 Worksheets)
- `SUB_ZERO_X_KPI_Dashboard.xlsx` (8 sheets): 88 KPIs, 12 historical periods, 3 forecast scenarios, Budget Audit (`16,000` budget, `8,269` marketing spend, `7,000` isolated personal debt, `null` confirmed cash).
- `SUB_ZERO_X_CRM.xlsx` (5 sheets): `HIST-001` (`أثماري`, Invoice `2611111`, `21,450 EGP`, `4,600 EGP` observed at registration, `16,850 EGP` unverified balance, `Unknown` source) imported strictly once.
- `SUB_ZERO_X_90_Day_Execution.xlsx` (7 sheets): 13-week roadmap, 30-day content plan, 15 experiments, 18 channels, 15 root causes, 8 competitors.
- `SUB_ZERO_X_Master_Plan.docx`: 24 strategy sections, Vision/Mission approval drafts, 6 pillars, First 10 Decisions, Risk Register.
