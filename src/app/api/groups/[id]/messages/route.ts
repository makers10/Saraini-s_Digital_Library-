import { NextResponse } from "next/server";
import { and, asc, eq, sql } from "drizzle-orm";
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

  const viewer = await getCurrentUser();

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

  return NextResponse.json({
    messages: rows.map((r) => ({
      ...r,
      userId: viewer ? r.userId : 0,
      senderCardId: viewer ? r.senderCardId : "Member",
      senderVillage: viewer ? r.senderVillage : "Saraini",
    })),
  });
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

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
  const messageId = Number(body.messageId);
  const emoji = String(body.emoji || "");
  if (!messageId || !["👍", "❤️", "🙏"].includes(emoji)) {
    return NextResponse.json({ error: "Invalid reaction" }, { status: 400 });
  }

  const [updated] = await db
    .update(groupMessages)
    .set({
      reactions: sql`jsonb_set(
        COALESCE(${groupMessages.reactions}, '{}'::jsonb),
        ARRAY[${emoji}],
        to_jsonb(COALESCE((${groupMessages.reactions}->>${emoji})::int, 0) + 1),
        true
      )`,
    })
    .where(
      and(
        eq(groupMessages.id, messageId),
        eq(groupMessages.groupId, groupId)
      )
    )
    .returning({ reactions: groupMessages.reactions });

  if (!updated) {
    return NextResponse.json({ error: "Message not found" }, { status: 404 });
  }

  return NextResponse.json({ reactions: updated.reactions });
}
