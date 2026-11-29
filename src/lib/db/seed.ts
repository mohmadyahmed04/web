// SUB ZERO X OS — Idempotent Source-Document Seeder
// Ingests all 4 real source documents from src/data/seed_source_data.json into SQLite.

import bcrypt from "bcryptjs";
import seedBundle from "@/data/seed_source_data.json";
import type { DatabaseSync } from "node:sqlite";

export function seedIfNeeded(db: DatabaseSync): void {
  const existing = db.prepare("SELECT COUNT(*) as c FROM organizations").get() as { c: number };
  if (existing.c > 0) return;

  const orgId = "org-subzerox";
  const passwordHash = bcrypt.hashSync("SubZeroX@2026", 10);

  db.exec("BEGIN TRANSACTION");
  try {
    // 1. Organization (Vision & Mission marked as proposed drafts pending approval)
    db.prepare(`
      INSERT INTO organizations (
        id, name, tagline, industry, market, currency, timezone, sales_whatsapp,
        vision_text, vision_status, mission_text, mission_status, strategic_period,
        marketing_weekly_hours_cap, content_weekly_hours_cap, content_daily_hours_cap,
        monthly_manufacturing_capacity, confirmed_available_cash_egp
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      orgId,
      "SUB ZERO X",
      "From Strategy to Execution.",
      "Commercial Refrigeration Manufacturing",
      "Egypt (B2B)",
      "EGP",
      "Africa/Cairo",
      "+201041899129",
      "أن تصبح SUB ZERO X من العلامات الصناعية المصرية الموثوقة في حلول التبريد التجاري، من خلال تطوير منتجات مناسبة لاحتياجات السوق وبناء شبكة توزيع وخدمات مستدامة.",
      "draft",
      "تصنيع وتوفير حلول تبريد تجاري تساعد أصحاب المشروعات على تجهيز أنشطتهم وتحسين عمليات العرض والتبريد، من خلال فهم احتياجاتهم وتقديم منتجات وخدمات موثوقة.",
      "draft",
      "90-Day Sales-Led Transformation (Dec 2026 – Feb 2027)",
      30,
      6,
      2,
      15,
      null
    );

    // 2. Configurable Departments
    const depts = [
      ["dept-exec", "Executive Management", "الإدارة التنفيذية", "Strategic direction, governance, capital allocation"],
      ["dept-mkt", "Marketing", "التسويق والنمو", "B2B demand generation, content, experiments, attribution"],
      ["dept-sales", "Sales", "المبيعات", "Pipeline execution, quotations, follow-ups, closing"],
      ["dept-prod", "Production", "الإنتاج والتصنيع", "Manufacturing capacity, BOM costs, QC, delivery schedules"],
      ["dept-fin", "Finance", "المالية", "Budgets, collections, receivables, contribution margins"],
      ["dept-ops", "Operations", "العمليات", "Logistics, installations, supply chain"],
      ["dept-cs", "Customer Service", "خدمة العملاء وما بعد البيع", "Warranty, after-sales support, referrals"],
      ["dept-dist", "Distribution", "التوزيع والشراكات", "Refrigeration traders, distributors, fit-out partners"],
    ];
    const insDept = db.prepare(
      "INSERT INTO departments (id, organization_id, name, name_ar, description) VALUES (?, ?, ?, ?, ?)"
    );
    for (const [id, name, nameAr, desc] of depts) {
      insDept.run(id, orgId, name, nameAr, desc);
    }

    // 3. Roles
    const roles = [
      ["role-ceo", "ceo", "المدير التنفيذي (CEO)", "Full company-wide strategic and operational authority"],
      ["role-cmo", "cmo", "مدير التسويق والنمو (CMO)", "Marketing, growth, CRM visibility, experiments, team objectives"],
      ["role-dept", "department_manager", "مدير قسم", "Department objectives, projects, tasks, team reports"],
      ["role-sm", "sales_manager", "مدير المبيعات", "Full CRM, lead gen, partnerships, quotations"],
      ["role-sr", "sales_rep", "مسؤول مبيعات", "Assigned CRM accounts, follow-ups, quotations"],
      ["role-me", "marketing_employee", "مسؤول تسويق", "Content studio, experiments, lead generation"],
      ["role-fin", "finance_employee", "مسؤول مالية", "Budgets, expenses, collections, manufacturing cost access"],
      ["role-emp", "general_employee", "موظف", "My Workspace, assigned objectives, tasks, authorized channels"],
      ["role-admin", "admin", "مدير النظام", "Technical and permission management (least privilege)"],
    ];
    const insRole = db.prepare("INSERT INTO roles (id, name, name_ar, description) VALUES (?, ?, ?, ?)");
    for (const [id, name, nameAr, desc] of roles) {
      insRole.run(id, name, nameAr, desc);
    }

    // 4. Seeded Employees (demonstrating multi-role capability)
    const employees = [
      ["emp-ceo", "ceo@subzerox.eg", "Ahmed El-Sayed", "أحمد السيد", "Chief Executive Officer", "المدير التنفيذي", "dept-exec", null, 45, "Strategic approvals, capital allocation, manufacturing & pricing sign-off", ["role-ceo"]],
      ["emp-cmo", "cmo@subzerox.eg", "Mohamed Tarek", "محمد طارق", "Chief Marketing & Growth Officer", "مدير التسويق والنمو", "dept-mkt", "emp-ceo", 30, "Sales-led B2B growth system, 90-day roadmap, experiments, CRM alignment", ["role-cmo"]],
      ["emp-sales", "sales@subzerox.eg", "Karim Hassan", "كريم حسن", "Sales & Distribution Manager", "مدير المبيعات والتوزيع", "dept-sales", "emp-ceo", 40, "B2B pipeline, quotations, distributor onboarding, follow-up compliance", ["role-sm", "role-sr"]],
      ["emp-fin", "finance@subzerox.eg", "Nourhan Adel", "نورهان عادل", "Finance & Cost Controller", "مسؤول المالية والتكاليف", "dept-fin", "emp-ceo", 40, "Budget governance, BOM cost verification, collections, receivables audit", ["role-fin"]],
      ["emp-mkt", "marketing@subzerox.eg", "Youssef Nabil", "يوسف نبيل", "Growth & Content Specialist", "أخصائي النمو والمحتوى", "dept-mkt", "emp-cmo", 30, "30-day proof content, lead research, WhatsApp conversion tracking", ["role-me"]],
      ["emp-emp", "employee@subzerox.eg", "Mostafa Mahmoud", "مصطفى محمود", "Production & Technical Coordinator", "منسق الإنتاج والفني", "dept-prod", "emp-ceo", 40, "SKU specs verification, factory QC, delivery scheduling, warranty", ["role-emp"]],
      ["emp-admin", "admin@subzerox.eg", "System Administrator", "مدير النظام", "IT & Security Administrator", "مدير الأنظمة والصلاحيات", "dept-ops", "emp-ceo", 40, "RBAC permissions, data imports, security & audit governance", ["role-admin"]],
    ] as const;

    const insEmp = db.prepare(`
      INSERT INTO employees (
        id, organization_id, email, password_hash, full_name, full_name_ar,
        job_title, job_title_ar, department_id, manager_id, weekly_capacity_hours, responsibilities
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insEmpRole = db.prepare("INSERT INTO employee_roles (employee_id, role_id) VALUES (?, ?)");
    for (const e of employees) {
      insEmp.run(e[0], orgId, e[1], passwordHash, e[2], e[3], e[4], e[5], e[6], e[7], e[8], e[9]);
      for (const rId of e[10]) {
        insEmpRole.run(e[0], rId);
      }
    }

    // 5. Strategic Pillars (6 suggested pillars)
    const pillars = [
      ["pil-1", "P1", "Profitable Business Growth", "نمو تجاري مربح", "Transition from vanity output to verified contribution margin and collected revenue.", "emp-ceo", 1],
      ["pil-2", "P2", "Customer Acquisition & Sales", "استقطاب العملاء والمبيعات", "Build a predictable, signal-driven B2B sales pipeline for commercial refrigeration.", "emp-cmo", 2],
      ["pil-3", "P3", "Distribution & Partnerships", "التوزيع والشراكات", "Develop active refrigeration traders, distributors, and fit-out partners.", "emp-sales", 3],
      ["pil-4", "P4", "Brand Trust & Customer Experience", "ثقة العلامة وتجربة العميل", "Replace generic posts with factory proof, clear technical specs, and warranty reliability.", "emp-cmo", 4],
      ["pil-5", "P5", "Operational Efficiency", "الكفاءة التشغيلية", "Align sales promises with verified BOM costs, stock levels, and production capacity.", "emp-emp", 5],
      ["pil-6", "P6", "Data-Driven Management", "الإدارة القائمة على البيانات", "Enforce CRM discipline, clean attribution, and weekly management governance.", "emp-fin", 6],
    ];
    const insPillar = db.prepare(`
      INSERT INTO strategic_pillars (id, organization_id, code, title, title_ar, description, owner_id, sort_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const p of pillars) {
      insPillar.run(p[0], orgId, p[1], p[2], p[3], p[4], p[5], p[6]);
    }

    // 6. Strategy Sections from SUB_ZERO_X_Master_Plan.docx (24 sections)
    const insStrat = db.prepare(`
      INSERT INTO strategies (id, organization_id, slug, category, title, content, version, status, owner_id, source_file)
      VALUES (?, ?, ?, ?, ?, ?, 1, 'draft', ?, ?)
    `);
    const insStratVer = db.prepare(`
      INSERT INTO strategy_versions (id, strategy_id, version, title, content, changed_by)
      VALUES (?, ?, 1, ?, ?, ?)
    `);
    const insKb = db.prepare(`
      INSERT INTO knowledge_pages (id, category, title, content, author_id, status, source_file)
      VALUES (?, ?, ?, ?, ?, 'approved', ?)
    `);

    seedBundle.strategy_sections.forEach((sec, idx) => {
      const id = `strat-${idx + 1}`;
      const slug = `section-${idx + 1}`;
      const cat = idx < 4 ? "Master Strategy" : idx < 10 ? "Market & Positioning" : idx < 16 ? "Growth & Channels" : "Execution & Governance";
      insStrat.run(id, orgId, slug, cat, sec.title, sec.body || sec.title, "emp-cmo", sec.source_file);
      insStratVer.run(`sv-${idx + 1}`, id, sec.title, sec.body || sec.title, "emp-cmo");
      if (idx < 8) {
        insKb.run(`kb-mp-${idx + 1}`, "Company Strategy", sec.title, sec.body || sec.title, "emp-cmo", sec.source_file);
      }
    });

    // Additional operational Knowledge Base pages
    const extraKb = [
      ["kb-sop-1", "Standard Operating Procedures", "بروتوكول متابعة عروض الأسعار (2 / 5 / 10 أيام)", "اليوم 2: تأكيد الاستلام ومطابقة المقاسات.\nاليوم 5: معالجة الاعتراضات الفنية أو السعرية.\nاليوم 10: طلب القرار النهائي أو التحويل إلى قائمة الرعاية (Nurture) بإذن العميل.", "emp-sales", "SUB_ZERO_X_Master_Plan.docx"],
      ["kb-sales-1", "Sales Scripts", "قائمة التأهيل الإلزامية (5 أسئلة قبل عرض السعر)", "1. نوع النشاط والمدينة (نطاق الخدمة).\n2. المقاس والسعة المطلوبة.\n3. موعد الشراء أو الافتتاح التقديري.\n4. صاحب قرار الشراء.\n5. عدد الوحدات المطلوبة (تاجر جملة أم نشاط فردي).", "emp-sales", "SUB_ZERO_X_CRM.xlsx"],
      ["kb-prod-1", "Product Specifications", "إرشادات التحقق من مواصفات SKU والتكلفة", "لا يُسمح باقتباس أسعار أو خصومات جملة قبل اعتماد BOM والتكلفة الحقيقية والطاقة الإنتاجية المتاحة ومدة التوريد من الإدارة والإنتاج.", "emp-emp", "SUB_ZERO_X_Master_Plan.docx"],
    ];
    for (const k of extraKb) {
      insKb.run(k[0], k[1], k[2], k[3], k[4], k[5]);
    }

    // 7. Objectives & Key Results (Hierarchy: Company -> Department -> Key Results)
    const objectives = [
      ["obj-1", "pil-1", null, "dept-exec", "emp-ceo", "quarterly", "تحقيق نمو مبيعات مربح وقابل للقياس خلال 90 يوماً", "الانتقال من النشر العشوائي إلى نظام مبيعات B2B موثق يربط كل فرصة بالتحصيل والهامش.", "تثبيت اقتصاديات الوحدة قبل أي توسع إعلاني مدفوع.", "2026-12-01", "2027-02-28", 0, 3, 0, "Won Deals (Base 90d)", 0, "تأخر اعتماد التكاليف أو الطاقة الإنتاجية", "اعتماد BOM والكتالوج في الأسبوع الأول", "on_track", 1],
      ["obj-2", "pil-2", "obj-1", "dept-mkt", "emp-cmo", "monthly", "توليد فرص B2B مؤهلة لقطاعي التجار والسوبر ماركت", "توليد 12 فرصة مؤهلة في الشهر الأول، 18 في الثاني، 24 في الثالث وفق افتراض Base.", "التركيز على الشرائح ذات أعلى احتمالية شراء وتكرار.", "2026-12-01", "2026-12-31", 1, 12, 0, "Qualified Opportunities", 0, "ضعف جودة الأرقام المعلنة أو عدم رد التجار", "قائمة أسبوعية 30-45 حساباً موثقاً", "on_track", 1],
      ["obj-3", "pil-3", "obj-1", "dept-dist", "emp-sales", "quarterly", "تفعيل شبكة تجار التبريد وشركاء التجهيز التجاري", "التواصل مع تجار التبريد ومجهزي المحلات وعقد اجتماعات شراكة وطلبات تجريبية.", "تخفيض CAC وزيادة حجم الطلبات المتكررة.", "2026-12-01", "2027-02-28", 0, 10, 0, "Active Partners/Meetings", 0, "تضارب القنوات السعرية مع البيع المباشر", "اعتماد شروط الجملة وعدم الحصرية", "on_track", 1],
      ["obj-4", "pil-6", "obj-1", "dept-fin", "emp-fin", "monthly", "إغلاق فجوات البيانات المالية والتكاليف في الأسبوع الأول", "حصر فواتير 6 أشهر، تكلفة التصنيع BOM لكل SKU، وفصل المديونية الشخصية عن الميزانية.", "منع اتخاذ قرارات تسعير أو إنفاق على بيانات غير مؤكدة.", "2026-12-01", "2026-12-14", 0, 100, 35, "% Data Completeness", 0, "تأخر استلام فواتير سابقة أو جرد المخزون", "تعاون الإدارة والمصنع", "at_risk", 0],
    ];
    const insObj = db.prepare(`
      INSERT INTO objectives (
        id, organization_id, pillar_id, parent_objective_id, department_id, owner_id, level,
        title, description, justification, start_date, deadline, baseline_value, target_value,
        current_value, unit, budget_egp, risks, dependencies, status, is_assumption, source_file
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'SUB_ZERO_X_Master_Plan.docx')
    `);
    for (const o of objectives) {
      insObj.run(o[0], orgId, o[1], o[2], o[3], o[4], o[5], o[6], o[7], o[8], o[9], o[10], o[11], o[12], o[13], o[14], o[15], o[16], o[17], o[18], o[19]);
    }

    const krs = [
      ["kr-1", "obj-1", "إغلاق 3 صفقات B2B مربحة بحلول اليوم 90 (افتراض Base)", "صفقات", 0, 3, 0, 0.4, "emp-sales", 1],
      ["kr-2", "obj-1", "الالتزام بنسبة متابعة ≥90% لكل الفرص المفتوحة في الـ CRM", "%", 0, 90, 0, 0.3, "emp-sales", 1],
      ["kr-3", "obj-1", "اعتماد تكلفة التصنيع وسعر البيع الأدنى لـ ≥80% من موديلات SKU", "%", 0, 80, 15, 0.3, "emp-fin", 0],
      ["kr-4", "obj-2", "توليد 12 فرصة مؤهلة في الشهر الأول (افتراض Base)", "فرصة مؤهلة", 1, 12, 0, 0.5, "emp-cmo", 1],
      ["kr-5", "obj-2", "إرسال 7 عروض أسعار معتمدة خلال الشهر الأول", "عرض سعر", 1, 7, 0, 0.5, "emp-sales", 1],
      ["kr-6", "obj-3", "تأهيل 10 شركاء تجهيز وتجار تبريد وإجراء اجتماعات عمل", "شريك", 0, 10, 0, 1.0, "emp-sales", 1],
      ["kr-7", "obj-4", "تأكيد الرصيد النقدي الفعلي المتاح وفصل مديونية 7,000 ج.م", "%", 0, 100, 50, 1.0, "emp-fin", 0],
    ];
    const insKr = db.prepare(`
      INSERT INTO key_results (id, objective_id, title, metric_unit, baseline_value, target_value, current_value, weight, owner_id, is_assumption)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const kr of krs) {
      insKr.run(kr[0], kr[1], kr[2], kr[3], kr[4], kr[5], kr[6], kr[7], kr[8], kr[9]);
    }

    // 8. 13-Week 90-Day Roadmap -> Projects + Tasks
    const insProj = db.prepare(`
      INSERT INTO projects (
        id, organization_id, objective_id, name, phase, phase_ar, week_number,
        description, deliverables, owner_id, start_date, end_date, planned_hours,
        actual_hours, planned_budget_egp, kpi_target, status, source_file, source_sheet, source_row
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)
    `);
    const insTask = db.prepare(`
      INSERT INTO tasks (
        id, code, organization_id, project_id, objective_id, title, description,
        status, priority, assignee_id, reviewer_id, start_date, due_date,
        estimated_hours, actual_hours, expected_deliverable, acceptance_criteria,
        raci_r, raci_a, raci_c, raci_i, source_file, source_sheet, source_row
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    let taskSeq = 1;
    for (const wk of seedBundle.roadmap_weeks) {
      const projId = `proj-w${wk.week}`;
      const objId = wk.week <= 4 ? "obj-2" : wk.week <= 8 ? "obj-3" : "obj-1";
      const budgetNum = Number(wk.budget_egp) || 0;
      const status = wk.week === 1 ? "active" : "planned";
      insProj.run(
        projId, orgId, objId,
        `الأسبوع ${wk.week}: ${wk.objective}`,
        wk.phase, wk.phase_ar, wk.week,
        wk.tasks_summary || "", wk.deliverables || "",
        "emp-cmo", wk.start_date, wk.end_date, wk.hours, budgetNum,
        `${wk.kpi || ""} ${wk.target ? `— ${wk.target}` : ""}`.trim(),
        status, wk.source_file, wk.source_sheet, wk.source_row
      );

      // Split week's semicolon-separated tasks into individual actionable tasks
      const parts = (wk.tasks_summary || "").split("؛").map((s: string) => s.trim()).filter(Boolean);
      const hrsPerTask = parts.length > 0 ? Math.round((wk.hours / parts.length) * 10) / 10 : wk.hours;
      for (let i = 0; i < parts.length; i++) {
        const tCode = `SZX-${String(taskSeq).padStart(3, "0")}`;
        const assignee = parts[i].includes("تكلفة") || parts[i].includes("فواتير") ? "emp-fin"
          : parts[i].includes("شركاء") || parts[i].includes("تجار") || parts[i].includes("عروض") ? "emp-sales"
          : parts[i].includes("مخزون") || parts[i].includes("تسليم") ? "emp-emp"
          : "emp-cmo";
        const tStatus = wk.week === 1 && i === 0 ? "in_progress" : wk.week === 1 ? "todo" : "backlog";
        const prio = wk.week <= 2 ? "high" : "medium";
        insTask.run(
          `task-${taskSeq}`, tCode, orgId, projId, objId,
          parts[i],
          `جزء من خطة الأسبوع ${wk.week} (${wk.objective}) — المخرج المتوقع: ${wk.deliverables || "مستند موثق"}`,
          tStatus, prio, assignee, "emp-ceo",
          wk.start_date, wk.end_date, hrsPerTask,
          wk.deliverables || "",
          wk.success_criteria || "توثيق الدليل واعتماد المراجع",
          assignee, "emp-ceo", "emp-cmo", "emp-fin",
          wk.source_file, wk.source_sheet, wk.source_row
        );
        taskSeq++;
      }
    }

    // 9. All 88 KPIs from SUB_ZERO_X_KPI_Dashboard.xlsx
    const insKpi = db.prepare(`
      INSERT INTO kpi_definitions (
        id, code, name, category, definition, formula_basis, baseline_raw,
        con_30, con_60, con_90, base_30, base_60, base_90, agg_30, agg_60, agg_90,
        actual_30, actual_60, actual_90, data_source, frequency, owner_role,
        green_threshold, yellow_threshold, red_threshold, corrective_action,
        source_file, source_sheet, source_row
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const k of seedBundle.kpis) {
      insKpi.run(
        `kpi-${k.code.toLowerCase()}`, k.code, k.name, k.category, k.definition, k.formula_basis, k.baseline_raw,
        k.con_30, k.con_60, k.con_90, k.base_30, k.base_60, k.base_90, k.agg_30, k.agg_60, k.agg_90,
        k.actual_30, k.actual_60, k.actual_90, k.data_source, k.frequency, k.owner_role,
        k.green_threshold, k.yellow_threshold, k.red_threshold, k.corrective_action,
        k.source_file, k.source_sheet, k.source_row
      );
    }

    // 10. Historical Metrics (12 rows, preserving distinct reporting periods)
    const insHist = db.prepare(`
      INSERT INTO historical_metrics (id, period, metric, value, notes, source_file, source_sheet, source_row)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    seedBundle.historical_metrics.forEach((h, i) => {
      insHist.run(`hist-${i + 1}`, h.period, h.metric, h.value, h.notes, h.source_file, h.source_sheet, h.source_row);
    });

    // 11. Products (7 Core Commercial Refrigeration Categories — unverified specs/costs flagged for Week 1 audit)
    const products = [
      ["prod-1", "SZX-BEV-1D-327", "Single-Door Beverage Display", "ثلاجة عرض مشروبات باب واحد", "327L Commercial", "Beverage Display", "TBD — Verify Week 1", "327L", "TBD", "R134a / Verify", "Insulated Double Glass", "Fan-Assisted", "TBD — Management Sign-off", null, 21450, null, null, null, "Supermarkets, Mini-Markets, Cafés, Traders", 0, 0],
      ["prod-2", "SZX-BEV-2D-671", "Double-Door Beverage Display", "ثلاجة عرض مشروبات بابين", "671L Commercial", "Beverage Display", "TBD — Verify Week 1", "671L", "TBD", "R134a / Verify", "Insulated Double Glass", "Fan-Assisted", "TBD — Management Sign-off", null, null, null, null, null, "Supermarkets, Distributors, Restaurants", 0, 0],
      ["prod-3", "SZX-CHS-150", "Cheese & Dairy Display", "ثلاجة عرض جبن وألبان", "150cm Curved Glass", "Cheese Display", "150 cm (Verify)", "TBD", "TBD", "Verify", "Stainless Steel + Curved Glass", "Static / Ventilated", "TBD — Management Sign-off", null, null, null, null, null, "Cheese Retailers, Supermarkets", 0, 0],
      ["prod-4", "SZX-BCH-200", "Butcher & Meat Display", "ثلاجة عرض جزارة ولحوم", "200cm Heavy Duty", "Butcher Display", "TBD — Verify Week 1", "TBD", "TBD", "Verify", "Food-Grade 304 Stainless", "High-Humidity Cooling", "TBD — Management Sign-off", null, null, null, null, null, "Butchers, Meat Markets", 0, 0],
      ["prod-5", "SZX-BKR-150", "Bakery & Dessert Display", "ثلاجة عرض حلواني ومخبوزات", "150cm Multi-Tier", "Bakery Display", "TBD — Verify Week 1", "TBD", "TBD", "Verify", "Heated Anti-Fog Glass", "Ventilated Precision", "TBD — Management Sign-off", null, null, null, null, null, "Bakeries, Dessert Shops, Cafés", 0, 0],
      ["prod-6", "SZX-FRZ-V1", "Vertical Commercial Freezer", "فريزر رأسي تجاري", "Vertical Glass/Solid", "Vertical Freezers", "TBD — Verify Week 1", "TBD", "TBD", "Verify", "Heavy Insulation", "No-Frost / Static", "TBD — Management Sign-off", null, null, null, null, null, "Supermarkets, Restaurants, Traders", 0, 0],
      ["prod-7", "SZX-CUST-00", "Custom Commercial Cooling Solution", "حلول تبريد تجارية مخصصة", "Custom Spec", "Custom Cooling", "Per Site Inspection", "Custom", "Per Spec", "Per Spec", "Custom Commercial", "Engineered", "Per Contract", null, null, null, null, null, "Commercial Fit-out Partners, Large Projects", 0, 0],
    ];
    const insProd = db.prepare(`
      INSERT INTO products (
        id, sku, name, name_ar, model, category, dimensions, capacity_liters,
        compressor, refrigerant, materials, cooling_system, warranty,
        manufacturing_cost_egp, approved_selling_price_egp, min_authorized_price_egp,
        lead_time_days, available_stock, compatible_segments, spec_verified, price_verified
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const p of products) {
      insProd.run(...p);
    }

    // 12. Historical CRM Record: HIST-001 (أثماري) — imported STRICTLY ONCE, Source = Unknown
    db.prepare(`
      INSERT INTO accounts (id, business_name, segment, city, contact_consent)
      VALUES ('acc-hist-001', 'أثماري', NULL, NULL, 'unknown')
    `).run();

    db.prepare(`
      INSERT INTO opportunities (
        id, lead_code, account_id, product_id, product_interest, opportunity_value_egp,
        sales_stage, commercial_status, payment_status, delivery_status, after_sales_status,
        first_touch_source, source_evidence, is_verified, is_qualified, owner_id,
        invoice_id, won_date, due_egp, collected_egp, notes,
        data_classification, source_file, source_sheet, source_row
      ) VALUES (
        'opp-hist-001', 'HIST-001', 'acc-hist-001', 'prod-1', 'باب واحد', 21450,
        'Won', 'Won', 'Partial (Unconfirmed Balance)', 'Unconfirmed', 'Not Started',
        'Unknown', 'لا دليل على إسناد تسويقي', 0, 0, 'emp-sales',
        '2611111', '2026-11-11', 21450, 4600,
        'رصيد عند تسجيل الفاتورة؛ لا تأكيد تحصيل لاحق. لا تُصنف كمبيعات ناتجة عن التسويق بدون دليل.',
        'historical', 'SUB_ZERO_X_CRM.xlsx', 'Pipeline', 2
      )
    `).run();

    // 13. Financial & Budget Audit Records (from Budget audit sheet — Personal Debt strictly isolated!)
    const finEntries = [
      ["exp-hist-1", "إنتاج فيديوهات (تاريخي)", "Content Production", "marketing_expense", 4150, "2026-10-31", "unverified", "approved", "emp-cmo", "Verify payment receipt", "Recorded historical marketing expense/commitment", "SUB_ZERO_X_KPI_Dashboard.xlsx", "Budget audit", 3],
      ["exp-hist-2", "توليد عملاء / Apify (تقديري)", "Lead Generation", "marketing_expense", 300, "2026-10-31", "unverified", "approved", "emp-cmo", "Approximate historical figure", "Approx EGP 300 — requires invoice verification", "SUB_ZERO_X_KPI_Dashboard.xlsx", "Budget audit", 4],
      ["exp-hist-3", "التزامات اشتراك Gemini (3 أشهر)", "AI Subscriptions", "ai_subscription", 2820, "2026-10-31", "unverified", "approved", "emp-cmo", "Verify subscription renewal/cancellation", "Disable auto-renewal unless approved", "SUB_ZERO_X_KPI_Dashboard.xlsx", "Budget audit", 5],
      ["exp-hist-4", "اشتراك ChatGPT", "AI Subscriptions", "ai_subscription", 999, "2026-10-31", "unverified", "approved", "emp-cmo", "Verify payment receipt", "AI tool subscription cost", "SUB_ZERO_X_KPI_Dashboard.xlsx", "Budget audit", 6],
      ["exp-debt-1", "مديونية شخصية تاريخية (مفصولة عن التسويق)", "Personal Debt (Non-Marketing)", "personal_debt", 7000, "2026-10-31", "pending_settlement", "pending", "emp-ceo", "Must NOT be classified as marketing expense", "Separately recorded historical personal debt. Conditional impact on remaining accounting balance (7,731 vs 731 EGP).", "SUB_ZERO_X_KPI_Dashboard.xlsx", "Budget audit", 8],
    ];
    const insExp = db.prepare(`
      INSERT INTO expenses (
        id, title, category, classification, amount_egp, entry_date,
        payment_status, approval_status, owner_id, evidence, notes,
        source_file, source_sheet, source_row
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const f of finEntries) {
      insExp.run(...f);
    }

    // 14. 30-Day Content Plan
    const insContent = db.prepare(`
      INSERT INTO content_items (
        id, day_number, publish_date, segment, category, goal, hook, script,
        format, cta, platform, kpi_target, hypothesis, max_hours, status, owner_id,
        source_file, source_sheet, source_row
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'emp-mkt', ?, ?, ?)
    `);
    seedBundle.content_plan.forEach((c, i) => {
      const catMap: Record<string, string> = {
        "وعي": "Problem Awareness",
        "إثبات": "Trust & Proof",
        "مقارنة": "Comparison",
        "تحويل": "Conversion",
        "اعتراض": "Objection Handling",
        "عرض": "Commercial Offer",
        "تعليم": "Education",
      };
      const mappedCat = Object.entries(catMap).find(([k]) => (c.goal || "").includes(k))?.[1] || "Product Awareness";
      insContent.run(
        `cnt-${i + 1}`, c.day, c.publish_date, c.segment, mappedCat, c.goal,
        c.hook || `محتوى يوم ${c.day}`, c.script, c.format, c.cta, c.platform,
        c.kpi, c.hypothesis, c.max_hours, c.status,
        c.source_file, c.source_sheet, c.source_row
      );
    });

    // 15. 15 Marketing Experiments
    const insExpLab = db.prepare(`
      INSERT INTO experiments (
        id, rank_order, hypothesis, segment, channel, offer, creative,
        budget_cap_egp, duration_days, primary_kpi, secondary_kpi, min_criteria,
        impact, confidence, ease, ice_score, actual_result, status,
        source_file, source_sheet, source_row
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Backlog', ?, ?, ?)
    `);
    seedBundle.experiments.forEach((ex, i) => {
      insExpLab.run(
        `exp-lab-${i + 1}`, ex.rank, ex.hypothesis, ex.segment, ex.channel, ex.offer,
        ex.creative, ex.budget_cap_egp, ex.duration_days, ex.primary_kpi, ex.secondary_kpi,
        ex.min_criteria, ex.impact, ex.confidence, ex.ease, ex.ice_score, ex.actual_result,
        ex.source_file, ex.source_sheet, ex.source_row
      );
    });

    // 16. 18 Marketing Channels
    const insMktCh = db.prepare(`
      INSERT INTO marketing_channels (
        id, name, segment, journey, execution, cost_model, time_allocation,
        kpi, trial_duration, criteria, recommended_action, source_file, source_sheet, source_row
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Iterate', ?, ?, ?)
    `);
    seedBundle.channels.forEach((ch, i) => {
      insMktCh.run(
        `mch-${i + 1}`, ch.name, ch.segment, ch.journey, ch.execution, ch.cost_model,
        ch.time_allocation, ch.kpi, ch.trial_duration, ch.criteria,
        ch.source_file, ch.source_sheet, ch.source_row
      );
    });

    // 17. 15 Root Causes & 8 Competitors
    const insRc = db.prepare(`
      INSERT INTO root_causes (id, problem, hypothesis, evidence, confidence, verification, action, priority, source_file, source_sheet, source_row)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    seedBundle.root_causes.forEach((rc, i) => {
      insRc.run(`rc-${i + 1}`, rc.problem, rc.hypothesis, rc.evidence, rc.confidence, rc.verification, rc.action, rc.priority, rc.source_file, rc.source_sheet, rc.source_row);
    });

    const insComp = db.prepare(`
      INSERT INTO competitors (id, name, evidence, strength, unknowns, source_url, source_file, source_sheet, source_row)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    seedBundle.competitors.forEach((cp, i) => {
      insComp.run(`comp-${i + 1}`, cp.name, cp.evidence, cp.strength, cp.unknowns, cp.source_url, cp.source_file, cp.source_sheet, cp.source_row);
    });

    // 18. Default Internal Slack Channels (9 channels with role permissions)
    const slackChannels = [
      ["ch-announcements", "announcements", "#announcements", "إعلانات الشركة الرسمية والتوجيهات التنفيذية", 0, "[]"],
      ["ch-management", "management", "#management", "غرفة الإدارة العليا والقرارات الاستراتيجية", 1, JSON.stringify(["ceo", "cmo", "department_manager", "finance_employee"])],
      ["ch-marketing", "marketing", "#marketing", "النمو والتسويق والمحتوى والتجارب", 0, JSON.stringify(["ceo", "cmo", "marketing_employee"])],
      ["ch-sales", "sales", "#sales", "المبيعات والـ CRM ومتابعة عروض الأسعار", 0, JSON.stringify(["ceo", "cmo", "sales_manager", "sales_rep"])],
      ["ch-production", "production", "#production", "المصنع والطاقة الإنتاجية ومواصفات SKU", 0, "[]"],
      ["ch-finance", "finance", "#finance", "الميزانيات والمصروفات والتحصيلات", 1, JSON.stringify(["ceo", "cmo", "finance_employee"])],
      ["ch-daily-reports", "daily-reports", "#daily-reports", "التقارير اليومية وتحديثات التنفيذ", 0, "[]"],
      ["ch-customer-feedback", "customer-feedback", "#customer-feedback", "ملاحظات العملاء وخدمة ما بعد البيع", 0, "[]"],
      ["ch-ideas", "ideas-and-experiments", "#ideas-and-experiments", "أفكار النمو ونتائج التجارب التسويقية", 0, "[]"],
    ];
    const insCh = db.prepare(`
      INSERT INTO channels (id, slug, name, description, is_private, allowed_roles_json)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const ch of slackChannels) {
      insCh.run(...ch);
    }

    // Seed initial real operational messages
    db.prepare(`
      INSERT INTO messages (id, channel_id, sender_id, body, is_pinned)
      VALUES
        ('msg-1', 'ch-announcements', 'emp-ceo', 'مرحباً بفريق SUB ZERO X في نظام التشغيل الاستراتيجي SUB ZERO X OS. الأولوية القصوى للأسبوع الأول: تدقيق تكاليف SKU، اعتماد الكتالوج الفني، وتفعيل الانضباط الكامل للـ CRM.', 1),
        ('msg-2', 'ch-management', 'emp-cmo', 'تم استيراد خطة الـ 90 يوماً وسجل الـ 88 مؤشر أداء وخطة المحتوى والـ 15 تجربة من الملفات المرجعية. نحتاج اعتماد الإدارة لتكاليف التصنيع والرصيد النقدي الفعلي المتاح قبل أي اختبار مدفوع.', 1),
        ('msg-3', 'ch-finance', 'emp-fin', 'ملاحظة تدقيق مالي: تم فصل المديونية الشخصية (7,000 ج.م) عن مصروفات والتزامات التسويق (8,269 ج.م). الرصيد الدفتري المتبقي (7,731 ج.م بدون تسوية الدين أو 731 ج.م بالتسوية) لا يمثل نقدية مؤكدة حتى اعتماد الخزينة.', 1)
    `).run();

    // 19. Management Decisions (First 10 Decisions + Stop / Start / Continue from Master Plan)
    const decisions = [
      ["dec-1", "اعتماد سقف ساعات التسويق (30 ساعة/أسبوع؛ 6 ساعات محتوى)", "Governance", "start", "منع تشتيت مسؤول النمو بين الإنتاج والمبيعات", "تعارض الإنتاج اليومي مع البحث والتأهيل", "شخص واحد يعمل 8–10 ساعات بدون أولويات", "Master Plan §16–17", "تثبيت 30 ساعة أسبوعياً كحد قياسي", 0, "تركيز أعلى على الفرص المؤهلة", "تأخر بعض المحتوى غير الضروري", "emp-cmo", "emp-ceo", "emp-cmo", "2026-12-05", "pending"],
      ["dec-2", "وقف أي إنفاق إعلاني جديد قبل إغلاق بوابة البيانات والتكاليف", "Budget", "stop", "عدم وضوح الهامش والقدرة الإنتاجية والتتبع", "خطر حرق السيولة على إعلانات غير مربحة", "غياب BOM والتكلفة و Attribution", "Budget audit sheet", "تجميد الإعلانات المدفوعة حتى الأسبوع 7 كشرط", 0, "حماية السيولة المتاحة", "تأخر اختبار الإعلانات المدفوعة", "emp-cmo", "emp-ceo", "emp-fin", "2026-12-03", "pending"],
      ["dec-3", "فصل المديونية الشخصية (7,000 ج.م) محاسبياً عن ميزانية التسويق", "Finance", "stop", "خلط المديونية بميزانية التسويق يشوه حساب CAC و ROMI", "عدم دقة الرصيد التسويقي المتاح", "تسجيل مجمّع في الفترة السابقة", "Budget audit Row 8", "إنشاء بند مستقل للمديونية خارج مصروفات التسويق", 7000, "وضوح التكلفة التسويقية الحقيقية", "الحاجة لتسوية منفصلة مع الإدارة", "emp-fin", "emp-ceo", "emp-fin", "2026-12-05", "pending"],
      ["dec-4", "اعتماد تكلفة التصنيع BOM والسعر الأدنى والضمان لكل SKU", "Pricing", "start", "لا يمكن إصدار عروض أسعار جملة مربحة بدون تكلفة مؤكدة", "عروض أسعار بدون هامش معلوم", "عدم توثيق BOM لكل موديل", "Master Plan §17", "تدقيق وتسليم جدول التكاليف في الأسبوع الأول", 0, "حماية هامش المساهمة", "تأخر عروض الأسعار ليومين", "emp-sales", "emp-ceo", "emp-emp", "2026-12-07", "pending"],
      ["dec-5", "إلزامية تسجيل كل الفرص والمتابعات في CRM بنظام 2/5/10 أيام", "Sales", "start", "تسرب الفرص التجارية وغياب قياس التحويل", "غياب سجل متابعة منظم", "معلومة تشغيلية مؤكدة", "SUB_ZERO_X_CRM.xlsx", "فرض التسجيل الإلزامي لجميع الفرص والمكالمات", 0, "رفع التزام المتابعة إلى ≥90%", "وقت إضافي للتوثيق اليومي", "emp-cmo", "emp-ceo", "emp-sales", "2026-12-04", "approved"],
      ["dec-6", "تثبيت الأولوية الأولية لقطاعي تجار التبريد والسوبر ماركت", "Strategy", "continue", "توجيه الموارد لأعلى الشرائح عائداً قبل التوسع", "تشتت الرسائل بين 8 قطاعات", "حجم فريق محدود", "Master Plan §4", "التركيز 30 يوماً على التجار والسوبر ماركت مع التحقق", 0, "رفع معدل التأهيل والصفقات المتكررة", "مؤقتة وخاضعة للتحقق بعد 30 يوماً", "emp-cmo", "emp-ceo", "emp-cmo", "2026-12-07", "pending"],
    ];
    const insDec = db.prepare(`
      INSERT INTO decisions (
        id, title, category, framework_tag, context, problem_statement, root_cause,
        evidence, options_text, financial_impact_egp, expected_benefit, risks,
        requested_by, decision_maker, implementation_owner, deadline, status, source_file
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'SUB_ZERO_X_Master_Plan.docx')
    `);
    for (const d of decisions) {
      insDec.run(...d);
    }

    // 20. Risk Register (from Master Plan Table 25)
    const risks = [
      ["rsk-1", "تضارب قنوات البيع (التجار مقابل البيع المباشر)", "Distribution", "high", "أسعار جملة واضحة ومنظمة وعدم منح حصرية مبكرة", "emp-sales"],
      ["rsk-2", "ضغط السيولة النقدية واختلاط المديونية بالميزانية", "Finance", "critical", "فصل المديونية الشخصية (7,000 ج.م) واشتراط موافقة الإدارة قبل أي إنفاق", "emp-fin"],
      ["rsk-3", "تأخر الإنتاج أو تجاوز الطاقة الإنتاجية المتاحة", "Production", "high", "حجز طاقة إنتاجية مسبقاً ووقف التوسع الإعلاني عند اكتمال الطاقة", "emp-emp"],
      ["rsk-4", "انخفاض جودة بيانات الإسناد (Attribution) وتكرار الفرص", "Data Quality", "medium", "روابط UTM مميزة، سؤال المصدر الإلزامي، ورقم فاتورة مرتبط بالـ CRM", "emp-cmo"],
    ];
    const insRisk = db.prepare(`
      INSERT INTO risks (id, title, category, severity, mitigation, owner_id, source_file)
      VALUES (?, ?, ?, ?, ?, ?, 'SUB_ZERO_X_Master_Plan.docx')
    `);
    for (const r of risks) {
      insRisk.run(...r);
    }

    // 21. Data Quality Issues (Automatically flagged from the 4 source documents!)
    const dqIssues = [
      ["dq-1", "الرصيد النقدي الفعلي المتاح غير مؤكد (Confirmed Cash = null)", "critical", "missing", "Finance", "Budget audit / Row 11", "الرصيد الدفتري المتبقي (7,731 ج.م بدون تسوية الدين أو 731 ج.م بالتسوية) لا يمثل نقدية متاحة مؤكدة. يتطلب اعتماداً رسمياً من الإدارة المالية.", "SUB_ZERO_X_KPI_Dashboard.xlsx", "Budget audit", 11],
      ["dq-2", "رصيد فاتورة أثماري غير مؤكد التحصيل اللاحق (16,850 ج.م متبقية)", "high", "unverified", "CRM", "HIST-001 / Invoice 2611111", "تم تسجيل تحصيل 4,600 ج.م عند التسجيل من إجمالي 21,450 ج.م بتاريخ 2026-11-11، ولا يوجد تأكيد حالي لتحصيل الرصيد المتبقي أو حالة التسليم.", "SUB_ZERO_X_CRM.xlsx", "Pipeline", 2],
      ["dq-3", "مصدر استحواذ صفقة أثماري غير معلوم (Attribution Unknown)", "medium", "unverified", "CRM", "HIST-001", "لا يوجد دليل يثبت إسناد صفقة أثماري إلى التسويق؛ تم تسجيلها كمصدر Unknown ويجب عدم احتسابها ضمن Marketing-Sourced Revenue.", "SUB_ZERO_X_CRM.xlsx", "Pipeline", 2],
      ["dq-4", "فترة بيانات التفاعلات التاريخية (355 تفاعل) غير مؤكدة", "medium", "unverified", "Historical KPI", "Historical / Row 6", "ورد رقم 355 تفاعل في تقرير سابق بدون تأكيد الفترة الزمنية الدقيقة؛ يمنع دمجه مع أرقام أكتوبر 2026.", "SUB_ZERO_X_KPI_Dashboard.xlsx", "Historical", 6],
      ["dq-5", "حالة سداد الالتزامات التاريخية تحتاج التحقق (فيديوهات، Gemini، ChatGPT، Apify)", "high", "unverified", "Finance", "Budget audit / Rows 3–6", "إجمالي 8,269 ج.م مسجل كمصروفات/التزامات مع ملاحظة Verify paid / Approx. يلزم مطابقة إيصالات السداد.", "SUB_ZERO_X_KPI_Dashboard.xlsx", "Budget audit", 3],
      ["dq-6", "مواصفات SKU وتكاليف التصنيع BOM والحد الأدنى للأسعار غير معتمدة بعد", "critical", "missing", "Product Catalog", "All 7 Product Lines", "المواصفات الفنية والأسعار المعتمدة وتكلفة التصنيع ومدة التوريد لم تُدقق بعد — مطلوبة في الأسبوع الأول قبل إطلاق عروض الجملة.", "SUB_ZERO_X_Master_Plan.docx", "Master Plan", 1],
      ["dq-7", "مسودتا الرؤية والرسالة بانتظار الاعتماد الرسمي من المدير التنفيذي", "low", "unverified", "Strategy", "Organization Vision & Mission", "الرؤية والرسالة المقترحتان محفوظتان كمسودة (Draft) حتى الاعتماد الرسمي في لوحة القيادة.", "SUB_ZERO_X_Master_Plan.docx", "Master Plan", 1],
    ];
    const insDq = db.prepare(`
      INSERT INTO data_quality_issues (
        id, title, severity, category, entity_type, entity_ref, description,
        source_file, source_sheet, source_row, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open')
    `);
    for (const dq of dqIssues) {
      insDq.run(...dq);
    }

    // 22. Initial Meetings
    db.prepare(`
      INSERT INTO meetings (id, title, meeting_date, attendees, agenda, action_items, owner_id, status)
      VALUES
        ('mtg-1', 'اجتماع إطلاق الأسبوع الأول — تدقيق التكاليف والـ CRM', '2026-12-01 10:00', 'CEO, CMO, Sales Manager, Finance, Production', '1. اعتماد BOM والتكاليف\n2. مراجعة رصيد أثماري\n3. اعتماد قرارات الوقف والبدء', 'تسليم جدول SKU المعتمد بحلول 2026-12-05', 'emp-ceo', 'scheduled'),
        ('mtg-2', 'مراجعة خط أنابيب المبيعات الأسبوعية (Pipeline Review)', '2026-12-07 14:00', 'CMO, Sales Manager, Marketing Specialist', 'مراجعة أول 30 حساباً موثقاً ونتائج التواصل ومعدل الالتزام بالمتابعة', 'تحديد أفضل قناتين للتجربة في الأسبوع الثاني', 'emp-cmo', 'scheduled')
    `).run();

    // 23. Initial Audit Log Entry for Source Document Ingestion
    db.prepare(`
      INSERT INTO audit_logs (id, actor_id, actor_email, action, entity_type, entity_id, details_json)
      VALUES (
        'aud-init-1', 'emp-admin', 'admin@subzerox.eg', 'SOURCE_DOCUMENTS_INGESTED', 'system', 'org-subzerox',
        ?
      )
    `).run(JSON.stringify({
      files: [
        "SUB_ZERO_X_Master_Plan.docx",
        "SUB_ZERO_X_KPI_Dashboard.xlsx",
        "SUB_ZERO_X_CRM.xlsx",
        "SUB_ZERO_X_90_Day_Execution.xlsx",
      ],
      kpis: seedBundle.kpis.length,
      roadmapWeeks: seedBundle.roadmap_weeks.length,
      contentItems: seedBundle.content_plan.length,
      experiments: seedBundle.experiments.length,
      dataQualityIssues: dqIssues.length,
    }));

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
