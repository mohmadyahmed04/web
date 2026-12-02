# SUB ZERO X OS — Open Business Decisions & Data Quality Issues

> Recorded per Protocol §24 without inventing missing business data, costs, approvals, or employee identities.

1. **Confirmed Available Cash (`Budget audit` Row 11):** Currently `null` (`N/A`). Accounting balances (`7,731 EGP` before debt settlement vs `731 EGP` after settling `7,000 EGP` personal debt) do NOT confirm cash on hand. Requires Finance/CEO sign-off.
2. **Product BOM Costs, Specs & Minimum Authorized Prices:** All 7 commercial refrigeration lines remain flagged `spec_verified = 0, price_verified = 0` pending Week 1 Production & Finance audit.
3. **`HIST-001` (`أثماري`, Invoice `2611111`):** `4,600 EGP` observed at registration on `2026-11-11`; remaining `16,850 EGP` and delivery/after-sales status remain unconfirmed. Marketing attribution remains `Unknown`.
4. **Planning Discrepancies Preserved in Data Quality Center (`dq-8` through `dq-11`):**
   - Month 1 target (`160` accounts) vs. Weeks 1–4 roadmap sum (`145` accounts).
   - Week 1 content plan (`8 hours`) vs. proposed weekly cap (`6 hours`).
   - Qualification rate differences between monthly scenarios and revenue reverse-engineering model.
   - Historical Win Rate `100%` (`n = 1`) statistical sample-size warning.
5. **Vision & Mission Formal Approval:** Proposed Arabic drafts remain marked `draft` until CEO clicks formal approval in the Executive Command Center.
6. **Hosted Supabase Production Provisioning:** Apply `supabase/migrations/001–004`, enable MFA for CEO/Finance/Admin accounts, and run Supabase Security Advisor before storing live production customer PII or payroll data.
