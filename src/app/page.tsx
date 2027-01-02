import { count, desc } from "drizzle-orm";
import { db } from "@/db";
import { books, readingLogs } from "@/db/schema";
import { LibraryCatalog, type CatalogBook } from "@/components/LibraryCatalog";
import { fetchBookorbitBooks } from "@/lib/bookorbit";
import { getLocalPdfBooks } from "@/lib/localPdfs";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let dbBooks: CatalogBook[] = [];
  try {
    const [rows, logCounts] = await Promise.all([
      db.select().from(books).orderBy(desc(books.createdAt)).limit(60),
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

    dbBooks = rows.map((r) => ({
      id: r.id,
      title: r.title,
      author: r.author,
      description: r.description,
      language: r.language,
      audience: r.audience,
      genre: r.genre,
      isFree: r.isFree,
      borrowPriceInr: r.borrowPriceInr,
      borrowDays: r.borrowDays,
      sourceType: r.sourceType,
      externalUrl: r.externalUrl,
      coverEmoji: r.coverEmoji,
      hasText: Boolean(r.contentText && r.contentText.trim().length > 0),
      readCount: readMap.get(r.id) ?? 0,
    }));
  } catch {
    dbBooks = [];
  }

  const localBooks = getLocalPdfBooks();
  const ghBooks = await fetchBookorbitBooks();
  const existingUrls = new Set(
    dbBooks.map((b) => b.externalUrl).filter(Boolean)
  );
  const dedupLocal = localBooks.filter((b) => !existingUrls.has(b.externalUrl));
  for (const b of dedupLocal) {
    if (b.externalUrl) existingUrls.add(b.externalUrl);
  }
  const mergedBooks = [
    ...dbBooks,
    ...dedupLocal,
    ...ghBooks.filter((b) => !existingUrls.has(b.externalUrl)),
  ];

  return <LibraryCatalog initialBooks={mergedBooks} />;
}
