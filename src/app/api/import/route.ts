import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getDb, newId } from "@/lib/db/client";
import { requireAuth, logAudit } from "@/lib/auth/session";

export async function POST(req: Request) {
  const auth = await requireAuth("import.manage");
  if ("error" in auth) return auth.error;

  const contentType = req.headers.get("content-type") || "";
  const db = getDb();

  // Rollback an existing import job
  if (contentType.includes("application/json")) {
    const body = await req.json();
    if (body.action === "rollback" && body.jobId) {
      const job = db.prepare("SELECT * FROM import_jobs WHERE id = ?").get(body.jobId) as
        | { id: string; target_module: string; created_record_ids_json: string; status: string }
        | undefined;
      if (!job) return NextResponse.json({ error: "Import job not found" }, { status: 404 });
      const ids = JSON.parse(job.created_record_ids_json || "[]") as string[];
      db.exec("BEGIN TRANSACTION");
      try {
        if (job.target_module === "crm_leads") {
          const delOpp = db.prepare("DELETE FROM opportunities WHERE id = ?");
          for (const id of ids) delOpp.run(id);
        }
        db.prepare("UPDATE import_jobs SET status = 'rolled_back' WHERE id = ?").run(job.id);
        db.exec("COMMIT");
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
      logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "IMPORT_ROLLED_BACK", entityType: "import_job", entityId: job.id, details: { removedCount: ids.length } });
      return NextResponse.json({ ok: true, removedCount: ids.length });
    }
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  // Handle multipart Excel/CSV upload (preview or commit)
  const formData = await req.formData();
  const file = formData.get("file") as File | null;
  const mode = String(formData.get("mode") || "preview"); // preview | commit
  const targetModule = String(formData.get("targetModule") || "crm_leads");

  if (!file) {
    return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const wb = XLSX.read(buffer, { type: "buffer" });
  const sheetName = wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: null });

  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

  if (mode === "preview") {
    return NextResponse.json({
      fileName: file.name,
      sheetName,
      totalRows: rows.length,
      columns,
      previewRows: rows.slice(0, 15),
    });
  }

  // Commit mode: import rows into CRM Leads/Opportunities with duplicate detection & rollback tracking
  const createdIds: string[] = [];
  let skippedDuplicates = 0;
  let errorRows = 0;
  const errors: Array<{ row: number; reason: string }> = [];

  db.exec("BEGIN TRANSACTION");
  try {
    const countBase = (db.prepare("SELECT COUNT(*) as c FROM opportunities").get() as { c: number }).c;
    let seq = countBase + 1;

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const businessName = String(
        r["Business"] || r["Business Name"] || r["business_name"] || r["الاسم"] || r["العميل"] || ""
      ).trim();

      if (!businessName) {
        errorRows++;
        errors.push({ row: i + 2, reason: "Missing business name" });
        continue;
      }

      const phone = r["Phone"] || r["Business phone"] || r["phone"] || r["الهاتف"] || null;
      const dup = db
        .prepare("SELECT id FROM accounts WHERE lower(business_name) = lower(?)")
        .get(businessName) as { id: string } | undefined;

      if (dup) {
        skippedDuplicates++;
        continue;
      }

      const accId = newId("acc");
      db.prepare(`
        INSERT INTO accounts (id, business_name, segment, city, phone, public_source_url)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        accId,
        businessName,
        r["Segment"] || r["segment"] || r["القطاع"] || null,
        r["City"] || r["city"] || r["المدينة"] || null,
        phone ? String(phone) : null,
        r["Source URL"] || r["Public source URL"] || null
      );

      const oppId = newId("opp");
      const leadCode = `IMP-${String(seq++).padStart(3, "0")}`;
      db.prepare(`
        INSERT INTO opportunities (
          id, lead_code, account_id, product_interest, opportunity_value_egp,
          sales_stage, commercial_status, first_touch_source, owner_id,
          source_file, source_sheet, source_row
        ) VALUES (?, ?, ?, ?, ?, 'Identified', 'Open', ?, ?, ?, ?, ?)
      `).run(
        oppId,
        leadCode,
        accId,
        r["Product"] || r["product"] || null,
        r["Opportunity EGP"] ? Number(r["Opportunity EGP"]) : null,
        String(r["Source"] || r["First source"] || "Import"),
        auth.user.id,
        file.name,
        sheetName,
        i + 2
      );
      createdIds.push(oppId);
    }

    const jobId = newId("imp");
    db.prepare(`
      INSERT INTO import_jobs (
        id, file_name, target_module, total_rows, imported_rows,
        skipped_duplicates, error_rows, status, created_record_ids_json, imported_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'completed', ?, ?)
    `).run(
      jobId, file.name, targetModule, rows.length, createdIds.length,
      skippedDuplicates, errorRows, JSON.stringify(createdIds), auth.user.id
    );

    db.exec("COMMIT");
    logAudit({
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "FILE_IMPORTED",
      entityType: "import_job",
      entityId: jobId,
      details: { fileName: file.name, imported: createdIds.length, skippedDuplicates, errorRows },
    });

    return NextResponse.json({
      ok: true,
      jobId,
      totalRows: rows.length,
      importedRows: createdIds.length,
      skippedDuplicates,
      errorRows,
      errors: errors.slice(0, 10),
    });
  } catch (err) {
    db.exec("ROLLBACK");
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Import failed and was rolled back" },
      { status: 500 }
    );
  }
}
