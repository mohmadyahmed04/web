// SUB ZERO X OS — Phase 2 Integration Adapter Architecture
// Phase 1: All external integrations remain strictly NOT CONNECTED.
// No live API calls or fabricated metrics are permitted in Phase 1.

export interface IntegrationDescriptor {
  id: string;
  name: string;
  category: string;
  purpose: string;
  purposeAr: string;
  requiredPermissions: string[];
  expectedData: string;
  status: "not_connected";
  lastSyncAt: string | null;
  configRequirements: string[];
}

export interface IntegrationAdapter {
  readonly id: string;
  testConnection(): Promise<{ connected: false; reason: string }>;
  sync(): Promise<{ synced: 0; status: "not_connected" }>;
}

export const PHASE2_INTEGRATIONS: IntegrationDescriptor[] = [
  {
    id: "meta-graph",
    name: "Meta Graph API",
    category: "Social & Content",
    purpose: "Sync Facebook & Instagram organic reach, views, and verified engagement.",
    purposeAr: "مزامنة الوصول والمشاهدات والتفاعل العضوي لفيسبوك وإنستجرام.",
    requiredPermissions: ["pages_read_engagement", "instagram_basic", "instagram_manage_insights"],
    expectedData: "Post reach, views, engagement, follower growth",
    status: "not_connected",
    lastSyncAt: null,
    configRequirements: ["Meta App ID", "System User Token (server-side)", "Page & IG Account IDs"],
  },
  {
    id: "meta-ads",
    name: "Meta Ads API",
    category: "Paid Acquisition",
    purpose: "Sync ad spend, impressions, clicks, and click-to-WhatsApp campaign performance.",
    purposeAr: "مزامنة إنفاق الإعلانات والظهور والنقرات وحملات واتساب.",
    requiredPermissions: ["ads_read", "read_insights"],
    expectedData: "Daily ad spend, CPL, CPQL, campaign attribution",
    status: "not_connected",
    lastSyncAt: null,
    configRequirements: ["Ad Account ID", "Marketing API Token (server-side)"],
  },
  {
    id: "whatsapp-cloud",
    name: "WhatsApp Business Cloud API",
    category: "Sales & CRM",
    purpose: "Capture inbound B2B inquiries on +201041899129 directly into CRM with source attribution.",
    purposeAr: "التقاط استفسارات المبيعات على +201041899129 مباشرة داخل الـ CRM.",
    requiredPermissions: ["whatsapp_business_messaging", "whatsapp_business_management"],
    expectedData: "Inbound conversations, response time, lead attribution",
    status: "not_connected",
    lastSyncAt: null,
    configRequirements: ["Phone Number ID", "Webhook Verify Token", "Permanent Access Token"],
  },
  {
    id: "google-analytics",
    name: "Google Analytics 4",
    category: "Web Analytics",
    purpose: "Track B2B product page sessions, quote form starts, and UTM conversion paths.",
    purposeAr: "تتبع جلسات صفحات المنتجات ومسارات التحويل وروابط UTM.",
    requiredPermissions: ["analytics.readonly"],
    expectedData: "Sessions, landing page conversions, UTM parameters",
    status: "not_connected",
    lastSyncAt: null,
    configRequirements: ["GA4 Property ID", "Service Account Credentials (server-side)"],
  },
  {
    id: "google-search-console",
    name: "Google Search Console",
    category: "SEO",
    purpose: "Monitor commercial refrigeration search queries, clicks, and indexing health.",
    purposeAr: "متابعة كلمات البحث والنقرات وفهرسة صفحات المنتجات.",
    requiredPermissions: ["webmasters.readonly"],
    expectedData: "Queries, impressions, clicks, average position",
    status: "not_connected",
    lastSyncAt: null,
    configRequirements: ["Verified Site URL", "Google Service Account"],
  },
  {
    id: "google-business-profile",
    name: "Google Business Profile",
    category: "Local Discovery",
    purpose: "Track local calls, direction requests, and verified customer reviews.",
    purposeAr: "متابعة المكالمات المحلية وطلبات الاتجاهات والمراجعات الحقيقية.",
    requiredPermissions: ["business.manage"],
    expectedData: "Calls, map views, verified customer reviews",
    status: "not_connected",
    lastSyncAt: null,
    configRequirements: ["Location ID", "OAuth2 Server Credentials"],
  },
  {
    id: "google-ads",
    name: "Google Ads",
    category: "Paid Search",
    purpose: "Sync high-intent commercial refrigeration search campaigns and CPQL.",
    purposeAr: "مزامنة حملات البحث عالية النية الشرائية وتكلفة الفرصة المؤهلة.",
    requiredPermissions: ["adwords"],
    expectedData: "Keyword spend, clicks, search conversions",
    status: "not_connected",
    lastSyncAt: null,
    configRequirements: ["Developer Token", "Customer ID", "OAuth2 Refresh Token"],
  },
  {
    id: "apify",
    name: "Apify",
    category: "Lead Generation",
    purpose: "Authorized structured commercial directory extraction (Phase 2 only).",
    purposeAr: "استخراج بيانات الأدلة التجارية المصرح بها (المرحلة الثانية فقط).",
    requiredPermissions: ["Actor Read/Run"],
    expectedData: "Public business listings, locations, phone numbers",
    status: "not_connected",
    lastSyncAt: null,
    configRequirements: ["Apify API Token (server-side)", "Compliance Approval"],
  },
  {
    id: "n8n",
    name: "n8n Workflow Engine",
    category: "Automation",
    purpose: "Automate follow-up reminders, deduplication, and internal alerts.",
    purposeAr: "أتمتة تذكيرات المتابعة وإزالة التكرار والتنبيهات الداخلية.",
    requiredPermissions: ["Webhook Execution"],
    expectedData: "Workflow execution logs and webhook payloads",
    status: "not_connected",
    lastSyncAt: null,
    configRequirements: ["n8n Instance URL", "Signed Webhook Secret"],
  },
  {
    id: "ai-providers",
    name: "OpenAI / Gemini API",
    category: "AI Assistants",
    purpose: "Assisted report drafting, script ideation, and executive summaries (human-reviewed).",
    purposeAr: "مساعدة في صياغة التقارير والأفكار والملخصات (بمراجعة بشرية).",
    requiredPermissions: ["Inference API"],
    expectedData: "Draft text outputs with audit traceability",
    status: "not_connected",
    lastSyncAt: null,
    configRequirements: ["Server-side API Keys", "Approved Monthly Token Cap"],
  },
  {
    id: "erp-production",
    name: "Accounting & Production ERP",
    category: "Operations & Finance",
    purpose: "Synchronize verified invoices, BOM costs, stock availability, and delivery schedules.",
    purposeAr: "مزامنة الفواتير المعتمدة وتكلفة التصنيع والمخزون ومواعيد التسليم.",
    requiredPermissions: ["Ledger Read", "Inventory Read"],
    expectedData: "COGS, invoice collections, production capacity, stock counts",
    status: "not_connected",
    lastSyncAt: null,
    configRequirements: ["ERP API Endpoint", "Finance & Operations Approval"],
  },
];
