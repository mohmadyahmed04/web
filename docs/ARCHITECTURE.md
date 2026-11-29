# SUB ZERO X OS — Technical Architecture

## 1. Architectural Pattern: Modular Monolith

SUB ZERO X OS is architected as a **domain-driven modular monolith** built on Next.js App Router (TypeScript), designed for operational reliability in Phase 1 and clean horizontal extensibility in Phase 2.

```
┌──────────────────────────────────────────────────────────────────────┐
│                        Presentation Layer                            │
│  Next.js App Router (Arabic RTL / English LTR, Dark & Light Modes)   │
│  Tailwind CSS • Lucide Icons • Recharts • Command Palette (Cmd+K)    │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ HTTPS / JSON
┌───────────────────────────────▼──────────────────────────────────────┐
│                     API & Security Layer                             │
│  Next.js Route Handlers (/api/*)                                     │
│  • HttpOnly Signed Session Cookie Authentication (bcrypt + HMAC)     │
│  • Server-Side RBAC Enforcement (requirePermission / canAccess)      │
│  • Zod Request Validation                                            │
│  • Automatic Audit Logging on Every Mutation                         │
└───────────────────────────────┬──────────────────────────────────────┘
                                │
┌───────────────────────────────▼──────────────────────────────────────┐
│                   Domain & Calculation Services                      │
│  • Centralized KPI Engine (src/lib/engines/kpi-engine.ts)            │
│  • CRM Lead Scoring & Weighted Pipeline Engine                       │
│  • Revenue Reverse Engineering Simulator                             │
│  • Import Center Engine (Excel/CSV Parse, Map, Validate, Rollback)   │
│  • Report Compiler & Immutable Snapshot Generator                    │
│  • Integration Adapter Interface (Phase 2 Stubs)                     │
└───────────────────────────────┬──────────────────────────────────────┘
                                │
┌───────────────────────────────▼──────────────────────────────────────┐
│                    Relational Data Layer                             │
│  • Local Zero-Config SQLite (better-sqlite3) for immediate Phase 1   │
│  • Production Supabase PostgreSQL Migrations + RLS Policies          │
│    (supabase/migrations/001_initial_schema.sql, 002_rls_policies.sql)│
│  • Source Document Preservation (/source_documents/)                 │
└──────────────────────────────────────────────────────────────────────┘
```

## 2. Key Engineering Decisions

1. **Zero External Dependencies for Phase 1 Boot:** While full Supabase PostgreSQL schema migrations and Row-Level Security (RLS) policies are included under `supabase/migrations/`, the application ships with an embedded SQLite relational engine (`better-sqlite3`, persisted to `data/subzerox.db`) automatically initialized and seeded from the 4 real source documents on first boot. No external API keys are required to run, test, or operate Phase 1.
2. **Centralized Business Formulas:** All KPI calculations, CRM lead scoring (`ICP/20 + Need/25 + Timing/20 + Fit/15 + Decision/10 + Value/10`), stage probabilities, and Revenue Reverse Engineering formulas live in pure TypeScript modules under `src/lib/engines/`. UI components never duplicate financial or KPI formulas.
3. **Strict Null/N/A Semantics:** Division by zero or missing required inputs always returns `null` (rendered as `N/A`), never misleading `0` values.
4. **Immutable Report Snapshots:** Approving a Daily, Weekly, or Monthly report freezes its compiled metrics into `report_snapshots`, preventing historical reports from drifting when underlying CRM or financial rows are updated later.
5. **Defense-in-Depth Security:** Every API route validates the authenticated session cookie, checks granular role permissions server-side, redacts sensitive fields (e.g., product `manufacturing_cost` and `min_authorized_price` for unauthorized roles), and writes to `audit_logs`.
