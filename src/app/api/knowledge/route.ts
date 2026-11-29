import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { getDb, newId } from "@/lib/db/client";
import { requireAuth, logAudit } from "@/lib/auth/session";

export async function GET() {
  const auth = await requireAuth("knowledge.view");
  if ("error" in auth) return auth.error;

  const db = getDb();
  const pages = db.prepare("SELECT * FROM knowledge_pages ORDER BY category ASC, created_at DESC").all();

  // List preserved original source documents
  const srcDir = path.join(process.cwd(), "source_documents");
  let sourceDocuments: Array<{ name: string; sizeBytes: number; updatedAt: string }> = [];
  if (fs.existsSync(srcDir)) {
    sourceDocuments = fs.readdirSync(srcDir).map((name) => {
      const stat = fs.statSync(path.join(srcDir, name));
      return { name, sizeBytes: stat.size, updatedAt: stat.mtime.toISOString() };
    });
  }

  return NextResponse.json({ pages, sourceDocuments });
}

export async function POST(req: Request) {
  const auth = await requireAuth("knowledge.edit");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();
  const id = newId("kb");
  db.prepare(`
    INSERT INTO knowledge_pages (id, category, title, content, author_id, status, version, source_file)
    VALUES (?, ?, ?, ?, ?, 'approved', 1, 'Internal Knowledge Base')
  `).run(id, body.category || "Standard Operating Procedures", body.title, body.content || "", auth.user.id);

  logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "KNOWLEDGE_PAGE_CREATED", entityType: "knowledge_page", entityId: id, details: { title: body.title } });
  return NextResponse.json({ ok: true, id }, { status: 201 });
}
