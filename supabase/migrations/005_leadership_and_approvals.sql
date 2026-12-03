-- SUB ZERO X OS — Production PostgreSQL Migration 005
-- Leadership Accounts (Mostafa Halel - CEO, Ahmed Mohamady - CMO & CTO) & Pending Gmail Approval Workflow

-- Allow pending and rejected membership states for Gmail registration approval
ALTER TABLE organization_memberships
  DROP CONSTRAINT IF EXISTS organization_memberships_status_check;

ALTER TABLE organization_memberships
  ADD CONSTRAINT organization_memberships_status_check
  CHECK (status IN ('pending', 'active', 'suspended', 'rejected', 'offboarded'));

-- Ensure CTO role exists
INSERT INTO roles (id, name, name_ar, description, permissions_json)
VALUES (
  'role-cto',
  'cto',
  'المدير التقني (CTO)',
  'Chief Technology Officer — architecture, security, user approvals, system administration',
  '["admin.manage","audit.view","import.manage","data_quality.manage"]'::jsonb
)
ON CONFLICT (id) DO NOTHING;
