-- SUB ZERO X OS — Production Supabase Row-Level Security (RLS) Policies 002

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE strategies ENABLE ROW LEVEL SECURITY;
ALTER TABLE objectives ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper: check if authenticated user holds a specific role
CREATE OR REPLACE FUNCTION public.has_role(target_role TEXT)
RETURNS BOOLEAN LANGUAGE SQL SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM employee_roles er
    JOIN roles r ON r.id = er.role_id
    WHERE er.employee_id = auth.uid()::text AND r.name = target_role
  );
$$;

-- Finance records: restricted to CEO, CMO (view), Finance
CREATE POLICY "finance_read_authorized" ON expenses
  FOR SELECT USING (
    public.has_role('ceo') OR public.has_role('cmo') OR public.has_role('finance_employee')
  );

CREATE POLICY "finance_write_authorized" ON expenses
  FOR ALL USING (
    public.has_role('ceo') OR public.has_role('finance_employee')
  );

-- CRM opportunities: restricted to CEO, CMO, Sales, Marketing, Finance
CREATE POLICY "crm_read_authorized" ON opportunities
  FOR SELECT USING (
    public.has_role('ceo') OR public.has_role('cmo') OR public.has_role('sales_manager')
    OR public.has_role('sales_rep') OR public.has_role('marketing_employee') OR public.has_role('finance_employee')
  );

-- Audit logs: CEO and Administrator only
CREATE POLICY "audit_read_authorized" ON audit_logs
  FOR SELECT USING (
    public.has_role('ceo') OR public.has_role('admin')
  );

-- Enable Supabase Realtime for internal Slack communication
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
