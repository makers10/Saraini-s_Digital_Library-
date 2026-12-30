import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { books } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/auth";
import { isSafeBookUrl, parseJsonBody } from "@/lib/http";

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await parseJsonBody(req);
  if (!body) {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }
  const title = String(body.title || "").trim();
  const author = String(body.author || "Saraini Collection").trim();
  const description = String(body.description || "").trim();
  const language = String(body.language || "hindi");
  const audience = String(body.audience || "other");
  const genre = String(body.genre || "fiction");
  const isFree = Boolean(body.isFree);
  const borrowPriceInr = isFree ? 0 : Number(body.borrowPriceInr || 11);
  if (!isFree && (borrowPriceInr < 11 || borrowPriceInr > 51)) {
    return NextResponse.json(
      { error: "Paid book borrow price must be between ₹11 and ₹51." },
      { status: 400 }
    );
  }
  const borrowDays = Math.max(1, Number(body.borrowDays || 7));
  const sourceType = String(body.sourceType || "text");
  const contentText = body.contentText ? String(body.contentText).trim() : null;
  const externalUrl = body.externalUrl ? String(body.externalUrl).trim() : null;
  const coverEmoji = String(body.coverEmoji || "📖").trim();

  if (!title) {
    return NextResponse.json({ error: "Book title is required" }, { status: 400 });
  }

  if (sourceType === "text" && !contentText) {
    return NextResponse.json(
      { error: "Book text is required when source type is Text (for TTS)" },
      { status: 400 }
    );
  }

  if (sourceType !== "text" && (!externalUrl || !isSafeBookUrl(externalUrl))) {
    return NextResponse.json(
      { error: "Valid http(s) URL or /pdfs/ path is required" },
      { status: 400 }
    );
  }

  const [created] = await db
    .insert(books)
    .values({
      title,
      author,
      description,
      language,
      audience,
      genre,
      isFree,
      borrowPriceInr,
      borrowDays,
      sourceType,
      contentText,
      externalUrl,
      coverEmoji,
    })
    .returning();

  return NextResponse.json({ book: created });
}

export async function DELETE(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = Number(searchParams.get("id"));
  if (!id) {
    return NextResponse.json({ error: "Invalid book ID" }, { status: 400 });
  }

  await db.delete(books).where(eq(books.id, id));
  return NextResponse.json({ ok: true });
}
