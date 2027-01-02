import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq, gt } from "drizzle-orm";
import { ArrowLeft, ExternalLink, Lock } from "lucide-react";
import { db } from "@/db";
import { books, borrows, readingLogs } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getAudienceMeta, getLanguageMeta } from "@/lib/constants";
import { isSafeBookUrl } from "@/lib/http";
import { TtsPlayer } from "@/components/TtsPlayer";
import { KindlePdfReader } from "@/components/KindlePdfReader";
import { getBookorbitBookById } from "@/lib/bookorbit";
import { getLocalPdfBookById } from "@/lib/localPdfs";

export const dynamic = "force-dynamic";

export default async function BookReaderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ listen?: string }>;
}) {
  const { id } = await params;
  const { listen } = await searchParams;

  if (id.startsWith("local-")) {
    const localBook = getLocalPdfBookById(id);
    if (!localBook || !localBook.externalUrl) notFound();
    return (
      <div className="w-screen relative left-1/2 -translate-x-1/2 -mt-6 -mb-10">
        <KindlePdfReader pdfUrl={localBook.externalUrl} title={localBook.title} />
      </div>
    );
  }

  if (id.startsWith("gh-")) {
    const ghBook = await getBookorbitBookById(id);
    if (!ghBook || !ghBook.externalUrl) notFound();
    return (
      <div className="w-screen relative left-1/2 -translate-x-1/2 -mt-6 -mb-10">
        <KindlePdfReader pdfUrl={ghBook.externalUrl} title={ghBook.title} />
      </div>
    );
  }

  const bookId = Number(id);
  if (!bookId) notFound();

  let book: typeof books.$inferSelect | undefined;
  try {
    const [found] = await db
      .select()
      .from(books)
      .where(eq(books.id, bookId))
      .limit(1);
    book = found;
  } catch (err) {
    console.error("Failed to load book:", err);
    return (
      <div className="max-w-xl mx-auto bg-white rounded-3xl border border-[#e7dfd3] p-8 text-center space-y-4 shadow-sm">
        <h1 className="text-2xl font-bold text-[#1e1b18]">
          Could not open this book right now
        </h1>
        <p className="text-sm text-[#5c5346]">
          The library database is temporarily unreachable. Please try again in a
          moment.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1e1b18] text-white font-bold inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Books</span>
          </Link>
        </div>
      </div>
    );
  }

  if (!book) notFound();

  const user = await getCurrentUser().catch(() => null);

  let hasAccess = book.isFree;
  if (!hasAccess && user) {
    try {
      const [activeBorrow] = await db
        .select()
        .from(borrows)
        .where(
          and(
            eq(borrows.userId, user.id),
            eq(borrows.bookId, book.id),
            gt(borrows.expiresAt, new Date())
          )
        )
        .limit(1);
      hasAccess = Boolean(activeBorrow);
    } catch {
      hasAccess = false;
    }
  }

  if (!hasAccess) {
    return (
      <div className="max-w-xl mx-auto bg-white rounded-3xl border border-[#e7dfd3] p-8 text-center space-y-5 shadow-sm">
        <Lock className="w-12 h-12 text-[#c2410c] mx-auto" />
        <h1 className="text-2xl font-bold">{book.title}</h1>
        <p className="text-[#5c5346]">
          This book costs <strong>₹{book.borrowPriceInr}</strong> to borrow for{" "}
          {book.borrowDays} days.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="min-h-[48px] px-5 py-3 rounded-xl bg-[#1e1b18] text-white font-bold flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Books</span>
          </Link>
        </div>
      </div>
    );
  }

  // Record book open (non-blocking so logging errors never prevent reading)
  try {
    await db.insert(readingLogs).values({
      userId: user?.id ?? null,
      bookId: book.id,
      action: book.sourceType === "text" ? "open" : "external_click",
    });
  } catch (err) {
    console.error("readingLogs insert failed:", err);
  }

  const langMeta = getLanguageMeta(book.language);
  const audMeta = getAudienceMeta(book.audience);

  const isPdfBook =
    !book.contentText?.trim() &&
    Boolean(
      book.externalUrl &&
        (book.externalUrl.toLowerCase().endsWith(".pdf") ||
          book.externalUrl.startsWith("/pdfs/"))
    );

  if (isPdfBook && book.externalUrl) {
    return (
      <div className="w-screen relative left-1/2 -translate-x-1/2 -mt-6 -mb-10">
        <KindlePdfReader pdfUrl={book.externalUrl} title={book.title} />
      </div>
    );
  }

  return (
    <div className="w-[90vw] relative left-1/2 -translate-x-1/2 space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm font-bold text-[#c2410c] hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Library / सभी किताबें</span>
      </Link>

      <div className="bg-white rounded-3xl border border-[#e7dfd3] p-6 sm:p-8 space-y-3 shadow-xs">
        <div className="flex items-start gap-4">
          <span className="w-14 h-14 rounded-2xl bg-[#faf6ef] border border-[#e7dfd3] flex items-center justify-center text-3xl shrink-0">
            {book.coverEmoji || "📖"}
          </span>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1e1b18]">
              {book.title}
            </h1>
            <p className="text-sm text-[#5c5346] mt-1">
              By {book.author} • {langMeta.nativeLabel} • {audMeta.emoji}{" "}
              {audMeta.label}
            </p>
          </div>
        </div>
        {book.description && (
          <p className="text-[#5c5346] text-sm sm:text-base">
            {book.description}
          </p>
        )}
      </div>

      {book.contentText && book.contentText.trim().length > 0 ? (
        <TtsPlayer
          bookId={book.id}
          language={book.language}
          contentText={book.contentText}
          autoStart={listen === "1"}
        />
      ) : book.externalUrl && isSafeBookUrl(book.externalUrl) ? (
        book.externalUrl.toLowerCase().endsWith(".pdf") ||
        book.externalUrl.startsWith("/pdfs/") ? (
          <KindlePdfReader pdfUrl={book.externalUrl} title={book.title} />
        ) : (
          <div className="bg-white rounded-3xl border border-[#e7dfd3] p-8 text-center space-y-4">
            <a
              href={book.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-[#c2410c] text-white font-bold hover:bg-[#9a3412]"
            >
              <span>किताब खोलें / Open Book</span>
              <ExternalLink className="w-5 h-5" />
            </a>
          </div>
        )
      ) : null}
    </div>
  );
}
