import { NextResponse } from "next/server";
import { getDb, newId } from "@/lib/db/client";
import { requireAuth, logAudit } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";
import { computeFinancialSummary } from "@/lib/engines/kpi-engine";

export async function GET() {
  const auth = await requireAuth("finance.view");
  if ("error" in auth) return auth.error;

  const canViewDebt = hasPermission(auth.user.roles, "finance.view_debt");
  const db = getDb();

  const org = db
    .prepare("SELECT confirmed_available_cash_egp FROM organizations WHERE id = ?")
    .get(auth.user.organizationId) as { confirmed_available_cash_egp: number | null } | undefined;

  // Never leak personal_debt rows to roles without finance.view_debt (e.g., CMO)
  const rawExpenses = db
    .prepare(
      canViewDebt
        ? "SELECT * FROM expenses ORDER BY entry_date DESC, created_at DESC"
        : "SELECT * FROM expenses WHERE classification <> 'personal_debt' ORDER BY entry_date DESC, created_at DESC"
    )
    .all() as Array<{ id: string; amount_egp: number; classification: string }>;

  const debtRecords = canViewDebt
    ? db
        .prepare("SELECT * FROM debt_records WHERE organization_id = ? ORDER BY created_at DESC")
        .all(auth.user.organizationId)
    : [];

  const receivables = db
    .prepare(
      `SELECT o.id, o.lead_code, a.business_name, o.invoice_id, o.due_egp, o.collected_egp, o.payment_status, o.won_date
       FROM opportunities o JOIN accounts a ON a.id = o.account_id
       WHERE o.due_egp IS NOT NULL OR o.collected_egp IS NOT NULL`
    )
    .all();

  const summary = computeFinancialSummary({
    approvedHistoricalBudget: 16000,
    expenses: rawExpenses,
    confirmedCash: org?.confirmed_available_cash_egp ?? null,
  });

  // Redact personal debt figures from summary if caller lacks finance.view_debt
  const safeSummary = canViewDebt
    ? summary
    : {
        ...summary,
        personalDebtTotal: null,
        remainingWithDebt: null,
      };

  return NextResponse.json({
    summary: safeSummary,
    expenses: rawExpenses,
    debtRecords: canViewDebt ? debtRecords : undefined,
    canViewDebt,
    receivables,
  });
}

export async function POST(req: Request) {
  const auth = await requireAuth("finance.manage");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  // Prevent mass-assignment / cross-org tampering
  if (body.organization_id && body.organization_id !== auth.user.organizationId) {
    logAudit({
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "AUTHZ_DENIED",
      entityType: "organization_isolation",
      entityId: String(body.organization_id),
    });
    return NextResponse.json({ error: "Forbidden — cross-organization write denied" }, { status: 403 });
  }

  if (body.classification === "personal_debt" && !hasPermission(auth.user.roles, "finance.view_debt")) {
    return NextResponse.json({ error: "Forbidden — debt_records permission required" }, { status: 403 });
  }

  const db = getDb();
  const id = newId("exp");
  const amt = Number(body.amount_egp);
  if (!Number.isFinite(amt) || amt <= 0) {
    return NextResponse.json({ error: "Amount must be greater than 0 EGP" }, { status: 400 });
  }

  db.prepare(`
    INSERT INTO expenses (
      id, title, category, classification, amount_egp, entry_date,
      payment_status, approval_status, owner_id, evidence, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)
  `).run(
    id,
    body.title,
    body.category || "Operations",
    body.classification || "marketing_expense",
    amt,
    body.entry_date || new Date().toISOString().slice(0, 10),
    body.payment_status || "unverified",
    auth.user.id,
    body.evidence || "",
    body.notes || ""
  );

  logAudit({
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: "EXPENSE_CREATED",
    entityType: "expense",
    entityId: id,
    details: { title: body.title, amount_egp: amt, classification: body.classification },
  });
  return NextResponse.json({ ok: true, id }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth("finance.approve");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();

  if (body.type === "confirmed_cash") {
    const val =
      body.confirmed_available_cash_egp === null || body.confirmed_available_cash_egp === ""
        ? null
        : Number(body.confirmed_available_cash_egp);
    db.prepare(
      "UPDATE organizations SET confirmed_available_cash_egp = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(val, auth.user.organizationId);
    logAudit({
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "CONFIRMED_CASH_UPDATED",
      entityType: "organization",
      entityId: auth.user.organizationId,
      details: { confirmed_available_cash_egp: val },
    });
    return NextResponse.json({ ok: true });
  }

  db.prepare(`
    UPDATE expenses
    SET approval_status = COALESCE(?, approval_status),
        payment_status = COALESCE(?, payment_status)
    WHERE id = ?
  `).run(body.approval_status ?? null, body.payment_status ?? null, body.id);

  logAudit({
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: "EXPENSE_UPDATED",
    entityType: "expense",
    entityId: body.id,
    details: body,
  });
  return NextResponse.json({ ok: true });
}
