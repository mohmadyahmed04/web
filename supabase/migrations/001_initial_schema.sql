-- SUB ZERO X OS — Production Supabase PostgreSQL Schema Migration 001
-- Normalized Relational Database Schema with Foreign Keys, Constraints & Indexes

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. ORGANIZATIONS & STRUCTURE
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
  vision_status TEXT NOT NULL DEFAULT 'draft' CHECK (vision_status IN ('draft','approved','archived')),
  mission_text TEXT,
  mission_status TEXT NOT NULL DEFAULT 'draft' CHECK (mission_status IN ('draft','approved','archived')),
  strategic_period TEXT NOT NULL DEFAULT '90-Day Transformation (Dec 2026 – Feb 2027)',
  marketing_weekly_hours_cap NUMERIC NOT NULL DEFAULT 30,
  content_weekly_hours_cap NUMERIC NOT NULL DEFAULT 6,
  content_daily_hours_cap NUMERIC NOT NULL DEFAULT 2,
  monthly_manufacturing_capacity INTEGER NOT NULL DEFAULT 15,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS departments (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  description TEXT,
  head_employee_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS employees (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  full_name_ar TEXT NOT NULL,
  job_title TEXT NOT NULL,
  job_title_ar TEXT NOT NULL,
  department_id TEXT REFERENCES departments(id),
  manager_id TEXT REFERENCES employees(id),
  weekly_capacity_hours NUMERIC NOT NULL DEFAULT 40,
  availability_status TEXT NOT NULL DEFAULT 'available',
  responsibilities TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  description TEXT,
  permissions_json JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS employee_roles (
  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  PRIMARY KEY (employee_id, role_id)
);

-- 2. STRATEGY, PILLARS & OKRs
CREATE TABLE IF NOT EXISTS strategic_pillars (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  description TEXT,
  owner_id TEXT REFERENCES employees(id),
  status TEXT NOT NULL DEFAULT 'active',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS strategies (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved','archived')),
  owner_id TEXT REFERENCES employees(id),
  approved_by TEXT REFERENCES employees(id),
  approved_at TIMESTAMPTZ,
  source_file TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS strategy_versions (
  id TEXT PRIMARY KEY,
  strategy_id TEXT NOT NULL REFERENCES strategies(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  changed_by TEXT REFERENCES employees(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS objectives (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  pillar_id TEXT REFERENCES strategic_pillars(id),
  parent_objective_id TEXT REFERENCES objectives(id),
  department_id TEXT REFERENCES departments(id),
  owner_id TEXT REFERENCES employees(id),
  level TEXT NOT NULL CHECK (level IN ('annual','quarterly','monthly','weekly','department','individual')),
  title TEXT NOT NULL,
  description TEXT,
  justification TEXT,
  start_date DATE,
  deadline DATE,
  baseline_value NUMERIC,
  target_value NUMERIC,
  current_value NUMERIC,
  unit TEXT,
  budget_egp NUMERIC,
  risks TEXT,
  dependencies TEXT,
  status TEXT NOT NULL DEFAULT 'on_track' CHECK (status IN ('draft','on_track','at_risk','blocked','achieved','cancelled')),
  is_assumption BOOLEAN NOT NULL DEFAULT TRUE,
  evidence TEXT,
  source_file TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS key_results (
  id TEXT PRIMARY KEY,
  objective_id TEXT NOT NULL REFERENCES objectives(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  metric_unit TEXT,
  baseline_value NUMERIC,
  target_value NUMERIC NOT NULL,
  current_value NUMERIC,
  weight NUMERIC NOT NULL DEFAULT 1,
  owner_id TEXT REFERENCES employees(id),
  is_assumption BOOLEAN NOT NULL DEFAULT TRUE,
  evidence TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. PROJECTS & TASKS
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  objective_id TEXT REFERENCES objectives(id),
  name TEXT NOT NULL,
  phase TEXT NOT NULL,
  week_number INTEGER,
  description TEXT,
  deliverables TEXT,
  owner_id TEXT REFERENCES employees(id),
  start_date DATE,
  end_date DATE,
  planned_hours NUMERIC DEFAULT 30,
  actual_hours NUMERIC DEFAULT 0,
  planned_budget_egp NUMERIC DEFAULT 0,
  actual_budget_egp NUMERIC DEFAULT 0,
  kpi_target TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  source_file TEXT,
  source_sheet TEXT,
  source_row INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  objective_id TEXT REFERENCES objectives(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('backlog','todo','in_progress','blocked','in_review','done','cancelled')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('critical','high','medium','low')),
  assignee_id TEXT REFERENCES employees(id),
  reviewer_id TEXT REFERENCES employees(id),
  start_date DATE,
  due_date DATE,
  estimated_hours NUMERIC DEFAULT 0,
  actual_hours NUMERIC DEFAULT 0,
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
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS time_entries (
  id TEXT PRIMARY KEY,
  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL,
  project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
  hours NUMERIC NOT NULL CHECK (hours > 0),
  work_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. CRM, LEADS, PARTNERS & PRODUCTS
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
  manufacturing_cost_egp NUMERIC,
  approved_selling_price_egp NUMERIC,
  min_authorized_price_egp NUMERIC,
  lead_time_days INTEGER,
  available_stock INTEGER,
  compatible_segments TEXT,
  spec_verified BOOLEAN NOT NULL DEFAULT FALSE,
  price_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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
  terms_approved BOOLEAN NOT NULL DEFAULT FALSE,
  activation_status TEXT NOT NULL DEFAULT 'prospect',
  account_manager_id TEXT REFERENCES employees(id),
  referrals_count INTEGER NOT NULL DEFAULT 0,
  orders_count INTEGER NOT NULL DEFAULT 0,
  revenue_egp NUMERIC NOT NULL DEFAULT 0,
  outstanding_egp NUMERIC NOT NULL DEFAULT 0,
  next_follow_up DATE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS opportunities (
  id TEXT PRIMARY KEY,
  lead_code TEXT NOT NULL UNIQUE,
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  partner_id TEXT REFERENCES partners(id),
  product_id TEXT REFERENCES products(id),
  product_interest TEXT,
  opportunity_value_egp NUMERIC,
  sales_stage TEXT NOT NULL DEFAULT 'Identified',
  commercial_status TEXT NOT NULL DEFAULT 'Open' CHECK (commercial_status IN ('Open','Won','Lost','On Hold')),
  payment_status TEXT NOT NULL DEFAULT 'Unpaid',
  delivery_status TEXT NOT NULL DEFAULT 'Pending',
  after_sales_status TEXT NOT NULL DEFAULT 'Not Started',
  first_touch_source TEXT NOT NULL DEFAULT 'Unknown',
  source_evidence TEXT,
  last_touch_source TEXT,
  campaign TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_qualified BOOLEAN NOT NULL DEFAULT FALSE,
  score_icp INTEGER,
  score_need INTEGER,
  score_timing INTEGER,
  score_fit INTEGER,
  score_decision INTEGER,
  score_value INTEGER,
  owner_id TEXT REFERENCES employees(id),
  next_follow_up DATE,
  quote_date DATE,
  quote_value_egp NUMERIC,
  lost_reason TEXT,
  invoice_id TEXT,
  won_date DATE,
  due_egp NUMERIC,
  collected_egp NUMERIC,
  delivery_date DATE,
  warranty_info TEXT,
  notes TEXT,
  data_classification TEXT NOT NULL DEFAULT 'actual',
  source_file TEXT,
  source_sheet TEXT,
  source_row INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sales_activities (
  id TEXT PRIMARY KEY,
  opportunity_id TEXT NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
  activity_date DATE NOT NULL,
  channel TEXT NOT NULL,
  summary TEXT NOT NULL,
  response TEXT,
  next_action TEXT,
  next_date DATE,
  owner_id TEXT REFERENCES employees(id),
  evidence TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. KPIs, CONTENT, EXPERIMENTS, FINANCE, COMMUNICATION, REPORTS, DECISIONS
CREATE TABLE IF NOT EXISTS kpi_definitions (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  definition TEXT,
  formula_basis TEXT,
  unit TEXT,
  baseline_raw TEXT,
  con_30 NUMERIC, con_60 NUMERIC, con_90 NUMERIC,
  base_30 NUMERIC, base_60 NUMERIC, base_90 NUMERIC,
  agg_30 NUMERIC, agg_60 NUMERIC, agg_90 NUMERIC,
  actual_30 NUMERIC, actual_60 NUMERIC, actual_90 NUMERIC,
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
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS content_items (
  id TEXT PRIMARY KEY,
  day_number INTEGER,
  publish_date DATE,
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
  max_hours NUMERIC DEFAULT 2,
  actual_hours NUMERIC DEFAULT 0,
  production_cost_egp NUMERIC DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Planned',
  owner_id TEXT REFERENCES employees(id),
  published_url TEXT,
  reach INTEGER,
  views INTEGER,
  engagement INTEGER,
  whatsapp_conversations INTEGER,
  qualified_leads INTEGER,
  source_file TEXT,
  source_sheet TEXT,
  source_row INTEGER,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS experiments (
  id TEXT PRIMARY KEY,
  rank_order INTEGER,
  hypothesis TEXT NOT NULL,
  segment TEXT,
  channel TEXT,
  offer TEXT,
  creative TEXT,
  budget_cap_egp NUMERIC DEFAULT 0,
  duration_days INTEGER DEFAULT 14,
  primary_kpi TEXT,
  secondary_kpi TEXT,
  min_criteria TEXT,
  impact NUMERIC NOT NULL,
  confidence NUMERIC NOT NULL,
  ease NUMERIC NOT NULL,
  ice_score NUMERIC NOT NULL,
  actual_result TEXT,
  evidence TEXT,
  learnings TEXT,
  status TEXT NOT NULL DEFAULT 'Backlog',
  final_decision TEXT,
  source_file TEXT,
  source_sheet TEXT,
  source_row INTEGER,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS expenses (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  classification TEXT NOT NULL CHECK (classification IN ('marketing_expense','ai_subscription','advertising','operations','personal_debt','budget_allocation')),
  amount_egp NUMERIC NOT NULL,
  entry_date DATE NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'unverified',
  approval_status TEXT NOT NULL DEFAULT 'pending',
  owner_id TEXT REFERENCES employees(id),
  evidence TEXT,
  notes TEXT,
  source_file TEXT,
  source_sheet TEXT,
  source_row INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS channels (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  is_private BOOLEAN NOT NULL DEFAULT FALSE,
  allowed_roles_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  channel_id TEXT NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES employees(id),
  parent_message_id TEXT REFERENCES messages(id),
  body TEXT NOT NULL,
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  converted_entity_type TEXT,
  converted_entity_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  report_type TEXT NOT NULL CHECK (report_type IN ('daily','weekly','monthly')),
  period_label TEXT NOT NULL,
  author_id TEXT NOT NULL REFERENCES employees(id),
  reviewer_id TEXT REFERENCES employees(id),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','submitted','reviewed','approved')),
  metrics_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  qualitative_notes TEXT,
  blockers TEXT,
  tomorrow_priorities TEXT,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS report_snapshots (
  id TEXT PRIMARY KEY,
  report_id TEXT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  snapshot_json JSONB NOT NULL,
  approved_by TEXT NOT NULL REFERENCES employees(id),
  frozen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS decisions (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  framework_tag TEXT CHECK (framework_tag IN ('stop','start','continue','governance')),
  context TEXT,
  problem_statement TEXT,
  root_cause TEXT,
  evidence TEXT,
  options_text TEXT,
  financial_impact_egp NUMERIC,
  expected_benefit TEXT,
  risks TEXT,
  requested_by TEXT REFERENCES employees(id),
  decision_maker TEXT REFERENCES employees(id),
  implementation_owner TEXT REFERENCES employees(id),
  deadline DATE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','implemented','reviewed')),
  final_decision TEXT,
  actual_outcome TEXT,
  source_file TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS data_quality_issues (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('critical','high','medium','low')),
  category TEXT NOT NULL CHECK (category IN ('missing','conflicting','duplicate','unverified')),
  entity_type TEXT NOT NULL,
  entity_ref TEXT,
  description TEXT NOT NULL,
  source_file TEXT,
  source_sheet TEXT,
  source_row INTEGER,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_review','resolved','dismissed')),
  resolution_notes TEXT,
  resolved_by TEXT REFERENCES employees(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT REFERENCES employees(id),
  actor_email TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON tasks(assignee_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_opps_stage ON opportunities(sales_stage, commercial_status);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
