import { NextResponse } from "next/server";
import { getDb, newId } from "@/lib/db/client";
import { requireAuth, logAudit } from "@/lib/auth/session";
import { canAccessChannel } from "@/lib/auth/rbac";

export async function GET(req: Request) {
  const auth = await requireAuth("communication.use");
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(req.url);
  const channelId = searchParams.get("channelId");

  const db = getDb();
  const allChannels = db.prepare("SELECT * FROM channels ORDER BY id ASC").all() as Array<{
    id: string;
    slug: string;
    name: string;
    description: string;
    is_private: number;
    allowed_roles_json: string;
  }>;

  const authorizedChannels = allChannels.filter((c) => {
    const allowed = JSON.parse(c.allowed_roles_json || "[]") as string[];
    return canAccessChannel(auth.user.roles, allowed);
  });

  const activeChannelId = channelId && authorizedChannels.some((c) => c.id === channelId)
    ? channelId
    : authorizedChannels[0]?.id;

  const messages = activeChannelId
    ? db
        .prepare(
          `SELECT m.*, e.full_name, e.full_name_ar, e.job_title_ar
           FROM messages m
           JOIN employees e ON e.id = m.sender_id
           WHERE m.channel_id = ?
           ORDER BY m.created_at ASC`
        )
        .all(activeChannelId)
    : [];

  return NextResponse.json({ channels: authorizedChannels, activeChannelId, messages });
}

export async function POST(req: Request) {
  const auth = await requireAuth("communication.use");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();

  // Verify channel authorization server-side
  const ch = db.prepare("SELECT allowed_roles_json FROM channels WHERE id = ?").get(body.channel_id) as
    | { allowed_roles_json: string }
    | undefined;
  if (!ch) return NextResponse.json({ error: "Channel not found" }, { status: 404 });
  const allowed = JSON.parse(ch.allowed_roles_json || "[]") as string[];
  if (!canAccessChannel(auth.user.roles, allowed)) {
    return NextResponse.json({ error: "Forbidden — you do not have access to this channel" }, { status: 403 });
  }

  const id = newId("msg");
  db.prepare(`
    INSERT INTO messages (id, channel_id, sender_id, parent_message_id, body, is_pinned)
    VALUES (?, ?, ?, ?, ?, 0)
  `).run(id, body.channel_id, auth.user.id, body.parent_message_id || null, body.body);

  logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "MESSAGE_SENT", entityType: "message", entityId: id, details: { channel_id: body.channel_id } });
  return NextResponse.json({ ok: true, id }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAuth("communication.use");
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const db = getDb();
  const msg = db.prepare("SELECT * FROM messages WHERE id = ?").get(body.id) as
    | { id: string; body: string; is_pinned: number }
    | undefined;
  if (!msg) return NextResponse.json({ error: "Message not found" }, { status: 404 });

  if (body.action === "toggle_pin") {
    db.prepare("UPDATE messages SET is_pinned = ? WHERE id = ?").run(msg.is_pinned ? 0 : 1, msg.id);
    return NextResponse.json({ ok: true });
  }

  // Convert a message into a Task, Decision, or Knowledge Page!
  if (body.action === "convert_to_task") {
    const taskId = newId("task");
    const count = (db.prepare("SELECT COUNT(*) as c FROM tasks").get() as { c: number }).c;
    const code = `SZX-${String(count + 1).padStart(3, "0")}`;
    db.prepare(`
      INSERT INTO tasks (id, code, organization_id, project_id, objective_id, title, description, status, priority, assignee_id, reviewer_id, estimated_hours)
      VALUES (?, ?, 'org-subzerox', 'proj-w1', 'obj-1', ?, ?, 'todo', 'medium', ?, 'emp-ceo', 2)
    `).run(taskId, code, msg.body.slice(0, 90), `Converted from internal discussion: ${msg.body}`, auth.user.id);
    db.prepare("UPDATE messages SET converted_entity_type = 'task', converted_entity_id = ? WHERE id = ?").run(code, msg.id);
    logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "MESSAGE_CONVERTED_TO_TASK", entityType: "task", entityId: taskId });
    return NextResponse.json({ ok: true, entityType: "task", entityId: code });
  }

  if (body.action === "convert_to_decision") {
    const decId = newId("dec");
    db.prepare(`
      INSERT INTO decisions (id, title, category, framework_tag, context, requested_by, decision_maker, status)
      VALUES (?, ?, 'Operations', 'governance', ?, ?, 'emp-ceo', 'pending')
    `).run(decId, msg.body.slice(0, 90), msg.body, auth.user.id);
    db.prepare("UPDATE messages SET converted_entity_type = 'decision', converted_entity_id = ? WHERE id = ?").run(decId, msg.id);
    logAudit({ actorId: auth.user.id, actorEmail: auth.user.email, action: "MESSAGE_CONVERTED_TO_DECISION", entityType: "decision", entityId: decId });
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
