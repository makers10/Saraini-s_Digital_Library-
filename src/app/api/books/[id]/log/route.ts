import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { books, readingLogs } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  const { id } = await context.params;
  const bookId = Number(id);
  if (!bookId) {
    return NextResponse.json({ error: "Invalid book ID" }, { status: 400 });
  }

  const [existingBook] = await db
    .select({ id: books.id })
    .from(books)
    .where(eq(books.id, bookId))
    .limit(1);

  if (!existingBook) {
    return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const action =
    body &&
    typeof body === "object" &&
    ["open", "listen_tts", "external_click"].includes(String(body.action))
      ? String(body.action)
      : "open";

  await db.insert(readingLogs).values({
    userId: user?.id ?? null,
    bookId,
    action,
  });

  return NextResponse.json({ ok: true });
}
