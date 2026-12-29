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
import { QuoteBanner } from "@/components/QuoteBanner";
import { useUiLang } from "@/components/LanguageContext";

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
  const { uiLang, setUiLang } = useUiLang();
  const isHi = uiLang === "hi";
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
      {/* Top Speaker Quotes on Why Reading is Necessary */}
      <QuoteBanner />

      {/* Hero Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-[#c2410c] to-[#9a3412] text-white p-6 sm:p-8 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {isHi
                  ? "सरैनी गाँव डिजिटल पुस्तकालय • पढ़ें और सुनें"
                  : "Saraini Village Digital Library • Read & Listen"}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold leading-snug">
              {isHi
                ? "पढ़ें और सुनें — हर भाषा, हर उम्र के लिए किताबें"
                : "Read & Listen — Books for Every Language and Age"}
            </h1>
            <p className="text-white/90 text-sm sm:text-base">
              {isHi
                ? "बच्चों, छात्रों, युवाओं, पेशेवरों और बुज़ुर्गों के लिए हिंदी, अवधी, हिंग्लिश और अंग्रेज़ी किताबें। किसी भी किताब को सुनने के लिए 'सुनो' बटन दबाएँ।"
                : "Hindi, Awadhi, Hinglish & English books for children, students, professionals, and elders. Tap Listen on any text book to hear it read aloud."}
            </p>
          </div>
          {!user && (
            <Link
              href="/card?tab=register"
              className="shrink-0 min-h-[48px] px-5 py-3 rounded-2xl bg-white text-[#c2410c] font-bold text-center shadow hover:bg-[#faf6ef] transition"
            >
              {isHi ? "लाइब्रेरी कार्ड बनाएँ (₹1) →" : "Get Library Card (₹1) →"}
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
            {isHi ? "कार्ड / वॉलेट पर जाएँ" : "Go to Card / Wallet"}
          </Link>
        </div>
      )}

      {/* Language Switcher */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#1e1b18]">
            {isHi ? "1. भाषा चुनें" : "1. Choose Language"}
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#5c5346] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isHi ? "किताब या लेखक खोजें..." : "Search book or author..."}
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
            {isHi ? "सभी भाषाएँ" : "All Languages"}
          </button>
          {LANGUAGES.map((lang) => (
            <button
              key={lang.key}
              type="button"
              onClick={() => {
                setSelectedLang(lang.key);
                if (lang.key === "hindi" || lang.key === "awadhi") {
                  setUiLang("hi");
                } else if (lang.key === "english") {
                  setUiLang("en");
                }
              }}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
                selectedLang === lang.key
                  ? "bg-[#c2410c] text-white shadow-sm"
                  : "bg-white border border-[#e7dfd3] text-[#1e1b18] hover:bg-[#efe7da]"
              }`}
            >
              {isHi ? lang.nativeLabel : lang.label}
            </button>
          ))}
        </div>
      </section>

      {/* Audience / Genre Selector */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#1e1b18]">
          {isHi ? "2. वर्ग चुनें" : "2. Choose Category"}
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
            <div className="font-bold text-sm">
              {isHi ? "सभी वर्ग" : "All"}
            </div>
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
              <div className="font-bold text-sm">
                {isHi ? aud.hindiLabel : aud.label}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Books Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-[#1e1b18]">
              {isHi ? `किताबें (${books.length})` : `Books (${books.length})`}
            </h2>
            {(selectedLang !== "all" ||
              selectedAudience !== "all" ||
              search.trim() !== "") && (
              <button
                type="button"
                onClick={() => {
                  setSelectedLang("all");
                  setSelectedAudience("all");
                  setSearch("");
                }}
                className="px-3 py-1 rounded-full bg-[#efe7da] hover:bg-[#e5dac8] text-xs font-bold text-[#1e1b18] cursor-pointer"
              >
                {isHi ? "फ़िल्टर हटाएँ ✕" : "Clear filters ✕"}
              </button>
            )}
          </div>
          {loading && (
            <span className="text-xs text-[#5c5346] font-medium">
              {isHi ? "लोड हो रहा है..." : "Updating..."}
            </span>
          )}
        </div>

        {books.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#e7dfd3] p-10 text-center space-y-2">
            <p className="font-bold text-lg">
              {isHi
                ? "इस चयन में अभी कोई किताब नहीं मिली।"
                : "No books match this filter yet."}
            </p>
            <p className="text-sm text-[#5c5346]">
              {isHi
                ? "कृपया 'सभी भाषाएँ' चुनें या खोज बदलें।"
                : "Try selecting 'All Languages' or clearing your search."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {books.map((book) => {
              const langMeta = getLanguageMeta(book.language);
              const audMeta = getAudienceMeta(book.audience);
              const isBorrowed = activeBorrows.some((b) => b.bookId === book.id);
              const canOpen = book.isFree || isBorrowed;

              const spineColors: Record<string, string> = {
                children: "from-amber-500 to-orange-600",
                students: "from-indigo-600 to-blue-700",
                mid_age: "from-emerald-600 to-teal-700",
                professionals: "from-slate-700 to-slate-900",
                elders: "from-rose-700 to-red-900",
                other: "from-[#c2410c] to-[#7c2d12]",
              };
              const coverGradient =
                spineColors[book.audience] || spineColors.other;

              return (
                <article
                  key={book.id}
                  className="bg-white rounded-3xl border border-[#e7dfd3] overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition duration-200"
                >
                  <div>
                    <div
                      className={`bg-gradient-to-br ${coverGradient} p-5 text-white relative flex items-center justify-between gap-3`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-12 h-14 rounded-lg bg-white/15 backdrop-blur border border-white/25 flex items-center justify-center text-2xl shrink-0 shadow-inner">
                          {book.coverEmoji || "📖"}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold uppercase tracking-wider text-white/80">
                            {isHi
                              ? `${langMeta.nativeLabel} • ${audMeta.hindiLabel}`
                              : `${langMeta.label} • ${audMeta.label}`}
                          </div>
                          <h3 className="font-bold text-base leading-snug line-clamp-2">
                            {book.title}
                          </h3>
                        </div>
                      </div>
                      {book.isFree ? (
                        <span className="px-2.5 py-1 rounded-full bg-white text-emerald-800 text-xs font-extrabold shrink-0 shadow-xs">
                          {isHi ? "मुफ्त" : "FREE"}
                        </span>
                      ) : isBorrowed ? (
                        <span className="px-2.5 py-1 rounded-full bg-white text-blue-800 text-xs font-extrabold shrink-0 shadow-xs">
                          {isHi ? "सक्रिय" : "ACTIVE"}
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-amber-300 text-[#1e1b18] text-xs font-extrabold shrink-0 shadow-xs">
                          ₹{book.borrowPriceInr}
                        </span>
                      )}
                    </div>

                    <div className="p-5 pb-3 space-y-2">
                      <p className="text-xs font-semibold text-[#5c5346]">
                        {isHi ? `लेखक: ${book.author}` : `By ${book.author}`}
                        {!book.isFree &&
                          (isHi
                            ? ` • ${book.borrowDays} दिन के लिए`
                            : ` • ${book.borrowDays} days borrow`)}
                      </p>
                      {book.description && (
                        <p className="text-sm text-[#3f3831] line-clamp-2 leading-relaxed">
                          {book.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="px-5 pb-5 pt-2 flex items-center gap-2">
                    {canOpen ? (
                      <>
                        <Link
                          href={`/books/${book.id}`}
                          className="flex-1 min-h-[46px] px-3 py-2.5 rounded-xl bg-[#1e1b18] text-white text-sm font-bold flex items-center justify-center gap-1.5 hover:bg-black transition"
                        >
                          <BookOpen className="w-4 h-4" />
                          <span>{isHi ? "पढ़ें" : "Read"}</span>
                        </Link>
                        {book.hasText && (
                          <Link
                            href={`/books/${book.id}?listen=1`}
                            className="flex-1 min-h-[46px] px-3 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-800 transition"
                          >
                            <Headphones className="w-4 h-4" />
                            <span>{isHi ? "सुनो" : "Listen"}</span>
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
                            ? isHi
                              ? "उधार लिया जा रहा है..."
                              : "Borrowing..."
                            : isHi
                            ? `₹${book.borrowPriceInr} में उधार लें (${book.borrowDays} दिन)`
                            : `Borrow ₹${book.borrowPriceInr} (${book.borrowDays} days)`}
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
