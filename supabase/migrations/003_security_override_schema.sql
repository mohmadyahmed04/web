-- SUB ZERO X OS — Production PostgreSQL Migration 003: Mandatory Security Override Schema
-- Implements Field-Level Security table separation, explicit memberships, monetary DECIMAL precision,
-- and organization-scoped relational integrity.

CREATE TABLE IF NOT EXISTS organization_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','offboarded')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(organization_id, employee_id)
);

CREATE TABLE IF NOT EXISTS channel_members (
  channel_id TEXT NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
  employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  role_in_channel TEXT NOT NULL DEFAULT 'member',
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (channel_id, employee_id)
);

CREATE TABLE IF NOT EXISTS debt_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  debtor_description TEXT,
  amount_egp NUMERIC(14,2) NOT NULL CHECK (amount_egp >= 0),
  settlement_status TEXT NOT NULL DEFAULT 'unsettled',
  is_marketing_expense BOOLEAN NOT NULL DEFAULT FALSE CHECK (is_marketing_expense = FALSE),
  notes TEXT,
  source_file TEXT,
  source_sheet TEXT,
  source_row INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_cost_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  version INTEGER NOT NULL DEFAULT 1,
  manufacturing_cost_egp NUMERIC(14,2),
  min_authorized_price_egp NUMERIC(14,2),
  effective_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_by TEXT REFERENCES employees(id),
  is_verified BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS product_price_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  version INTEGER NOT NULL DEFAULT 1,
  approved_selling_price_egp NUMERIC(14,2),
  effective_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_by TEXT REFERENCES employees(id),
  is_verified BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS employee_compensation (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  employee_id TEXT NOT NULL UNIQUE REFERENCES employees(id) ON DELETE RESTRICT,
  monthly_salary_egp NUMERIC(14,2),
  contract_type TEXT,
  notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS permission_change_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  actor_id TEXT NOT NULL REFERENCES employees(id) ON DELETE RESTRICT,
  target_employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE RESTRICT,
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
  change_type TEXT NOT NULL CHECK (change_type IN ('granted','revoked')),
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (actor_id <> target_employee_id) -- Prevent self-privilege escalation at DB level
);

CREATE TABLE IF NOT EXISTS invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  opportunity_id TEXT REFERENCES opportunities(id) ON DELETE RESTRICT,
  invoice_number TEXT NOT NULL UNIQUE,
  total_due_egp NUMERIC(14,2) NOT NULL CHECK (total_due_egp >= 0),
  issued_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'issued',
  source_file TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payment_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE RESTRICT,
  amount_egp NUMERIC(14,2) NOT NULL CHECK (amount_egp > 0),
  allocated_date DATE NOT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
