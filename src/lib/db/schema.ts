// SUB ZERO X OS — Local Relational SQLite Schema (mirrors supabase/migrations/001_initial_schema.sql)

export const SQLITE_SCHEMA = `
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  industry TEXT NOT NULL,
  market TEXT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'EGP',
  timezone TEXT NOT NULL DEFAULT 'Africa/Cairo',
  sales_whatsapp TEXT,
  vision_text TEXT,
  vision_status TEXT NOT NULL DEFAULT 'draft',
  mission_text TEXT,
  mission_status TEXT NOT NULL DEFAULT 'draft',
  strategic_period TEXT NOT NULL,
  marketing_weekly_hours_cap REAL NOT NULL DEFAULT 30,
  content_weekly_hours_cap REAL NOT NULL DEFAULT 6,
  content_daily_hours_cap REAL NOT NULL DEFAULT 2,
  monthly_manufacturing_capacity INTEGER NOT NULL DEFAULT 15,
  confirmed_available_cash_egp REAL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS departments (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  name TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  description TEXT,
  head_employee_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS employees (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  full_name_ar TEXT NOT NULL,
  job_title TEXT NOT NULL,
  job_title_ar TEXT NOT NULL,
  department_id TEXT,
  manager_id TEXT,
  weekly_capacity_hours REAL NOT NULL DEFAULT 40,
  availability_status TEXT NOT NULL DEFAULT 'available',
  responsibilities TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS employee_roles (
  employee_id TEXT NOT NULL,
  role_id TEXT NOT NULL,
  PRIMARY KEY (employee_id, role_id)
);

CREATE TABLE IF NOT EXISTS strategic_pillars (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  description TEXT,
  owner_id TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS strategies (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  slug TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'draft',
  owner_id TEXT,
  approved_by TEXT,
  approved_at TEXT,
  source_file TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS strategy_versions (
  id TEXT PRIMARY KEY,
  strategy_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  changed_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS objectives (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  pillar_id TEXT,
  parent_objective_id TEXT,
  department_id TEXT,
  owner_id TEXT,
  level TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  justification TEXT,
  start_date TEXT,
  deadline TEXT,
  baseline_value REAL,
  target_value REAL,
  current_value REAL,
  unit TEXT,
  budget_egp REAL,
  risks TEXT,
  dependencies TEXT,
  status TEXT NOT NULL DEFAULT 'on_track',
  is_assumption INTEGER NOT NULL DEFAULT 1,
  evidence TEXT,
  source_file TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS key_results (
  id TEXT PRIMARY KEY,
  objective_id TEXT NOT NULL,
  title TEXT NOT NULL,
  metric_unit TEXT,
  baseline_value REAL,
  target_value REAL NOT NULL,
  current_value REAL,
  weight REAL NOT NULL DEFAULT 1,
  owner_id TEXT,
  is_assumption INTEGER NOT NULL DEFAULT 1,
  evidence TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  objective_id TEXT,
  name TEXT NOT NULL,
  phase TEXT NOT NULL,
  phase_ar TEXT,
  week_number INTEGER,
  description TEXT,
  deliverables TEXT,
  owner_id TEXT,
  start_date TEXT,
  end_date TEXT,
  planned_hours REAL DEFAULT 30,
  actual_hours REAL DEFAULT 0,
  planned_budget_egp REAL DEFAULT 0,
  actual_budget_egp REAL DEFAULT 0,
  kpi_target TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  source_file TEXT,
  source_sheet TEXT,
  source_row INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  project_id TEXT,
  objective_id TEXT,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'todo',
  priority TEXT NOT NULL DEFAULT 'medium',
  assignee_id TEXT,
  reviewer_id TEXT,
  start_date TEXT,
  due_date TEXT,
  estimated_hours REAL DEFAULT 0,
  actual_hours REAL DEFAULT 0,
  expected_deliverable TEXT,
  acceptance_criteria TEXT,
  completion_evidence TEXT,
  blocker_reason TEXT,
  raci_r TEXT,
  raci_a TEXT,
  raci_c TEXT,
  raci_i TEXT,
  source_file TEXT,
  source_sheet TEXT,
  source_row INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS time_entries (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL,
  task_id TEXT,
  project_id TEXT,
  hours REAL NOT NULL,
  work_date TEXT NOT NULL,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  model TEXT,
  category TEXT NOT NULL,
  dimensions TEXT,
  capacity_liters TEXT,
  compressor TEXT,
  refrigerant TEXT,
  materials TEXT,
  cooling_system TEXT,
  warranty TEXT,
  manufacturing_cost_egp REAL,
  approved_selling_price_egp REAL,
  min_authorized_price_egp REAL,
  lead_time_days INTEGER,
  available_stock INTEGER,
  compatible_segments TEXT,
  spec_verified INTEGER NOT NULL DEFAULT 0,
  price_verified INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS partners (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  business_name TEXT NOT NULL,
  category TEXT NOT NULL,
  contact_name TEXT,
  phone TEXT,
  city TEXT,
  public_source TEXT,
  commercial_terms TEXT,
  terms_approved INTEGER NOT NULL DEFAULT 0,
  activation_status TEXT NOT NULL DEFAULT 'prospect',
  account_manager_id TEXT,
  referrals_count INTEGER NOT NULL DEFAULT 0,
  orders_count INTEGER NOT NULL DEFAULT 0,
  revenue_egp REAL NOT NULL DEFAULT 0,
  outstanding_egp REAL NOT NULL DEFAULT 0,
  next_follow_up TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  business_name TEXT NOT NULL,
  segment TEXT,
  city TEXT,
  phone TEXT,
  website TEXT,
  social_url TEXT,
  public_source_url TEXT,
  contact_consent TEXT DEFAULT 'unknown',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS opportunities (
  id TEXT PRIMARY KEY,
  lead_code TEXT NOT NULL UNIQUE,
  account_id TEXT NOT NULL,
  partner_id TEXT,
  product_id TEXT,
  product_interest TEXT,
  opportunity_value_egp REAL,
  sales_stage TEXT NOT NULL DEFAULT 'Identified',
  commercial_status TEXT NOT NULL DEFAULT 'Open',
  payment_status TEXT NOT NULL DEFAULT 'Unpaid',
  delivery_status TEXT NOT NULL DEFAULT 'Pending',
  after_sales_status TEXT NOT NULL DEFAULT 'Not Started',
  first_touch_source TEXT NOT NULL DEFAULT 'Unknown',
  source_evidence TEXT,
  last_touch_source TEXT,
  campaign TEXT,
  is_verified INTEGER NOT NULL DEFAULT 0,
  is_qualified INTEGER NOT NULL DEFAULT 0,
  score_icp INTEGER,
  score_need INTEGER,
  score_timing INTEGER,
  score_fit INTEGER,
  score_decision INTEGER,
  score_value INTEGER,
  owner_id TEXT,
  next_follow_up TEXT,
  quote_date TEXT,
  quote_value_egp REAL,
  lost_reason TEXT,
  invoice_id TEXT,
  won_date TEXT,
  due_egp REAL,
  collected_egp REAL,
  delivery_date TEXT,
  warranty_info TEXT,
  notes TEXT,
  data_classification TEXT NOT NULL DEFAULT 'actual',
  source_file TEXT,
  source_sheet TEXT,
  source_row INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sales_activities (
  id TEXT PRIMARY KEY,
  opportunity_id TEXT NOT NULL,
  activity_date TEXT NOT NULL,
  channel TEXT NOT NULL,
  summary TEXT NOT NULL,
  response TEXT,
  next_action TEXT,
  next_date TEXT,
  owner_id TEXT,
  evidence TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS kpi_definitions (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  definition TEXT,
  formula_basis TEXT,
  unit TEXT,
  baseline_raw TEXT,
  con_30 REAL, con_60 REAL, con_90 REAL,
  base_30 REAL, base_60 REAL, base_90 REAL,
  agg_30 REAL, agg_60 REAL, agg_90 REAL,
  actual_30 REAL, actual_60 REAL, actual_90 REAL,
  data_source TEXT,
  frequency TEXT,
  owner_role TEXT,
  green_threshold TEXT,
  yellow_threshold TEXT,
  red_threshold TEXT,
  corrective_action TEXT,
  source_file TEXT,
  source_sheet TEXT,
  source_row INTEGER,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS historical_metrics (
  id TEXT PRIMARY KEY,
  period TEXT NOT NULL,
  metric TEXT NOT NULL,
  value REAL,
  notes TEXT,
  source_file TEXT,
  source_sheet TEXT,
  source_row INTEGER
);

CREATE TABLE IF NOT EXISTS marketing_channels (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  segment TEXT,
  journey TEXT,
  execution TEXT,
  cost_model TEXT,
  time_allocation TEXT,
  kpi TEXT,
  trial_duration TEXT,
  criteria TEXT,
  spend_egp REAL NOT NULL DEFAULT 0,
  hours_invested REAL NOT NULL DEFAULT 0,
  leads_count INTEGER NOT NULL DEFAULT 0,
  qualified_count INTEGER NOT NULL DEFAULT 0,
  won_deals INTEGER NOT NULL DEFAULT 0,
  attributed_revenue_egp REAL NOT NULL DEFAULT 0,
  recommended_action TEXT NOT NULL DEFAULT 'Iterate',
  source_file TEXT,
  source_sheet TEXT,
  source_row INTEGER
);

CREATE TABLE IF NOT EXISTS root_causes (
  id TEXT PRIMARY KEY,
  problem TEXT NOT NULL,
  hypothesis TEXT,
  evidence TEXT,
  confidence TEXT,
  verification TEXT,
  action TEXT,
  priority TEXT NOT NULL DEFAULT 'P1',
  status TEXT NOT NULL DEFAULT 'open',
  source_file TEXT,
  source_sheet TEXT,
  source_row INTEGER
);

CREATE TABLE IF NOT EXISTS competitors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  evidence TEXT,
  strength TEXT,
  unknowns TEXT,
  source_url TEXT,
  source_file TEXT,
  source_sheet TEXT,
  source_row INTEGER
);

CREATE TABLE IF NOT EXISTS content_items (
  id TEXT PRIMARY KEY,
  day_number INTEGER,
  publish_date TEXT,
  segment TEXT,
  category TEXT,
  goal TEXT,
  hook TEXT NOT NULL,
  script TEXT,
  format TEXT,
  cta TEXT,
  platform TEXT,
  kpi_target TEXT,
  hypothesis TEXT,
  max_hours REAL DEFAULT 2,
  actual_hours REAL DEFAULT 0,
  production_cost_egp REAL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Planned',
  owner_id TEXT,
  published_url TEXT,
  reach INTEGER,
  views INTEGER,
  engagement INTEGER,
  whatsapp_conversations INTEGER,
  qualified_leads INTEGER,
  source_file TEXT,
  source_sheet TEXT,
  source_row INTEGER,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS experiments (
  id TEXT PRIMARY KEY,
  rank_order INTEGER,
  hypothesis TEXT NOT NULL,
  segment TEXT,
  channel TEXT,
  offer TEXT,
  creative TEXT,
  budget_cap_egp REAL DEFAULT 0,
  duration_days INTEGER DEFAULT 14,
  primary_kpi TEXT,
  secondary_kpi TEXT,
  min_criteria TEXT,
  impact REAL NOT NULL,
  confidence REAL NOT NULL,
  ease REAL NOT NULL,
  ice_score REAL NOT NULL,
  actual_result TEXT,
  evidence TEXT,
  learnings TEXT,
  status TEXT NOT NULL DEFAULT 'Backlog',
  final_decision TEXT,
  source_file TEXT,
  source_sheet TEXT,
  source_row INTEGER,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS expenses (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  classification TEXT NOT NULL,
  amount_egp REAL NOT NULL,
  entry_date TEXT NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'unverified',
  approval_status TEXT NOT NULL DEFAULT 'pending',
  owner_id TEXT,
  evidence TEXT,
  notes TEXT,
  source_file TEXT,
  source_sheet TEXT,
  source_row INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS channels (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  is_private INTEGER NOT NULL DEFAULT 0,
  allowed_roles_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  channel_id TEXT NOT NULL,
  sender_id TEXT NOT NULL,
  parent_message_id TEXT,
  body TEXT NOT NULL,
  is_pinned INTEGER NOT NULL DEFAULT 0,
  converted_entity_type TEXT,
  converted_entity_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS knowledge_pages (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  parent_id TEXT,
  author_id TEXT,
  status TEXT NOT NULL DEFAULT 'approved',
  version INTEGER NOT NULL DEFAULT 1,
  source_file TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  report_type TEXT NOT NULL,
  period_label TEXT NOT NULL,
  author_id TEXT NOT NULL,
  reviewer_id TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  metrics_json TEXT NOT NULL DEFAULT '{}',
  qualitative_notes TEXT,
  blockers TEXT,
  tomorrow_priorities TEXT,
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS report_snapshots (
  id TEXT PRIMARY KEY,
  report_id TEXT NOT NULL,
  snapshot_json TEXT NOT NULL,
  approved_by TEXT NOT NULL,
  frozen_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS decisions (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  framework_tag TEXT DEFAULT 'governance',
  context TEXT,
  problem_statement TEXT,
  root_cause TEXT,
  evidence TEXT,
  options_text TEXT,
  financial_impact_egp REAL,
  expected_benefit TEXT,
  risks TEXT,
  requested_by TEXT,
  decision_maker TEXT,
  implementation_owner TEXT,
  deadline TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  final_decision TEXT,
  actual_outcome TEXT,
  source_file TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS risks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'high',
  mitigation TEXT,
  owner_id TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  source_file TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS meetings (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  meeting_date TEXT NOT NULL,
  attendees TEXT,
  agenda TEXT,
  action_items TEXT,
  owner_id TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS data_quality_issues (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  severity TEXT NOT NULL,
  category TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_ref TEXT,
  description TEXT NOT NULL,
  source_file TEXT,
  source_sheet TEXT,
  source_row INTEGER,
  status TEXT NOT NULL DEFAULT 'open',
  resolution_notes TEXT,
  resolved_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS import_jobs (
  id TEXT PRIMARY KEY,
  file_name TEXT NOT NULL,
  target_module TEXT NOT NULL,
  total_rows INTEGER NOT NULL DEFAULT 0,
  imported_rows INTEGER NOT NULL DEFAULT 0,
  skipped_duplicates INTEGER NOT NULL DEFAULT 0,
  error_rows INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'completed',
  created_record_ids_json TEXT NOT NULL DEFAULT '[]',
  imported_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT,
  actor_email TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- OVERRIDE §1, §3, §6: Field-Level Security Separated Tables & Zero-Trust Governance
CREATE TABLE IF NOT EXISTS organization_memberships (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  employee_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('pending','active','suspended','rejected','offboarded')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(organization_id, employee_id)
);

CREATE TABLE IF NOT EXISTS channel_members (
  channel_id TEXT NOT NULL,
  employee_id TEXT NOT NULL,
  role_in_channel TEXT NOT NULL DEFAULT 'member',
  joined_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (channel_id, employee_id)
);

CREATE TABLE IF NOT EXISTS debt_records (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  title TEXT NOT NULL,
  debtor_description TEXT,
  amount_egp REAL NOT NULL,
  settlement_status TEXT NOT NULL DEFAULT 'unsettled',
  is_marketing_expense INTEGER NOT NULL DEFAULT 0 CHECK (is_marketing_expense = 0),
  notes TEXT,
  source_file TEXT,
  source_sheet TEXT,
  source_row INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS product_cost_versions (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  manufacturing_cost_egp REAL,
  min_authorized_price_egp REAL,
  effective_from TEXT NOT NULL DEFAULT (datetime('now')),
  approved_by TEXT,
  is_verified INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS product_price_versions (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  approved_selling_price_egp REAL,
  effective_from TEXT NOT NULL DEFAULT (datetime('now')),
  approved_by TEXT,
  is_verified INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS employee_compensation (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  employee_id TEXT NOT NULL UNIQUE,
  monthly_salary_egp REAL,
  contract_type TEXT,
  notes TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS permission_change_history (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  target_employee_id TEXT NOT NULL,
  role_id TEXT NOT NULL,
  change_type TEXT NOT NULL CHECK (change_type IN ('granted','revoked')),
  reason TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS task_dependencies (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL,
  depends_on_task_id TEXT NOT NULL,
  UNIQUE(task_id, depends_on_task_id)
);

CREATE TABLE IF NOT EXISTS opportunity_stage_history (
  id TEXT PRIMARY KEY,
  opportunity_id TEXT NOT NULL,
  from_stage TEXT,
  to_stage TEXT NOT NULL,
  changed_by TEXT,
  changed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  opportunity_id TEXT,
  invoice_number TEXT NOT NULL UNIQUE,
  total_due_egp REAL NOT NULL,
  issued_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'issued',
  source_file TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payment_allocations (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL,
  invoice_id TEXT NOT NULL,
  amount_egp REAL NOT NULL CHECK (amount_egp > 0),
  allocated_date TEXT NOT NULL,
  is_verified INTEGER NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;
