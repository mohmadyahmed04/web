# SUB ZERO X OS — Strategic Business Operating System

> **From Strategy to Execution.**  
> Central daily operating environment for **SUB ZERO X** (Commercial Refrigeration Manufacturing — Egypt, B2B).

---

## Quick Start (Zero External API Keys Required)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). On first run, the local relational database (`data/subzerox.db`) is automatically created, migrated, and seeded with all real operational records ingested from `/source_documents/`:
- `SUB_ZERO_X_Master_Plan.docx` (24 strategy sections, Vision/Mission approval drafts, risk register, Stop/Start/Continue)
- `SUB_ZERO_X_KPI_Dashboard.xlsx` (88 KPIs across 7 categories, 12 historical metrics, forecast assumptions, budget audit)
- `SUB_ZERO_X_CRM.xlsx` (13-stage CRM, 6-factor lead scoring, historical `HIST-001` أثماري transaction)
- `SUB_ZERO_X_90_Day_Execution.xlsx` (13-week 3-phase roadmap, 30-day content plan, 15 ICE-ranked experiments, 18 channels, 15 root causes, 8 competitors)

### Leadership Accounts & Gmail Approval Workflow (Initial Password: `SubZeroX@2026`)

| Role | Name | Email |
|------|------|-------|
| **CEO** (Full Permissions) | Mostafa Halel (`مصطفى هليل`) | `mostafa.halel@subzerox.eg` |
| **CMO & CTO** (Marketing, Growth, Tech & Approvals) | Ahmed Mohamady (`أحمد محمدي`) | `ahmed.mohamady@subzerox.eg` |

- Any new team member can register with their **`@gmail.com`** address from the Login screen (`تسجيل جديد بالـ Gmail`).
- Pending accounts remain **blocked (`403`)** until **Mostafa Halel (CEO)** or **Ahmed Mohamady (CMO & CTO)** approves them and assigns a role under **Employees & Departments**.
- Verify your live Vercel ↔ Supabase connection anytime at `/api/health/supabase` (or under **Settings**).

---

## Production Supabase PostgreSQL Deployment

Complete normalized PostgreSQL migrations and Row-Level Security (RLS) policies are provided in:
- `supabase/migrations/001_initial_schema.sql`
- `supabase/migrations/002_rls_policies.sql`

Configure `.env.local` using `.env.example` when deploying against a live Supabase project. Never commit production credentials or expose `SUPABASE_SERVICE_ROLE_KEY` on the client.

---

## Documentation

- [Product Requirements](docs/PRODUCT_REQUIREMENTS.md)
- [Technical Architecture](docs/ARCHITECTURE.md)
- [Database Schema & ERD](docs/DATABASE_SCHEMA.md)
- [Source-to-Database Mapping](docs/DATA_MAPPING.md)
- [KPI & Business Formulas](docs/KPI_FORMULAS.md)
- [RBAC Permissions Matrix](docs/PERMISSIONS_MATRIX.md)
- [Implementation Plan & Checklist](docs/IMPLEMENTATION_PLAN.md)
- [Phase 2 Integration Roadmap](docs/INTEGRATION_ROADMAP.md)

---

## Verification & Quality Assurance

```bash
npm run test        # Run unit tests (KPI engine, CRM scoring, Revenue simulator, RBAC)
npm run typecheck   # TypeScript strict verification
npm run lint        # ESLint verification
npm run build       # Production Next.js build
```
