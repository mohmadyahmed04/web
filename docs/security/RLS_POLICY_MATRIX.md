# SUB ZERO X OS — RLS Policy Matrix & Field Access Matrix

## 1. PostgreSQL Row-Level Security Policy Matrix (`supabase/migrations/002_rls_policies.sql` & `004_strict_rls_policies.sql`)

| Table | RLS Enabled | Anonymous Access | Organization Isolation (`RESTRICTIVE`) | Authorized Roles / Condition |
|-------|-------------|------------------|----------------------------------------|------------------------------|
| `debt_records` | ✅ | REVOKED | `organization_id = public.active_org_id()` | `ceo`, `finance_employee` ONLY (CMO explicitly excluded) |
| `product_cost_versions` | ✅ | REVOKED | `organization_id = public.active_org_id()` | `ceo`, `finance_employee` ONLY (Sales & Admin excluded) |
| `employee_compensation` | ✅ | REVOKED | `organization_id = public.active_org_id()` | `ceo` ONLY |
| `expenses` | ✅ | REVOKED | Active org member | `ceo`, `cmo` (non-debt only), `finance_employee` |
| `opportunities` | ✅ | REVOKED | Active org member | `crm.view_all` roles; `sales_rep` strictly `owner_id = auth.uid()` |
| `messages` | ✅ | REVOKED | Active org member | Public channels OR explicit row in `channel_members` (no CEO bypass!) |
| `audit_logs` | ✅ | REVOKED | Active org member | SELECT: `ceo`, `admin`. UPDATE/DELETE: `USING (FALSE)` (immutable) |
| `permission_change_history` | ✅ | REVOKED | Active org member | `CHECK (actor_id <> target_employee_id)` |

## 2. Field-Level Access Control Matrix

| Entity | Sensitive Field(s) | Separated Table | CEO | CMO | Finance | Sales Mgr | Sales Rep | Prod Mgr | Employee | Admin |
|--------|--------------------|-----------------|:---:|:---:|:-------:|:---------:|:---------:|:--------:|:--------:|:-----:|
| Product | `manufacturing_cost_egp`, `min_authorized_price_egp` | `product_cost_versions` | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Product | `approved_selling_price_egp` | `product_price_versions` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| Finance | Personal Debt (`7,000 EGP`) | `debt_records` | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Finance | Marketing Spend (`8,269 EGP`) | `expenses` | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Employee | Salary & Contract | `employee_compensation` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Private Chat | Private Channel Messages | `channel_members` | Member Only | Member Only | Member Only | Member Only | Member Only | Member Only | Member Only | Member Only |
