# SUB ZERO X OS — Source-to-Database Data Mapping

All 4 original source documents are preserved unmodified in `/source_documents/` and ingested into normalized relational tables with full source traceability (`source_file`, `source_sheet`, `source_row`).

## 1. `SUB_ZERO_X_Master_Plan.docx`
| Source Content | Target Table(s) | Records | Notes |
|----------------|-----------------|---------|-------|
| 24 H1/Title sections (Executive Summary through First 10 Decisions) | `strategies`, `strategy_versions`, `knowledge_pages` | 24 | Editable, version-controlled; Vision & Mission marked `draft` pending CEO approval |
| Proposed Vision & Mission | `organizations` | 1 | Marked `vision_status='draft'`, `mission_status='draft'` |
| First 10 Management Decisions & Stop/Start/Continue | `decisions` | 10+ | Linked to owners and implementation tasks |
| Risk Register (Table 25) | `risks` | 7 | Channel conflict, liquidity, production delay, etc. |

## 2. `SUB_ZERO_X_KPI_Dashboard.xlsx`
| Worksheet | Target Table(s) | Records | Notes |
|-----------|-----------------|---------|-------|
| `KPI Register` | `kpi_definitions` | 88 | 7 categories: Business (12), Marketing (11), Sales (18), Content (21), Distribution (10), Operations (9), CX (7). Conservative/Base/Aggressive 30/60/90 targets preserved as `assumption` until approved. |
| `Historical` | `historical_metrics` | 12 | Preserves distinct periods (`Oct 2026`, `Prior report`, `Prior funnel`, `Later period`, `11 Nov 2026`). Unconfirmed periods flagged in Data Quality Center. |
| `Forecast assumptions` | `forecast_assumptions` (in KPI engine) | 3 | Conservative (AOV 25k), Base (AOV 50k), Aggressive (AOV 75k). |
| `Budget audit` | `budgets`, `expenses`, `financial_commitments` | 10 | Approved historical budget `16,000 EGP`; expenses/commitments `8,269 EGP`; personal debt `7,000 EGP` strictly isolated as `personal_debt`; confirmed cash = `null` (flagged in Data Quality Center). |

## 3. `SUB_ZERO_X_CRM.xlsx`
| Worksheet | Target Table(s) | Records | Notes |
|-----------|-----------------|---------|-------|
| `Pipeline` (Row 2: `HIST-001`) | `accounts`, `opportunities`, `payments` | 1 | `أثماري`, product `باب واحد`, value `21,450 EGP`, Invoice `2611111`, Won `2026-11-11`, Collected `4,600 EGP`, Balance `16,850 EGP`, First Source `Unknown` (`لا دليل على إسناد تسويقي`). Imported strictly once. |
| `Pipeline` formulas | `src/lib/engines/crm-engine.ts` | — | Lead score (6 weighted factors), classification (`HOT/WARM/NURTURE/UNVERIFIED`), stage probability (`5%–75%`), weighted open EGP, balance. |

## 4. `SUB_ZERO_X_90_Day_Execution.xlsx`
| Worksheet | Target Table(s) | Records | Notes |
|-----------|-----------------|---------|-------|
| `90-Day Roadmap` | `projects`, `tasks` | 13 weeks (3 phases) | Phase 1 (W1–4), Phase 2 (W5–8), Phase 3 (W9–13). |
| `30-Day Content` | `content_items` | 30 | Hook, script, CTA, format, platform, hypothesis, max hours. |
| `Experiments` | `experiments` | 15 | ICE Score = `(Impact + Confidence + Ease) / 3`. |
| `Channels` | `marketing_channels` | 18 | Segment, journey, execution, cost, time, trial criteria. |
| `Root Causes` | `root_causes` | 15 | P0/P1/P2 priorities with evidence and verification method. |
| `Competitors` | `competitors` | 8 | ICEBERG/ICE+, EGY COOL, EGY FREEZE, Freddo, El-Mona, EGYTRADE, Dubizzle, etc. |
