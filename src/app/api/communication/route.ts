import { NextResponse } from "next/server";
import { getDb, newId } from "@/lib/db/client";
import { requireAuth, logAudit } from "@/lib/auth/session";
import { canAccessChannel } from "@/lib/auth/rbac";

function isMemberOfChannel(channelId: string, employeeId: string): boolean {
  const db = getDb();
  const row = db
    .prepare("SELECT 1 as ok FROM channel_members WHERE channel_id = ? AND employee_id = ?")
    .get(channelId, employeeId) as { ok: number } | undefined;
  return Boolean(row?.ok);
}

export async function GET(req: Request) {
  const auth = await requireAuth("communication.use");
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(req.url);
  const requestedChannelId = searchParams.get("channelId");

  const db = getDb();
  const allChannels = db.prepare("SELECT * FROM channels ORDER BY id ASC").all() as Array<{
    id: string;
    slug: string;
    name: string;
    description: string;
    is_private: number;
  }>;

  // Override §4 & §9: Private channels strictly require active channel_members membership (even for CEO!)
  const authorizedChannels = allChannels.filter((c) =>
    canAccessChannel(c.is_private === 1, isMemberOfChannel(c.id, auth.user.id))
  );

  // If caller explicitly requested a private channel they are NOT a member of -> 403 Forbidden!
  if (requestedChannelId && !authorizedChannels.some((c) => c.id === requestedChannelId)) {
    logAudit({
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "AUTHZ_DENIED",
      entityType: "channel",
      entityId: requestedChannelId,
      details: { reason: "not_channel_member" },
    });
    return NextResponse.json(
      { error: "Forbidden — active channel membership required" },
      { status: 403 }
    );
  }

  const activeChannelId = requestedChannelId || authorizedChannels[0]?.id;

  const messages = activeChannelId
    ? db
        .prepare(
          `SELECT m.*, e.full_name, e.full_name_ar, e.job_title_ar
           FROM messages m
           JOIN employees e ON e.id = m.sender_id
           WHERE m.channel_id = ? AND e.organization_id = ?
           ORDER BY m.created_at ASC`
        )
        .all(activeChannelId, auth.user.organizationId)
    : [];

  return NextResponse.json({ channels: authorizedChannels, activeChannelId, messages });
}

export async function POST(req: Request) {
  const auth = await requireAuth("communication.use");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();

  const ch = db
    .prepare("SELECT id, is_private FROM channels WHERE id = ?")
    .get(body.channel_id) as { id: string; is_private: number } | undefined;
  if (!ch) return NextResponse.json({ error: "Channel not found" }, { status: 404 });

  if (!canAccessChannel(ch.is_private === 1, isMemberOfChannel(ch.id, auth.user.id))) {
    logAudit({
      actorId: auth.user.id,
      actorEmail: auth.user.email,
      action: "AUTHZ_DENIED",
      entityType: "channel",
      entityId: ch.id,
      details: { action: "send_message" },
    });
    return NextResponse.json(
      { error: "Forbidden — active channel membership required to post" },
      { status: 403 }
    );
  }

  const id = newId("msg");
  db.prepare(`
    INSERT INTO messages (id, channel_id, sender_id, parent_message_id, body, is_pinned)
    VALUES (?, ?, ?, ?, ?, 0)
  `).run(id, body.channel_id, auth.user.id, body.parent_message_id || null, body.body);

  logAudit({
    actorId: auth.user.id,
    actorEmail: auth.user.email,
    action: "MESSAGE_SENT",
    entityType: "message",
    entityId: id,
    details: { channel_id: body.channel_id },
  });
  return NextResponse.json({ ok: true, id }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth("communication.use");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();
  const msg = db
    .prepare("SELECT m.*, c.is_private FROM messages m JOIN channels c ON c.id = m.channel_id WHERE m.id = ?")
    .get(body.id) as { id: string; channel_id: string; body: string; is_pinned: number; is_private: number } | undefined;
  if (!msg) return NextResponse.json({ error: "Message not found" }, { status: 404 });

  if (!canAccessChannel(msg.is_private === 1, isMemberOfChannel(msg.channel_id, auth.user.id))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (body.action === "toggle_pin") {
    db.prepare("UPDATE messages SET is_pinned = ? WHERE id = ?").run(msg.is_pinned ? 0 : 1, msg.id);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "convert_to_task") {
    const taskId = newId("task");
    const count = (db.prepare("SELECT COUNT(*) as c FROM tasks").get() as { c: number }).c;
    const code = `SZX-${String(count + 1).padStart(3, "0")}`;
    db.prepare(`
      INSERT INTO tasks (id, code, organization_id, project_id, objective_id, title, description, status, priority, assignee_id, reviewer_id, estimated_hours)
      VALUES (?, ?, ?, 'proj-w1', 'obj-1', ?, ?, 'todo', 'medium', ?, 'emp-ceo', 2)
    `).run(taskId, code, auth.user.organizationId, msg.body.slice(0, 90), `Converted from internal discussion: ${msg.body}`, auth.user.id);
    db.prepare("UPDATE messages SET converted_entity_type = 'task', converted_entity_id = ? WHERE id = ?").run(code, msg.id);
    return NextResponse.json({ ok: true, entityType: "task", entityId: code });
  }

  if (body.action === "convert_to_decision") {
    const decId = newId("dec");
    db.prepare(`
      INSERT INTO decisions (id, title, category, framework_tag, context, requested_by, decision_maker, status)
      VALUES (?, ?, 'Operations', 'governance', ?, ?, 'emp-ceo', 'pending')
    `).run(decId, msg.body.slice(0, 90), msg.body, auth.user.id);
    db.prepare("UPDATE messages SET converted_entity_type = 'decision', converted_entity_id = ? WHERE id = ?").run(decId, msg.id);
    return NextResponse.json({ ok: true, entityType: "decision", entityId: decId });
  }

  if (body.action === "convert_to_knowledge") {
    const kbId = newId("kb");
    db.prepare(`
      INSERT INTO knowledge_pages (id, category, title, content, author_id, status)
      VALUES (?, 'Standard Operating Procedures', ?, ?, ?, 'approved')
    `).run(kbId, msg.body.slice(0, 90), msg.body, auth.user.id);
    db.prepare("UPDATE messages SET converted_entity_type = 'knowledge', converted_entity_id = ? WHERE id = ?").run(kbId, msg.id);
    return NextResponse.json({ ok: true, entityType: "knowledge", entityId: kbId });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
