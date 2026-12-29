import { NextResponse } from "next/server";
import { and, count, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { books, readingLogs } from "@/db/schema";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const language = searchParams.get("language");
    const audience = searchParams.get("audience");
    const genre = searchParams.get("genre");
    const q = searchParams.get("q")?.trim();

    const conditions = [];
    if (language && language !== "all") {
      conditions.push(eq(books.language, language));
    }
    if (audience && audience !== "all") {
      conditions.push(eq(books.audience, audience));
    }
    if (genre && genre !== "all") {
      conditions.push(eq(books.genre, genre));
    }
    if (q) {
      conditions.push(
        or(
          ilike(books.title, `%${q}%`),
          ilike(books.author, `%${q}%`),
          ilike(books.description, `%${q}%`)
        )
      );
    }

    const [rows, logCounts] = await Promise.all([
      db
        .select({
          id: books.id,
          title: books.title,
          author: books.author,
          description: books.description,
          language: books.language,
          audience: books.audience,
          genre: books.genre,
          isFree: books.isFree,
          borrowPriceInr: books.borrowPriceInr,
          borrowDays: books.borrowDays,
          sourceType: books.sourceType,
          externalUrl: books.externalUrl,
          coverEmoji: books.coverEmoji,
          hasText: books.contentText,
          createdAt: books.createdAt,
        })
        .from(books)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(books.createdAt)),
      db
        .select({
          bookId: readingLogs.bookId,
          total: count(),
        })
        .from(readingLogs)
        .groupBy(readingLogs.bookId),
    ]);

    const readMap = new Map<number, number>(
      logCounts.map((c) => [c.bookId, Number(c.total)])
    );

    return NextResponse.json({
      books: rows.map((r) => ({
        ...r,
        hasText: Boolean(r.hasText && r.hasText.trim().length > 0),
        readCount: readMap.get(r.id) ?? 0,
      })),
    });
  } catch (err) {
    console.error("GET /api/books error:", err);
    return NextResponse.json(
      { error: "Failed to load books" },
      { status: 500 }
    );
  }
}
