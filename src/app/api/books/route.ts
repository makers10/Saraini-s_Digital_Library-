import { NextResponse } from "next/server";
import { and, count, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { books, readingLogs } from "@/db/schema";
import { fetchBookorbitBooks } from "@/lib/bookorbit";
import { getLocalPdfBooks } from "@/lib/localPdfs";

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

    const [rows, logCounts, ghAll] = await Promise.all([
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
      fetchBookorbitBooks(),
    ]);

    const readMap = new Map<number, number>(
      logCounts.map((c) => [c.bookId, Number(c.total)])
    );

    const dbBooks = rows.map((r) => ({
      ...r,
      hasText: Boolean(r.hasText && r.hasText.trim().length > 0),
      readCount: readMap.get(r.id) ?? 0,
    }));

    const localAll = getLocalPdfBooks();
    const existingUrls = new Set(
      dbBooks.map((b) => b.externalUrl).filter(Boolean)
    );
    const qLower = q?.toLowerCase();
    const matchesFilter = (b: {
      externalUrl: string | null;
      language: string;
      audience: string;
      genre: string;
      title: string;
      author: string;
      description: string;
    }) => {
      if (existingUrls.has(b.externalUrl)) return false;
      if (language && language !== "all" && b.language !== language) return false;
      if (audience && audience !== "all" && b.audience !== audience) return false;
      if (genre && genre !== "all" && b.genre !== genre) return false;
      if (
        qLower &&
        !b.title.toLowerCase().includes(qLower) &&
        !b.author.toLowerCase().includes(qLower) &&
        !b.description.toLowerCase().includes(qLower)
      ) {
        return false;
      }
      return true;
    };
    const filteredLocal = localAll.filter(matchesFilter);
    for (const b of filteredLocal) {
      if (b.externalUrl) existingUrls.add(b.externalUrl);
    }
    const filteredGh = ghAll.filter(matchesFilter);

    return NextResponse.json({
      books: [...dbBooks, ...filteredLocal, ...filteredGh],
    });
  } catch (err) {
    console.error("GET /api/books error:", err);
    return NextResponse.json(
      { error: "Failed to load books" },
      { status: 500 }
    );
  }
}
