import { NextResponse } from "next/server";
import { getDb, newId } from "@/lib/db/client";
import { requireAuth, logAudit } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/rbac";

export async function GET() {
  const auth = await requireAuth("strategy.view");
  if ("error" in auth) return auth.error;

  const db = getDb();
  const organization = db.prepare("SELECT * FROM organizations LIMIT 1").get();
  const pillars = db.prepare("SELECT * FROM strategic_pillars ORDER BY sort_order ASC").all();
  const strategies = db.prepare("SELECT * FROM strategies ORDER BY id ASC").all();
  const versions = db.prepare("SELECT * FROM strategy_versions ORDER BY created_at DESC LIMIT 50").all();
  const rootCauses = db.prepare("SELECT * FROM root_causes ORDER BY priority ASC").all();
  const competitors = db.prepare("SELECT * FROM competitors").all();
  const risks = db.prepare("SELECT * FROM risks").all();

  return NextResponse.json({
    organization,
    pillars,
    strategies,
    versions,
    rootCauses,
    competitors,
    risks,
  });
}

export async function POST(req: Request) {
  const auth = await requireAuth("strategy.edit");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();
  const id = newId("strat");
  const slug = String(body.title || "section").toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, "-").slice(0, 40);

  db.prepare(`
    INSERT INTO strategies (id, organization_id, slug, category, title, content, version, status, owner_id, source_file)
    VALUES (?, 'org-subzerox', ?, ?, ?, ?, 1, 'draft', ?, 'Manual Entry')
  `).run(id, slug, body.category || "Master Strategy", body.title, body.content || "", auth.user.id);

  db.prepare(`
    INSERT INTO strategy_versions (id, strategy_id, version, title, content, changed_by)
    VALUES (?, ?, 1, ?, ?, ?)
  `).run(newId("sv"), id, body.title, body.content || "", auth.user.id);

  logAudit({
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: "STRATEGY_CREATED",
    entityType: "strategy",
    entityId: id,
    details: { title: body.title },
  });

  return NextResponse.json({ ok: true, id }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth("strategy.edit");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();

  if (body.status === "approved" && !hasPermission(auth.user.roles, "strategy.approve")) {
    return NextResponse.json({ error: "Only CEO can formally approve strategies" }, { status: 403 });
  }

  const current = db.prepare("SELECT * FROM strategies WHERE id = ?").get(body.id) as
    | { version: number; title: string; content: string }
    | undefined;
  if (!current) {
    return NextResponse.json({ error: "Strategy not found" }, { status: 404 });
  }

  const nextVersion = body.content !== undefined && body.content !== current.content ? current.version + 1 : current.version;
  db.prepare(`
    UPDATE strategies
    SET title = COALESCE(?, title),
        content = COALESCE(?, content),
        status = COALESCE(?, status),
        version = ?,
        approved_by = CASE WHEN ? = 'approved' THEN ? ELSE approved_by END,
        approved_at = CASE WHEN ? = 'approved' THEN datetime('now') ELSE approved_at END,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(
    body.title ?? null,
    body.content ?? null,
    body.status ?? null,
    nextVersion,
    body.status ?? null,
    auth.user.id,
    body.status ?? null,
    body.id
  );

  if (nextVersion > current.version) {
    db.prepare(`
      INSERT INTO strategy_versions (id, strategy_id, version, title, content, changed_by)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(newId("sv"), body.id, nextVersion, body.title || current.title, body.content, auth.user.id);
  }

  logAudit({
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: body.status === "approved" ? "STRATEGY_APPROVED" : "STRATEGY_UPDATED",
    entityType: "strategy",
    entityId: body.id,
    details: { version: nextVersion, status: body.status },
  });

  return NextResponse.json({ ok: true, version: nextVersion });
}
