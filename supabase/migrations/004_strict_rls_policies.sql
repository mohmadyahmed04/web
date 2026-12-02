-- SUB ZERO X OS — Production PostgreSQL Migration 004: Zero-Trust Strict RLS Policies
-- Enforces Default Deny, RESTRICTIVE organization isolation, strict channel_members membership,
-- separated debt_records & employee_compensation protection, and immutable audit_logs.

ALTER TABLE organization_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE channel_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE debt_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_cost_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_price_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_compensation ENABLE ROW LEVEL SECURITY;
ALTER TABLE permission_change_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_allocations ENABLE ROW LEVEL SECURITY;

-- Revoke anonymous access to all business tables
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;

-- Safe fixed search_path helper: returns current user's active organization_id only if membership is active
CREATE OR REPLACE FUNCTION public.active_org_id()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT organization_id
  FROM public.organization_memberships
  WHERE employee_id = auth.uid()::text
    AND status = 'active'
  LIMIT 1;
$$;

-- RESTRICTIVE organization isolation policy on sensitive tables (cannot be bypassed by permissive OR policies)
CREATE POLICY "org_isolation_debt" ON debt_records
  AS RESTRICTIVE FOR ALL
  USING (organization_id = public.active_org_id())
  WITH CHECK (organization_id = public.active_org_id());

CREATE POLICY "org_isolation_costs" ON product_cost_versions
  AS RESTRICTIVE FOR ALL
  USING (organization_id = public.active_org_id())
  WITH CHECK (organization_id = public.active_org_id());

CREATE POLICY "org_isolation_comp" ON employee_compensation
  AS RESTRICTIVE FOR ALL
  USING (organization_id = public.active_org_id())
  WITH CHECK (organization_id = public.active_org_id());

-- Debt Records: strictly CEO & Finance ONLY (CMO explicitly excluded!)
CREATE POLICY "debt_select_ceo_finance" ON debt_records
  FOR SELECT USING (public.has_role('ceo') OR public.has_role('finance_employee'));

-- Product Cost Versions: strictly CEO & Finance ONLY (Sales & Admin excluded!)
CREATE POLICY "costs_select_ceo_finance" ON product_cost_versions
  FOR SELECT USING (public.has_role('ceo') OR public.has_role('finance_employee'));

-- Employee Compensation: CEO only (or self-read if explicitly granted)
CREATE POLICY "comp_select_ceo" ON employee_compensation
  FOR SELECT USING (public.has_role('ceo'));

-- Private Messages: strictly active channel_members membership (even CEO cannot read unjoined private channels!)
DROP POLICY IF EXISTS "messages_channel_member_select" ON messages;
CREATE POLICY "messages_channel_member_select" ON messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM channels c
      WHERE c.id = messages.channel_id
        AND (
          c.is_private = FALSE
          OR EXISTS (
            SELECT 1 FROM channel_members cm
            WHERE cm.channel_id = c.id AND cm.employee_id = auth.uid()::text
          )
        )
    )
  );

-- Immutable Audit Logs: deny UPDATE and DELETE for all application roles
CREATE POLICY "audit_no_update" ON audit_logs FOR UPDATE USING (FALSE);
CREATE POLICY "audit_no_delete" ON audit_logs FOR DELETE USING (FALSE);
