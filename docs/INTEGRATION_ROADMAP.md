# SUB ZERO X OS — Phase 2 Integration Roadmap

> **Phase 1 Status:** All external integrations are intentionally **Not Connected**. Phase 1 operates 100% locally with manual data entry, verified file imports, and internal relational persistence. No fake connection states or synthetic platform metrics are ever displayed.

## Planned Phase 2 Integrations

| Integration | Category | Purpose | Required Permissions | Expected Data | Status |
|-------------|----------|---------|----------------------|---------------|--------|
| **Meta Graph API** | Social / Content | Sync Facebook & Instagram organic reach, views, engagement | `pages_read_engagement`, `instagram_basic`, `instagram_manage_insights` | Post metrics, follower deltas | Not Connected |
| **Meta Ads API** | Paid Media | Sync ad spend, impressions, clicks, click-to-WA conversations | `ads_read`, `read_insights` | Campaign spend, CPL, CPQL | Not Connected |
| **WhatsApp Business Cloud API** | Sales / CRM | Capture incoming sales inquiries on `+201041899129` into CRM | `whatsapp_business_messaging`, `whatsapp_business_management` | Inbound leads, timestamps, attribution | Not Connected |
| **Google Analytics 4** | Web Analytics | Track website sessions, product page visits, conversion events | `analytics.readonly` | Funnel events, UTM attribution | Not Connected |
| **Google Search Console** | SEO | Monitor search queries, clicks, impressions for product pages | `webmasters.readonly` | Keyword rankings, CTR | Not Connected |
| **Google Business Profile** | Local SEO | Track local calls, direction requests, customer reviews | `business.manage` | Local discovery metrics | Not Connected |
| **Google Ads** | Paid Search | Sync high-intent commercial refrigeration search campaigns | `adwords` | Spend, clicks, conversions | Not Connected |
| **Apify** | Lead Gen | Authorized structured directory extraction for B2B prospects | API Token (server-side only) | Verified business leads | Not Connected |
| **n8n** | Automation | Workflow orchestration & webhook triggers | Webhook Secret | Automated reminders, follow-ups | Not Connected |
| **OpenAI / Gemini API** | AI Assistants | Assisted report summarization, script drafting, lead research | Server-side API Keys | Drafts (human-reviewed) | Not Connected |
| **ERP / Accounting / Production** | Operations | Sync verified invoices, BOM costs, stock levels, delivery dates | Read/Write API | COGS, inventory, cash ledger | Not Connected |

## Adapter Architecture (`src/lib/integrations/adapter.ts`)
- Idempotent sync keys (`external_id + source_system`)
- Exponential backoff retry & rate-limit guards
- Signed webhook verification
- Server-side encrypted secret storage (never exposed to browser)
- Sync job audit log (`integration_configs` + `audit_logs`)
