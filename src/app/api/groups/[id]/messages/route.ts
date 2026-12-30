import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { groupMessages, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { parseJsonBody } from "@/lib/http";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const groupId = Number(id);
  if (!groupId) {
    return NextResponse.json({ error: "Invalid group ID" }, { status: 400 });
  }

  const rows = await db
    .select({
      id: groupMessages.id,
      groupId: groupMessages.groupId,
      messageText: groupMessages.messageText,
      reactions: groupMessages.reactions,
      createdAt: groupMessages.createdAt,
      userId: users.id,
      senderName: users.name,
      senderCardId: users.cardId,
      senderVillage: users.villageName,
    })
    .from(groupMessages)
    .innerJoin(users, eq(groupMessages.userId, users.id))
    .where(eq(groupMessages.groupId, groupId))
    .orderBy(asc(groupMessages.createdAt))
    .limit(100);

  return NextResponse.json({ messages: rows });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in with your Library Card to send messages." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const groupId = Number(id);
  if (!groupId) {
    return NextResponse.json({ error: "Invalid group ID" }, { status: 400 });
  }

  const body = await parseJsonBody(req);
  if (!body) {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }
  const messageText = String(body.messageText || "").trim();
  if (!messageText || messageText.length > 1000) {
    return NextResponse.json(
      { error: "Message must be between 1 and 1000 characters." },
      { status: 400 }
    );
  }

  const [created] = await db
    .insert(groupMessages)
    .values({
      groupId,
      userId: user.id,
      messageText,
      reactions: {},
    })
    .returning();

  return NextResponse.json({ message: created });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await parseJsonBody(req);
  if (!body) {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }
  const messageId = Number(body.messageId);
  const emoji = String(body.emoji || "");
  if (!messageId || !["👍", "❤️", "🙏"].includes(emoji)) {
    return NextResponse.json({ error: "Invalid reaction" }, { status: 400 });
  }

  const [msg] = await db
    .select()
    .from(groupMessages)
    .where(eq(groupMessages.id, messageId))
    .limit(1);

  if (!msg) {
    return NextResponse.json({ error: "Message not found" }, { status: 404 });
  }

  const current = msg.reactions || {};
  const updated = {
    ...current,
    [emoji]: (current[emoji] || 0) + 1,
  };

  await db
    .update(groupMessages)
    .set({ reactions: updated })
    .where(eq(groupMessages.id, messageId));

  return NextResponse.json({ reactions: updated });
}
