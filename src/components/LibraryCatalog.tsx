"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BookOpen, Headphones, Lock, Search, Sparkles } from "lucide-react";
import {
  AUDIENCES,
  LANGUAGES,
  getAudienceMeta,
  getLanguageMeta,
} from "@/lib/constants";

export interface CatalogBook {
  id: number;
  title: string;
  author: string;
  description: string;
  language: string;
  audience: string;
  isFree: boolean;
  borrowPriceInr: number;
  borrowDays: number;
  sourceType: string;
  externalUrl: string | null;
  coverEmoji: string;
  hasText: boolean;
}

interface ActiveBorrow {
  bookId: number;
  expiresAt: string;
}

export function LibraryCatalog({
  initialBooks,
}: {
  initialBooks: CatalogBook[];
}) {
  const [books, setBooks] = useState<CatalogBook[]>(initialBooks);
  const [selectedLang, setSelectedLang] = useState<string>("all");
  const [selectedAudience, setSelectedAudience] = useState<string>("all");
  const [search, setSearch] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  const [user, setUser] = useState<{
    id: number;
    cardId: string;
    walletBalanceInr: number;
  } | null>(null);
  const [activeBorrows, setActiveBorrows] = useState<ActiveBorrow[]>([]);
  const [borrowingId, setBorrowingId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
          setActiveBorrows(data.activeBorrows || []);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const controller = new AbortController();
    const params = new URLSearchParams();
    if (selectedLang !== "all") params.set("language", selectedLang);
    if (selectedAudience !== "all") params.set("audience", selectedAudience);
    if (search.trim()) params.set("q", search.trim());

    setLoading(true);
    fetch(`/api/books?${params.toString()}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((data) => {
        if (data?.books) setBooks(data.books);
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [selectedLang, selectedAudience, search]);

  const handleBorrow = async (book: CatalogBook) => {
    if (!user) {
      setToast("Please sign in or create your Library Card first (/card).");
      return;
    }
    setBorrowingId(book.id);
    setToast(null);
    try {
      const res = await fetch(`/api/books/${book.id}/borrow`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setToast(data.error || "Could not borrow book.");
        return;
      }
      setActiveBorrows((prev) => [
        ...prev,
        { bookId: book.id, expiresAt: data.borrow.expiresAt },
      ]);
      if (typeof data.newBalanceInr === "number") {
        setUser((u) => (u ? { ...u, walletBalanceInr: data.newBalanceInr } : u));
      }
      setToast(`Borrowed "${book.title}"! Enjoy reading.`);
    } finally {
      setBorrowingId(null);
    }
  };

  return (
    <div className="space-y-7">
      {/* Hero Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-[#c2410c] to-[#9a3412] text-white p-6 sm:p-8 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Saraini Village Digital Library • Read & Listen</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold leading-snug">
              पढ़ें और सुनें — हर भाषा, हर उम्र के लिए किताबें
            </h1>
            <p className="text-white/90 text-sm sm:text-base">
              Hindi, Awadhi, Hinglish & English books for children, students,
              professionals, and elders. Tap <strong>Listen / सुनो</strong> on
              any text book to hear it read aloud.
            </p>
          </div>
          {!user && (
            <Link
              href="/card?tab=register"
              className="shrink-0 min-h-[48px] px-5 py-3 rounded-2xl bg-white text-[#c2410c] font-bold text-center shadow hover:bg-[#faf6ef] transition"
            >
              Get Library Card (₹1) →
            </Link>
          )}
        </div>
      </section>

      {toast && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 font-medium flex items-center justify-between gap-3">
          <span>{toast}</span>
          <Link
            href="/card"
            className="text-sm font-bold text-[#c2410c] underline shrink-0"
          >
            Go to Card / Wallet
          </Link>
        </div>
      )}

      {/* Language Switcher */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#1e1b18]">
            1. Choose Language / भाषा चुनें
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#5c5346] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search book or author / खोजें..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#e7dfd3] focus:outline-none focus:border-[#c2410c] text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedLang("all")}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
              selectedLang === "all"
                ? "bg-[#1e1b18] text-white shadow-sm"
                : "bg-white border border-[#e7dfd3] text-[#1e1b18] hover:bg-[#efe7da]"
            }`}
          >
            All / सभी
          </button>
          {LANGUAGES.map((lang) => (
            <button
              key={lang.key}
              type="button"
              onClick={() => setSelectedLang(lang.key)}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
                selectedLang === lang.key
                  ? "bg-[#c2410c] text-white shadow-sm"
                  : "bg-white border border-[#e7dfd3] text-[#1e1b18] hover:bg-[#efe7da]"
              }`}
            >
              {lang.nativeLabel} ({lang.label})
            </button>
          ))}
        </div>
      </section>

      {/* Audience / Genre Selector */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#1e1b18]">
          2. Choose Category / वर्ग चुनें
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-7 gap-2.5">
          <button
            type="button"
            onClick={() => setSelectedAudience("all")}
            className={`p-3 rounded-2xl border text-left cursor-pointer transition ${
              selectedAudience === "all"
                ? "bg-[#1e1b18] text-white border-[#1e1b18]"
                : "bg-white border-[#e7dfd3] hover:border-[#c2410c]"
            }`}
          >
            <div className="text-xl mb-1">🌟</div>
            <div className="font-bold text-sm">All</div>
            <div className="text-xs opacity-80">सभी वर्ग</div>
          </button>

          {AUDIENCES.map((aud) => (
            <button
              key={aud.key}
              type="button"
              onClick={() => setSelectedAudience(aud.key)}
              className={`p-3 rounded-2xl border text-left cursor-pointer transition ${
                selectedAudience === aud.key
                  ? "bg-[#c2410c] text-white border-[#c2410c]"
                  : "bg-white border-[#e7dfd3] hover:border-[#c2410c]"
              }`}
            >
              <div className="text-xl mb-1">{aud.emoji}</div>
              <div className="font-bold text-sm">{aud.label}</div>
              <div className="text-xs opacity-80">{aud.hindiLabel}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Books Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#1e1b18]">
            Books / किताबें ({books.length})
          </h2>
          {loading && (
            <span className="text-xs text-[#5c5346] font-medium">
              Updating...
            </span>
          )}
        </div>

        {books.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#e7dfd3] p-10 text-center space-y-2">
            <p className="font-bold text-lg">No books match this filter yet.</p>
            <p className="text-sm text-[#5c5346]">
              Try selecting &ldquo;All / सभी&rdquo; or add books from the Admin panel.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {books.map((book) => {
              const langMeta = getLanguageMeta(book.language);
              const audMeta = getAudienceMeta(book.audience);
              const isBorrowed = activeBorrows.some((b) => b.bookId === book.id);
              const canOpen = book.isFree || isBorrowed;

              return (
                <article
                  key={book.id}
                  className="bg-white rounded-2xl border border-[#e7dfd3] p-5 flex flex-col justify-between gap-4 shadow-xs hover:shadow-md transition"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="w-12 h-12 rounded-2xl bg-[#faf6ef] border border-[#e7dfd3] flex items-center justify-center text-2xl shrink-0">
                          {book.coverEmoji || "📖"}
                        </span>
                        <div>
                          <h3 className="font-bold text-base leading-snug text-[#1e1b18]">
                            {book.title}
                          </h3>
                          <p className="text-xs text-[#5c5346]">
                            {book.author}
                          </p>
                        </div>
                      </div>
                      {book.isFree ? (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold shrink-0">
                          FREE / मुफ्त
                        </span>
                      ) : isBorrowed ? (
                        <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold shrink-0">
                          BORROWED
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold shrink-0">
                          ₹{book.borrowPriceInr} / {book.borrowDays}d
                        </span>
                      )}
                    </div>

                    {book.description && (
                      <p className="text-sm text-[#5c5346] line-clamp-2">
                        {book.description}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#faf6ef] border border-[#e7dfd3] text-xs font-semibold">
                        {langMeta.nativeLabel}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#faf6ef] border border-[#e7dfd3] text-xs font-semibold">
                        {audMeta.emoji} {audMeta.label}
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-2 border-t border-[#f2ece1] flex items-center gap-2">
                    {canOpen ? (
                      <>
                        <Link
                          href={`/books/${book.id}`}
                          className="flex-1 min-h-[46px] px-3 py-2.5 rounded-xl bg-[#1e1b18] text-white text-sm font-bold flex items-center justify-center gap-1.5 hover:bg-black transition"
                        >
                          <BookOpen className="w-4 h-4" />
                          <span>Read / पढ़ें</span>
                        </Link>
                        {book.hasText && (
                          <Link
                            href={`/books/${book.id}?listen=1`}
                            className="flex-1 min-h-[46px] px-3 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-800 transition"
                          >
                            <Headphones className="w-4 h-4" />
                            <span>Listen / सुनो</span>
                          </Link>
                        )}
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={borrowingId === book.id}
                        onClick={() => handleBorrow(book)}
                        className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#c2410c] text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#9a3412] disabled:opacity-60 cursor-pointer transition"
                      >
                        <Lock className="w-4 h-4" />
                        <span>
                          {borrowingId === book.id
                            ? "Borrowing..."
                            : `Borrow ₹${book.borrowPriceInr} (${book.borrowDays} days) / उधार लें`}
                        </span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
