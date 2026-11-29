# SUB ZERO X OS — Database Schema & ERD

## 1. Entity Relationship Overview

```mermaid
erDiagram
    organizations ||--o{ departments : has
    organizations ||--o{ employees : employs
    employees ||--o{ employee_roles : assigned
    roles ||--o{ employee_roles : maps
    roles ||--o{ role_permissions : grants

    strategic_pillars ||--o{ objectives : aligns
    objectives ||--o{ key_results : measured_by
    objectives ||--o{ projects : executed_by
    projects ||--o{ tasks : contains
    employees ||--o{ tasks : owns
    tasks ||--o{ time_entries : logs

    kpi_definitions ||--o{ kpi_measurements : tracks
    accounts ||--o{ opportunities : has
    partners ||--o{ opportunities : refers
    products ||--o{ quotations : quoted_in
    opportunities ||--o{ quotations : generates
    opportunities ||--o{ payments : collects
    opportunities ||--o{ sales_activities : logs

    channels ||--o{ messages : contains
    budgets ||--o{ expenses : tracks
    reports ||--o{ report_snapshots : freezes
    decisions ||--o{ tasks : spawns
```

## 2. Core Normalized Tables

All tables include `id`, `created_at`, `updated_at`, and where applicable `source_file`, `source_sheet`, `source_row`, and `data_classification` (`actual | target | forecast | assumption | historical | unverified`).

1. **Identity & RBAC:** `organizations`, `departments`, `employees`, `roles`, `employee_roles`, `sessions`, `audit_logs`
2. **Strategy & OKRs:** `strategies`, `strategy_versions`, `strategic_pillars`, `objectives`, `key_results`, `root_causes`, `competitors`, `risks`
3. **Execution:** `projects`, `tasks`, `time_entries`, `meetings`
4. **Communication:** `channels`, `channel_members`, `messages`
5. **Growth & CRM:** `accounts`, `opportunities`, `sales_activities`, `quotations`, `payments`, `leads`, `partners`, `products`
6. **Marketing & Content:** `marketing_channels`, `content_items`, `experiments`
7. **BI & Finance:** `kpi_definitions`, `kpi_measurements`, `historical_metrics`, `budgets`, `expenses`, `financial_commitments`
8. **Knowledge, Reporting & Governance:** `knowledge_pages`, `reports`, `report_snapshots`, `decisions`, `data_quality_issues`, `import_jobs`, `integration_configs`

## 3. Migration Files

- **Supabase PostgreSQL:** `supabase/migrations/001_initial_schema.sql` and `supabase/migrations/002_rls_policies.sql`
- **Local Phase 1 SQLite:** `src/lib/db/schema.ts` and `src/lib/db/seed.ts` (auto-migrated and seeded on boot)
