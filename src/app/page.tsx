import { desc } from "drizzle-orm";
import { db } from "@/db";
import { books } from "@/db/schema";
import { LibraryCatalog, type CatalogBook } from "@/components/LibraryCatalog";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let initialBooks: CatalogBook[] = [];
  try {
    const rows = await db
      .select()
      .from(books)
      .orderBy(desc(books.createdAt))
      .limit(60);

    initialBooks = rows.map((r) => ({
      id: r.id,
      title: r.title,
      author: r.author,
      description: r.description,
      language: r.language,
      audience: r.audience,
      isFree: r.isFree,
      borrowPriceInr: r.borrowPriceInr,
      borrowDays: r.borrowDays,
      sourceType: r.sourceType,
      externalUrl: r.externalUrl,
      coverEmoji: r.coverEmoji,
      hasText: Boolean(r.contentText && r.contentText.trim().length > 0),
    }));
  } catch {
    initialBooks = [];
  }

  return <LibraryCatalog initialBooks={initialBooks} />;
}
