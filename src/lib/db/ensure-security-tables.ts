// SUB ZERO X OS — Idempotent Security & Override Seed Extension
// Populates Field-Level Security tables, explicit channel memberships, organization memberships,
// separated debt_records, invoice/payment_allocation for HIST-001, and planning discrepancy DQ issues.

import type { DatabaseSync } from "node:sqlite";

export function ensureSecuritySeed(db: DatabaseSync): void {
  const orgId = "org-subzerox";

  // 1. Ensure production_manager and cto roles exist
  db.prepare(
    `INSERT OR IGNORE INTO roles (id, name, name_ar, description)
     VALUES ('role-prod', 'production_manager', 'مدير الإنتاج', 'Authorized product specifications, production orders, capacity')`
  ).run();
  db.prepare(
    `INSERT OR IGNORE INTO roles (id, name, name_ar, description)
     VALUES ('role-cto', 'cto', 'المدير التقني (CTO)', 'Chief Technology Officer — system architecture, security, user approvals')`
  ).run();

  // 1b. Configure requested primary executive accounts:
  // Account 1: CEO — Mostafa Halel (full permissions)
  db.prepare(`
    UPDATE employees
    SET email = 'mostafa.halel@subzerox.eg',
        full_name = 'Mostafa Halel',
        full_name_ar = 'مصطفى هليل',
        job_title = 'Chief Executive Officer (CEO)',
        job_title_ar = 'المدير التنفيذي (CEO)'
    WHERE id = 'emp-ceo'
  `).run();

  // Account 2: CMO & CTO — Ahmed Mohamady
  db.prepare(`
    UPDATE employees
    SET email = 'ahmed.mohamady@subzerox.eg',
        full_name = 'Ahmed Mohamady',
        full_name_ar = 'أحمد محمدي',
        job_title = 'CMO & CTO',
        job_title_ar = 'مدير التسويق والمدير التقني (CMO & CTO)'
    WHERE id = 'emp-cmo'
  `).run();
  db.prepare("INSERT OR IGNORE INTO employee_roles (employee_id, role_id) VALUES ('emp-cmo', 'role-cto')").run();

  // 1c. Remove/offboard the 5 non-real seeded placeholder accounts so only real leadership starts active
  const placeholderIds = ["emp-sales", "emp-fin", "emp-mkt", "emp-emp", "emp-admin"];
  for (const pid of placeholderIds) {
    db.prepare("UPDATE tasks SET assignee_id = 'emp-cmo' WHERE assignee_id = ?").run(pid);
    db.prepare("UPDATE objectives SET owner_id = 'emp-ceo' WHERE owner_id = ?").run(pid);
    db.prepare("UPDATE opportunities SET owner_id = 'emp-cmo' WHERE owner_id = ?").run(pid);
    db.prepare("UPDATE employees SET is_active = 0, availability_status = 'offboarded' WHERE id = ?").run(pid);
    db.prepare(
      "INSERT OR REPLACE INTO organization_memberships (id, organization_id, employee_id, status) VALUES (?, ?, ?, 'offboarded')"
    ).run(`om-${pid}`, orgId, pid);
  }

  // 2. Ensure organization_memberships exist for all seeded employees
  const emps = db.prepare("SELECT id, organization_id, is_active FROM employees").all() as Array<{
    id: string;
    organization_id: string;
    is_active: number;
  }>;
  const insMem = db.prepare(
    `INSERT OR IGNORE INTO organization_memberships (id, organization_id, employee_id, status)
     VALUES (?, ?, ?, ?)`
  );
  for (const e of emps) {
    insMem.run(`om-${e.id}`, e.organization_id, e.id, e.is_active ? "active" : "suspended");
  }

  // 3. Separated debt_records table (strictly isolated from marketing expenses & denied to CMO)
  db.prepare(
    `INSERT OR IGNORE INTO debt_records (
      id, organization_id, title, debtor_description, amount_egp,
      settlement_status, is_marketing_expense, notes, source_file, source_sheet, source_row
    ) VALUES (
      'debt-hist-1', ?, 'مديونية شخصية تاريخية (مفصولة عن التسويق)',
      'Historical personal debt recorded separately from company marketing budget',
      7000, 'unsettled', 0,
      'Conditional accounting balance: 7,731 EGP before settlement vs 731 EGP after settlement. Neither confirms current available cash.',
      'SUB_ZERO_X_KPI_Dashboard.xlsx', 'Budget audit', 8
    )`
  ).run(orgId);

  // 4. Explicit channel_members for private channels (Override §4 & §9: private-by-default)
  const insChMem = db.prepare(
    `INSERT OR IGNORE INTO channel_members (channel_id, employee_id, role_in_channel) VALUES (?, ?, 'member')`
  );
  // #management members: CEO, CMO, Finance
  for (const empId of ["emp-ceo", "emp-cmo", "emp-fin"]) {
    insChMem.run("ch-management", empId);
  }
  // #finance members: CEO, Finance (CMO intentionally NOT in private #finance channel unless granted)
  for (const empId of ["emp-ceo", "emp-fin"]) {
    insChMem.run("ch-finance", empId);
  }

  // 5. Separated Invoice & Historical Collection Observation for HIST-001 (أثماري)
  db.prepare(
    `INSERT OR IGNORE INTO invoices (id, organization_id, opportunity_id, invoice_number, total_due_egp, issued_date, status, source_file)
     VALUES ('inv-2611111', ?, 'opp-hist-001', '2611111', 21450, '2026-11-11', 'partially_observed', 'SUB_ZERO_X_CRM.xlsx')`
  ).run(orgId);

  db.prepare(
    `INSERT OR IGNORE INTO payment_allocations (id, organization_id, invoice_id, amount_egp, allocated_date, is_verified, notes)
     VALUES ('pa-hist-001', ?, 'inv-2611111', 4600, '2026-11-11', 0, 'Historical collection observed at registration; remaining 16,850 EGP is NOT a verified current balance')`
  ).run(orgId);

  // 6. Seed known planning discrepancies from Prompt §11 into Data Quality Center
  const discrepancies = [
    [
      "dq-8",
      "تعارض تخطيطي: هدف الشهر الأول (160 حساب) مقابل مجموع الأسابيع الأربعة (145 حساب)",
      "medium",
      "conflicting",
      "Planning",
      "90-Day Roadmap Weeks 1–4",
      "هدف تعريف الحسابات الشهري هو 160 حساباً، بينما مجموع أهداف الأسابيع الأربعة الأولى في خطة التنفيذ يساوي 145 حساباً. محفوظ لمراجعة الإدارة دون تعديل صامت للمصدر.",
      "SUB_ZERO_X_90_Day_Execution.xlsx",
      "90-Day Roadmap",
      2,
    ],
    [
      "dq-9",
      "تجاوز ساعات المحتوى للأسبوع الأول (8 ساعات مخططة مقابل سقف 6 ساعات أسبوعياً)",
      "medium",
      "conflicting",
      "Content Studio",
      "30-Day Content Days 1–7",
      "خطة المحتوى للأسبوع الأول قد تتطلب 8 ساعات إنتاج بينما السقف المقترح هو 6 ساعات أسبوعياً. يتطلب مراجعة سعة الإنتاج أو تقليص النطاق.",
      "SUB_ZERO_X_90_Day_Execution.xlsx",
      "30-Day Content",
      2,
    ],
    [
      "dq-10",
      "اختلاف معدل التأهيل بين سيناريوهات الاستحواذ الشهرية ومحاكي الإيرادات",
      "medium",
      "conflicting",
      "KPI / Forecast",
      "Forecast assumptions vs Master Plan",
      "تستخدم سيناريوهات الاستحواذ الشهرية ومحاكي عكس هندسة الإيرادات معدلات تأهيل مختلفة. يجب توحيد الفرضية عند المراجعة الشهرية.",
      "SUB_ZERO_X_KPI_Dashboard.xlsx",
      "Forecast assumptions",
      2,
    ],
    [
      "dq-11",
      "تحذير حجم العينة: نسبة الفوز التاريخية 100% ناتجة عن صفقة واحدة فقط (n=1)",
      "low",
      "unverified",
      "CRM Analytics",
      "HIST-001 (أثماري)",
      "نسبة الفوز التاريخية (100%) مبنية على صفقة واحدة فقط مسجلة (أثماري) ولا تمثل معدل إغلاق إحصائي موثوق.",
      "SUB_ZERO_X_CRM.xlsx",
      "Pipeline",
      2,
    ],
  ];

  const insDq = db.prepare(`
    INSERT OR IGNORE INTO data_quality_issues (
      id, title, severity, category, entity_type, entity_ref, description,
      source_file, source_sheet, source_row, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')
  `);
  for (const d of discrepancies) {
    insDq.run(...d);
  }
}
