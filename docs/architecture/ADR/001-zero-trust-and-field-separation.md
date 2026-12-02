# ADR-001: Zero-Trust Authorization & Field-Level Table Separation

**Status:** Accepted & Implemented  
**Date:** 2026-12-02  
**Context:** Mandatory Architecture, Data Integrity & Security Override

## 1. Existing Specification vs. Identified Problem
- **Initial implementation:** `/api/finance` returned `personal_debt` entries in the same `expenses` query to CMO; `/api/executive` checked authentication without `executive.view`; private channels allowed automatic CEO bypass; Sales Reps could read all CRM opportunities.
- **Problem:** Violated Zero-Trust least-privilege boundaries (CMO viewing personal debt, CEO reading unjoined private chats, Sales Rep IDOR exposure, and missing live membership revocation for suspended accounts).

## 2. Decision & Implemented Changes
1. **Separated Sensitive Tables:** Created `debt_records`, `product_cost_versions`, `product_price_versions`, `employee_compensation`, `organization_memberships`, `channel_members`, and `permission_change_history` in both local SQLite (`src/lib/db/schema.ts`) and PostgreSQL (`supabase/migrations/003_security_override_schema.sql`, `004_strict_rls_policies.sql`).
2. **Default-Deny RBAC + Record Scoping:** Split `crm.view` / `crm.view_all`, `tasks.view` / `tasks.view_all`, and `finance.view` / `finance.view_debt`. Enforced `hr.view_compensation` (CEO only) and `canModifyUserRole()` (blocks self-privilege escalation).
3. **Live Membership Verification:** `resolveUserByEmployeeId()` checks `employees.is_active = 1` AND `organization_memberships.status = 'active'` on every request so suspended users are immediately blocked.
4. **Immutable Audit Trail:** Every `403` writes an `AUTHZ_DENIED` audit log entry; `DELETE`/`PATCH` on `audit_logs` is rejected at both API and PostgreSQL RLS layers.

## 3. Risks & Acceptance Criteria
- **Risk:** Over-restrictive rules could block legitimate CMO budget reviews.
- **Mitigation:** CMO retains `finance.view` for marketing expenses (`8,269 EGP`) while `debt_records` (`7,000 EGP`) and `remainingWithDebt` are redacted server-side. Verified by automated positive & negative test suites.
