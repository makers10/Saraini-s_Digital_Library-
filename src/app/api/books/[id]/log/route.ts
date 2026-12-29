import { NextResponse } from "next/server";
import { db } from "@/db";
import { readingLogs } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const bookId = Number(id);
  if (!bookId) {
    return NextResponse.json({ error: "Invalid book ID" }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const action = ["open", "listen_tts", "external_click"].includes(body.action)
    ? body.action
    : "open";

  await db.insert(readingLogs).values({
    userId: user.id,
    bookId,
    action,
  });

  return NextResponse.json({ ok: true });
}
