# SUB ZERO X OS — Product Requirements Document (PRD)

**Product Name:** SUB ZERO X OS — Strategic Business Operating System  
**Tagline:** From Strategy to Execution  
**Company:** SUB ZERO X (Commercial Refrigeration Manufacturing, Egypt)  
**Currency:** EGP | **Timezone:** Africa/Cairo | **Primary Language:** Arabic (RTL) | **Secondary Language:** English (LTR)  
**Sales WhatsApp:** `+201041899129`

---

## 1. Strategic Hierarchy & Core Philosophy

Every module, record, and workflow enforces the company's strategic execution chain:

`Company Vision → Mission → Strategic Pillars → Business Objectives → OKRs → KPIs → Initiatives → Projects → Tasks → Employees → Results → Reports → Management Decisions`

### Guiding Principles
1. **No Vanity Metrics:** Every activity, content asset, and spend item traces back to qualified B2B opportunities, quotations, won deals, collected revenue, and contribution margin.
2. **Strict Data Integrity:** Never invent missing values (`null` / `N/A`). Separate `Actual`, `Target`, `Forecast`, `Assumption`, `Historical`, and `Unverified` states explicitly.
3. **Traceability:** All records imported from `SUB_ZERO_X_Master_Plan.docx`, `SUB_ZERO_X_KPI_Dashboard.xlsx`, `SUB_ZERO_X_CRM.xlsx`, and `SUB_ZERO_X_90_Day_Execution.xlsx` maintain `source_file`, `source_sheet`, and `source_row` references.
4. **Role-Based Accountability:** Employees are never held accountable for production, financial, or operational dependencies outside their authority.

---

## 2. Workspace Architecture & Navigation

| Group | Modules |
|-------|---------|
| **EXECUTIVE** | Executive Command Center, Company Strategy, Objectives & OKRs, KPI Center, Decision Center |
| **OPERATIONS** | My Workspace, Projects, Tasks, Calendar, Team Communication, Meetings |
| **GROWTH** | Marketing Command Center, Sales CRM, Lead Generation, Distribution & Partnerships, Content Studio, Marketing Experiments |
| **RESOURCES** | Product Catalog, Knowledge Base, Documents, Financial Management, Reports |
| **ADMINISTRATION** | Employees & Departments, Roles & Permissions, Data Quality Center, Import Center, Integrations, Settings, Audit Logs |

---

## 3. Core Functional Modules (Phase 1 — Manual Operating System)

1. **CEO Executive Command Center:** Vision/Mission approval drafts, 12 executive KPI cards with drill-down, business health overview (explicitly noting insufficient data where baselines/actuals are missing), department performance, top risks, blocked objectives, overdue decisions, pending approvals, cash collection status, weekly priorities, and critical alerts.
2. **Company Strategy Center:** Version-controlled strategy workspace importing all 24 sections of `SUB_ZERO_X_Master_Plan.docx`, 6 strategic pillars, SWOT, root cause analysis (15 items), competitive intelligence (8 competitors), channel strategy (18 channels), offer architecture, risk register, and formal approval workflow.
3. **Objectives, OKRs & Strategy Map:** Annual/Quarterly/Monthly/Weekly/Department/Individual objectives with measurable Key Results, weighted progress separated from task completion, and visual Strategy Map linking Vision → Pillar → Objective → KR → Project → Task.
4. **My Workspace:** Personalized daily hub with Focus Mode (top 3 tasks), assigned objectives, active/overdue tasks, mentions, meetings, personal KPIs, blockers, time logging, and Daily Report submission.
5. **Projects & Tasks:** 13-week execution roadmap organized into 3 strategic phases (Days 1–30 Diagnosis & Validation, Days 31–60 Optimization & Repeatability, Days 61–90 Scaling & Growth), Kanban/Table/List/Calendar/Timeline/My Tasks views, acceptance criteria, completion evidence, and planned vs. actual hours.
6. **Team Communication (Internal Slack):** Public/private/project channels (`#announcements`, `#management`, `#marketing`, `#sales`, `#production`, `#finance`, `#daily-reports`, `#customer-feedback`, `#ideas-and-experiments`), threads, mentions, pins, and one-click conversion of messages into Tasks, Decisions, or Knowledge Base pages.
7. **CMO Marketing Command Center:** Full 9-stage funnel (`Identified → Contacted → Responded → Qualified → Discovery → Quotations → Negotiations → Won → Collected`), CPL/CPQL/CAC/ROAS/ROMI/AI Tool Costs, channel Kill/Iterate/Scale comparison, and configurable workload limits (30h/week total, 6h/week content, max 2h/day).
8. **Sales CRM:** 13-stage pipeline with separated `sales_stage`, `commercial_status`, `payment_status`, `delivery_status`, and `after_sales_status`; 0–100 lead scoring (`ICP/20 + Need/25 + Timing/20 + Fit/15 + Decision/10 + Value/10`) with `HOT/WARM/NURTURE/UNVERIFIED` classification; historical `HIST-001` (`أثماري`) imported once with `Unknown` source; quotations, payments, deliveries, warranties, lost deal analysis.
9. **Lead Generation Center:** Manual opportunity capture & verification, CSV/Excel import, duplicate detection, segmentation, and bulk assignment (no automated scraping in Phase 1).
10. **Distribution & Partnerships:** Partner pipeline for refrigeration distributors, equipment traders, fit-out companies, contractors, and technicians linked to referrals, orders, and revenue.
11. **Content Studio:** 30-day content plan imported from Excel, Calendar/Kanban/Performance views, production hours/costs, WhatsApp conversations, and verified attribution (no fabricated metrics).
12. **Marketing Experimentation Lab:** 15 imported experiments ranked by ICE score `(Impact + Confidence + Ease) / 3`, status lifecycle (`Backlog → Approved → Running → Completed / Killed / Iterating / Scaling`), and Experiment Library.
13. **KPI Center & Revenue Planning Simulator:** All 88 KPIs across 7 categories with Conservative/Base/Aggressive scenarios, centralized calculation engine returning `N/A` on zero denominators/missing inputs, and interactive Revenue Reverse Engineering simulator (EGP 100k / 250k / 500k / 1M) with production capacity warnings.
14. **Financial & Budget Management:** Historical marketing budget (`16,000 EGP`), recorded expenses/commitments (`8,269 EGP`: Videos `4,150`, Apify `300`, Gemini `2,820`, ChatGPT `999`), strictly separated personal debt (`7,000 EGP`), conditional remaining balances (`7,731 EGP` vs `731 EGP`), and unconfirmed available cash (`null`).
15. **Product Catalog:** Commercial refrigeration SKUs with permission-gated manufacturing costs & minimum authorized prices, unverified spec flags, and CRM quotation linkage.
16. **Reporting System:** Auto-compiled Daily, Weekly, and Monthly report drafts with `Draft → Submitted → Reviewed → Approved` workflow, immutable approved snapshots, and Excel/Print-PDF export.
17. **Management Decision Center:** Structured decision records with options, financial impact, Stop/Start/Continue framework, and conversion to implementation tasks.
18. **Data Quality Center & Import Center:** Automated issue tracking for missing/conflicting/unverified source data + full Excel/CSV upload, column mapping, preview, validation, duplicate detection, history, and rollback.
19. **Global Search (`Ctrl/Cmd + K`):** Permission-filtered cross-entity search and quick action command palette.
