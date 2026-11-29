import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { requireAuth } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";

export async function GET(req: Request) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  if (!q) return NextResponse.json({ results: [] });

  const like = `%${q}%`;
  const db = getDb();
  const results: Array<{ type: string; id: string; title: string; subtitle: string; section: string }> = [];

  // Tasks & Projects (always accessible to authenticated employees)
  const tasks = db
    .prepare("SELECT id, code, title, status FROM tasks WHERE title LIKE ? OR code LIKE ? LIMIT 6")
    .all(like, like) as Array<{ id: string; code: string; title: string; status: string }>;
  for (const t of tasks) {
    results.push({ type: "Task", id: t.id, title: `${t.code}: ${t.title}`, subtitle: t.status, section: "tasks" });
  }

  // Objectives
  const objs = db
    .prepare("SELECT id, title, level FROM objectives WHERE title LIKE ? LIMIT 5")
    .all(like) as Array<{ id: string; title: string; level: string }>;
  for (const o of objs) {
    results.push({ type: "Objective", id: o.id, title: o.title, subtitle: o.level, section: "okrs" });
  }

  // Products
  const prods = db
    .prepare("SELECT id, sku, name, name_ar FROM products WHERE name LIKE ? OR name_ar LIKE ? OR sku LIKE ? LIMIT 5")
    .all(like, like, like) as Array<{ id: string; sku: string; name: string; name_ar: string }>;
  for (const p of prods) {
    results.push({ type: "Product", id: p.id, title: `${p.sku} — ${p.name_ar}`, subtitle: p.name, section: "products" });
  }

  // CRM (permission-gated)
  if (hasPermission(auth.user.roles, "crm.view")) {
    const opps = db
      .prepare(
        `SELECT o.id, o.lead_code, a.business_name, o.sales_stage
         FROM opportunities o JOIN accounts a ON a.id = o.account_id
         WHERE a.business_name LIKE ? OR o.lead_code LIKE ? LIMIT 5`
      )
      .all(like, like) as Array<{ id: string; lead_code: string; business_name: string; sales_stage: string }>;
    for (const o of opps) {
      results.push({ type: "CRM", id: o.id, title: `${o.lead_code} — ${o.business_name}`, subtitle: o.sales_stage, section: "crm" });
    }
  }

  // Decisions (permission-gated)
  if (hasPermission(auth.user.roles, "decisions.view")) {
    const decs = db
      .prepare("SELECT id, title, status FROM decisions WHERE title LIKE ? LIMIT 5")
      .all(like) as Array<{ id: string; title: string; status: string }>;
    for (const d of decs) {
      results.push({ type: "Decision", id: d.id, title: d.title, subtitle: d.status, section: "decisions" });
    }
  }

  // Knowledge Base
  const kb = db
    .prepare("SELECT id, title, category FROM knowledge_pages WHERE title LIKE ? OR content LIKE ? LIMIT 5")
    .all(like, like) as Array<{ id: string; title: string; category: string }>;
  for (const k of kb) {
    results.push({ type: "Knowledge", id: k.id, title: k.title, subtitle: k.category, section: "knowledge" });
  }

  // Employees
  const emps = db
    .prepare("SELECT id, full_name, full_name_ar, job_title_ar FROM employees WHERE full_name LIKE ? OR full_name_ar LIKE ? LIMIT 5")
    .all(like, like) as Array<{ id: string; full_name: string; full_name_ar: string; job_title_ar: string }>;
  for (const e of emps) {
    results.push({ type: "Employee", id: e.id, title: `${e.full_name_ar} (${e.full_name})`, subtitle: e.job_title_ar, section: "employees" });
  }

  return NextResponse.json({ results });
}
