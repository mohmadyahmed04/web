# SUB ZERO X OS — Centralized KPI & Business Formulas

All formulas are implemented centrally in `src/lib/engines/kpi-engine.ts` and `src/lib/engines/crm-engine.ts`.

## 1. Null / N/A Integrity Rule
Whenever a denominator is `0`, `null`, or `undefined`, or any required input is missing, the engine returns `null` (displayed as `N/A`), never `0` or `Infinity`.

## 2. Core Financial & Business KPIs
- **Gross Profit** = `Revenue - COGS`
- **Gross Profit Margin** = `(Revenue - COGS) / Revenue`
- **Contribution Margin** = `Revenue - Variable Costs`
- **Net Profit** = `Revenue - Total Costs`
- **Average Order Value (AOV)** = `Revenue / Won Orders`
- **Collection Rate** = `Collected Revenue / Total Due Revenue`
- **Budget Utilization** = `Marketing Expenses & Commitments / Approved Marketing Budget` (excludes personal debt of `7,000 EGP`)
- **Remaining Accounting Balance (No Debt)** = `16,000 - 8,269 = 7,731 EGP` *(not confirmed cash)*
- **Remaining Accounting Balance (With Debt)** = `16,000 - 8,269 - 7,000 = 731 EGP` *(conditional, not confirmed cash)*

## 3. Marketing & Acquisition KPIs
- **CPL (Cost Per Lead)** = `Marketing Spend / Total Leads`
- **CPQL (Cost Per Qualified Lead)** = `Marketing Spend / Qualified Leads`
- **CAC (Customer Acquisition Cost)** = `Total Acquisition Cost / New Customers Won`
- **Qualification Rate** = `Qualified Leads / Total Leads`
- **Lead-to-Sale Conversion** = `Won Deals / Total Leads`
- **ROAS** = `Marketing-Sourced Revenue / Paid Ad Spend`
- **ROMI** = `(Incremental Attributed Contribution - Marketing Cost) / Marketing Cost`
- **Qualified Leads Per Content Hour** = `Qualified Leads / Content Production Hours`

## 4. Sales CRM Formulas (from `SUB_ZERO_X_CRM.xlsx`)
- **Lead Score (0–100):** `ICP (0–20) + Need (0–25) + Timing (0–20) + Fit (0–15) + Decision (0–10) + Value (0–10)`. Returns `null` (`N/A`) if any of the 6 factors is missing.
- **Lead Classification:**
  - If `verified !== true` → `UNVERIFIED`
  - Else if `score >= 75` → `HOT`
  - Else if `score >= 50` → `WARM`
  - Else → `NURTURE`
- **Stage Probability (Open Opportunities Only):**
  - `Identified`: 5% | `Contacted`: 10% | `Responded`: 15% | `Qualified`: 25% | `Discovery`: 35% | `Recommended`: 45% | `Quotation`: 60% | `Negotiation`: 75% | Non-Open: 0%
- **Weighted Open Pipeline (EGP):** `Opportunity Value × Stage Probability` (only when `commercial_status === 'Open'`)
- **Receivable Balance (EGP):** `Due EGP - Collected EGP`

## 5. Revenue Reverse Engineering Simulator (from `Revenue model`)
All stage counts use `Math.ceil(...)` (`ROUNDUP(..., 0)`):
- `Required Deals = ceil(Target Revenue / AOV)`
- `Required Quotations = ceil(Required Deals / Quote Win Rate)`
- `Required Qualified Opportunities = ceil(Required Quotations / Quote-to-Qualified Rate)`
- `Required Leads = ceil(Required Qualified Opportunities / Qualification Rate)`
- `Required Outreach Attempts = ceil(Required Leads / Lead-per-Attempt Rate)`
- `Estimated CAC Budget = Required Deals × CAC`
- `Required Units = Required Deals × Units per Deal`
- **Capacity Alert:** Flagged whenever `Required Units > Available Manufacturing Capacity`.

## 6. Experiment ICE Score
- `ICE = round((Impact + Confidence + Ease) / 3, 2)` (each scored 1–10).

## 7. Business Health Status
Never invented as an arbitrary score. Computed transparently from the ratio of KPIs with actual measurements meeting Green (`≥ 100%` of target), Yellow (`≥ 80%`), or Red (`< 80%`). When fewer than 3 KPIs have verified actuals, displays **"Insufficient Data (بيانات غير كافية)"**.
