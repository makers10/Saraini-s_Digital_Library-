"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Flame,
  Headphones,
  LayoutGrid,
  List,
  Lock,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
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
  readCount: number;
}

interface ActiveBorrow {
  bookId: number;
  expiresAt: string;
}

const SPINE_COLORS: Record<string, string> = {
  children: "from-amber-500 to-orange-600",
  students: "from-indigo-600 to-blue-700",
  mid_age: "from-emerald-600 to-teal-700",
  professionals: "from-slate-700 to-slate-900",
  elders: "from-rose-700 to-red-900",
  other: "from-[#c2410c] to-[#7c2d12]",
};

export function LibraryCatalog({
  initialBooks,
}: {
  initialBooks: CatalogBook[];
}) {
  const { uiLang, setUiLang } = useUiLang();
  const isHi = uiLang === "hi";

  const [allBooks] = useState<CatalogBook[]>(initialBooks);
  const [books, setBooks] = useState<CatalogBook[]>(initialBooks);
  const [selectedLang, setSelectedLang] = useState<string>("all");
  const [selectedAudience, setSelectedAudience] = useState<string>("all");
  const [priceFilter, setPriceFilter] = useState<"all" | "free" | "paid">("all");
  const [formatFilter, setFormatFilter] = useState<"all" | "tts" | "link">("all");
  const [sortBy, setSortBy] = useState<"newest" | "most_read">("newest");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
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

  // Faceted counts (inspired by NDLI / DOAB / Open Library)
  const counts = useMemo(() => {
    const langCounts: Record<string, number> = {};
    const audCounts: Record<string, number> = {};
    let freeCount = 0;
    let ttsCount = 0;

    for (const b of allBooks) {
      langCounts[b.language] = (langCounts[b.language] || 0) + 1;
      audCounts[b.audience] = (audCounts[b.audience] || 0) + 1;
      if (b.isFree) freeCount++;
      if (b.hasText) ttsCount++;
    }
    return { langCounts, audCounts, freeCount, ttsCount };
  }, [allBooks]);

  const mostReadBooks = useMemo(() => {
    return [...allBooks]
      .filter((b) => b.readCount > 0)
      .sort((a, b) => b.readCount - a.readCount)
      .slice(0, 3);
  }, [allBooks]);

  const visibleBooks = useMemo(() => {
    const filtered = books.filter((b) => {
      if (priceFilter === "free" && !b.isFree) return false;
      if (priceFilter === "paid" && b.isFree) return false;
      if (formatFilter === "tts" && !b.hasText) return false;
      if (formatFilter === "link" && b.hasText) return false;
      return true;
    });
    if (sortBy === "most_read") {
      return [...filtered].sort((a, b) => b.readCount - a.readCount);
    }
    return filtered;
  }, [books, priceFilter, formatFilter, sortBy]);

  const hasActiveFilters =
    selectedLang !== "all" ||
    selectedAudience !== "all" ||
    priceFilter !== "all" ||
    formatFilter !== "all" ||
    search.trim() !== "";

  const clearAllFilters = () => {
    setSelectedLang("all");
    setSelectedAudience("all");
    setPriceFilter("all");
    setFormatFilter("all");
    setSearch("");
  };

  const handleBorrow = async (book: CatalogBook) => {
    if (!user) {
      setToast(
        isHi
          ? "किताब उधार लेने के लिए कृपया पहले अपना लाइब्रेरी कार्ड लॉगिन करें।"
          : "Please sign in or create your Library Card first (/card)."
      );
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
      setToast(
        isHi
          ? `"${book.title}" उधार ली गई! अब आप पढ़ सकते हैं।`
          : `Borrowed "${book.title}"! Enjoy reading.`
      );
    } finally {
      setBorrowingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Library Availability & Language Breakdown Bar */}
      <div className="bg-white rounded-2xl border border-[#e7dfd3] px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="text-sm font-bold text-[#1e1b18] flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#c2410c]" />
          <span>
            {isHi
              ? `कुल उपलब्ध किताबें: ${allBooks.length}`
              : `Total Books Available: ${allBooks.length}`}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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
              className={`px-3 py-1 rounded-full text-xs font-bold border transition cursor-pointer ${
                selectedLang === lang.key
                  ? "bg-[#c2410c] text-white border-[#c2410c]"
                  : "bg-[#faf6ef] text-[#1e1b18] border-[#e7dfd3] hover:border-[#c2410c]"
              }`}
            >
              {isHi ? lang.nativeLabel : lang.label}:{" "}
              {counts.langCounts[lang.key] || 0}
            </button>
          ))}
        </div>
      </div>

      {/* Top Speaker Quotes on Why Reading is Necessary */}
      <QuoteBanner />

      {/* Hero + Search Bar (inspired by Open Library & Internet Archive) */}
      <section className="rounded-3xl bg-gradient-to-br from-[#c2410c] to-[#9a3412] text-white p-6 sm:p-8 shadow-md space-y-5">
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

        {/* Prominent Centered Search + Stats Strip */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
          <div className="relative lg:col-span-7">
            <Search className="w-5 h-5 text-[#5c5346] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isHi
                  ? "किताब का नाम, लेखक या विषय खोजें..."
                  : "Search by book title, author, or topic..."
              }
              className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white text-[#1e1b18] placeholder-[#786e62] focus:outline-none shadow-sm text-sm sm:text-base"
            />
          </div>
          <div className="lg:col-span-5 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-2xl bg-white/12 px-3 py-2">
              <div className="text-lg font-extrabold">{allBooks.length}</div>
              <div className="text-[11px] text-white/85">
                {isHi ? "कुल किताबें" : "Total Books"}
              </div>
            </div>
            <div className="rounded-2xl bg-white/12 px-3 py-2">
              <div className="text-lg font-extrabold">{counts.freeCount}</div>
              <div className="text-[11px] text-white/85">
                {isHi ? "मुफ्त किताबें" : "Free Books"}
              </div>
            </div>
            <div className="rounded-2xl bg-white/12 px-3 py-2">
              <div className="text-lg font-extrabold">{counts.ttsCount}</div>
              <div className="text-[11px] text-white/85">
                {isHi ? "ऑडियो (TTS)" : "Audio TTS"}
              </div>
            </div>
          </div>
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

      {/* Most Read Books Spotlight */}
      {mostReadBooks.length > 0 && (
        <section className="bg-white rounded-3xl border border-[#e7dfd3] p-5 space-y-3 shadow-xs">
          <h2 className="text-base font-bold text-[#1e1b18] flex items-center gap-2">
            <Flame className="w-5 h-5 text-[#c2410c]" />
            <span>
              {isHi
                ? "सबसे ज़्यादा पढ़ी गई किताबें"
                : "Most Read Books"}
            </span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {mostReadBooks.map((book, idx) => (
              <Link
                key={book.id}
                href={`/books/${book.id}`}
                className="p-3.5 rounded-2xl bg-[#faf6ef] border border-[#e7dfd3] hover:border-[#c2410c] flex items-center justify-between gap-3 transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-[#c2410c] text-white font-extrabold text-sm flex items-center justify-center shrink-0">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#1e1b18] truncate">
                      {book.title}
                    </div>
                    <div className="text-xs text-[#5c5346] truncate">
                      {book.author}
                    </div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-white border border-[#e7dfd3] text-xs font-bold text-[#c2410c] shrink-0">
                  {isHi ? `${book.readCount} बार` : `${book.readCount} reads`}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Language Quick Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedLang("all")}
          className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
            selectedLang === "all"
              ? "bg-[#1e1b18] text-white shadow-sm"
              : "bg-white border border-[#e7dfd3] text-[#1e1b18] hover:bg-[#efe7da]"
          }`}
        >
          {isHi ? `सभी भाषाएँ (${allBooks.length})` : `All Languages (${allBooks.length})`}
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
            className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
              selectedLang === lang.key
                ? "bg-[#c2410c] text-white shadow-sm"
                : "bg-white border border-[#e7dfd3] text-[#1e1b18] hover:bg-[#efe7da]"
            }`}
          >
            {isHi ? lang.nativeLabel : lang.label} (
            {counts.langCounts[lang.key] || 0})
          </button>
        ))}
      </div>

      {/* Two-Column Faceted Layout (inspired by NDLI, DOAB & HathiTrust) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Faceted Filter Sidebar */}
        <aside className="lg:col-span-3 bg-white rounded-3xl border border-[#e7dfd3] p-5 space-y-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm flex items-center gap-2 text-[#1e1b18]">
              <SlidersHorizontal className="w-4 h-4 text-[#c2410c]" />
              <span>{isHi ? "फ़िल्टर (वर्ग व प्रकार)" : "Filters & Categories"}</span>
            </h2>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-bold text-[#c2410c] hover:underline cursor-pointer"
              >
                {isHi ? "रीसेट" : "Reset"}
              </button>
            )}
          </div>

          {/* Audience / Category Facets */}
          <div className="space-y-1.5">
            <div className="text-xs font-bold uppercase tracking-wider text-[#5c5346] mb-2">
              {isHi ? "पाठक वर्ग" : "Audience"}
            </div>
            <button
              type="button"
              onClick={() => setSelectedAudience("all")}
              className={`w-full px-3 py-2 rounded-xl text-sm font-semibold flex items-center justify-between cursor-pointer transition ${
                selectedAudience === "all"
                  ? "bg-[#1e1b18] text-white"
                  : "hover:bg-[#faf6ef] text-[#1e1b18]"
              }`}
            >
              <span>🌟 {isHi ? "सभी वर्ग" : "All Categories"}</span>
              <span className="text-xs opacity-75">{allBooks.length}</span>
            </button>
            {AUDIENCES.map((aud) => (
              <button
                key={aud.key}
                type="button"
                onClick={() => setSelectedAudience(aud.key)}
                className={`w-full px-3 py-2 rounded-xl text-sm font-semibold flex items-center justify-between cursor-pointer transition ${
                  selectedAudience === aud.key
                    ? "bg-[#c2410c] text-white"
                    : "hover:bg-[#faf6ef] text-[#1e1b18]"
                }`}
              >
                <span>
                  {aud.emoji} {isHi ? aud.hindiLabel : aud.label}
                </span>
                <span className="text-xs opacity-75">
                  {counts.audCounts[aud.key] || 0}
                </span>
              </button>
            ))}
          </div>

          {/* Price Facet */}
          <div className="space-y-1.5 pt-3 border-t border-[#f2ece1]">
            <div className="text-xs font-bold uppercase tracking-wider text-[#5c5346] mb-2">
              {isHi ? "शुल्क" : "Access"}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { k: "all", hi: "सभी", en: "All" },
                  { k: "free", hi: "मुफ्त", en: "Free" },
                  { k: "paid", hi: "उधार", en: "Borrow" },
                ] as const
              ).map((p) => (
                <button
                  key={p.k}
                  type="button"
                  onClick={() => setPriceFilter(p.k)}
                  className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    priceFilter === p.k
                      ? "bg-[#1e1b18] text-white"
                      : "bg-[#faf6ef] text-[#1e1b18] border border-[#e7dfd3]"
                  }`}
                >
                  {isHi ? p.hi : p.en}
                </button>
              ))}
            </div>
          </div>

          {/* Format Facet */}
          <div className="space-y-1.5 pt-3 border-t border-[#f2ece1]">
            <div className="text-xs font-bold uppercase tracking-wider text-[#5c5346] mb-2">
              {isHi ? "माध्यम" : "Format"}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { k: "all", hi: "सभी", en: "All" },
                  { k: "tts", hi: "ऑडियो", en: "Audio" },
                  { k: "link", hi: "PDF/लिंक", en: "PDF/Link" },
                ] as const
              ).map((f) => (
                <button
                  key={f.k}
                  type="button"
                  onClick={() => setFormatFilter(f.k)}
                  className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    formatFilter === f.k
                      ? "bg-[#1e1b18] text-white"
                      : "bg-[#faf6ef] text-[#1e1b18] border border-[#e7dfd3]"
                  }`}
                >
                  {isHi ? f.hi : f.en}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Books Shelf */}
        <section className="lg:col-span-9 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl border border-[#e7dfd3] px-4 py-3">
            <div className="flex items-center gap-3">
              <h2 className="text-base sm:text-lg font-bold text-[#1e1b18]">
                {isHi
                  ? `किताबें (${visibleBooks.length})`
                  : `Books (${visibleBooks.length})`}
              </h2>
              {loading && (
                <span className="text-xs text-[#5c5346] font-medium">
                  {isHi ? "लोड हो रहा है..." : "Updating..."}
                </span>
              )}
            </div>

            {/* Sort + Grid / List View Toggle */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 bg-[#faf6ef] p-1 rounded-xl border border-[#e7dfd3]">
                <button
                  type="button"
                  onClick={() => setSortBy("newest")}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    sortBy === "newest"
                      ? "bg-white text-[#c2410c] shadow-xs"
                      : "text-[#5c5346]"
                  }`}
                >
                  {isHi ? "नई" : "Newest"}
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy("most_read")}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    sortBy === "most_read"
                      ? "bg-white text-[#c2410c] shadow-xs"
                      : "text-[#5c5346]"
                  }`}
                >
                  {isHi ? "सर्वाधिक पढ़ी" : "Most Read"}
                </button>
              </div>
              <div className="flex items-center gap-1 bg-[#faf6ef] p-1 rounded-xl border border-[#e7dfd3]">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-label="Grid view"
                className={`p-2 rounded-lg cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-white text-[#c2410c] shadow-xs"
                    : "text-[#5c5346]"
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-label="List view"
                className={`p-2 rounded-lg cursor-pointer ${
                  viewMode === "list"
                    ? "bg-white text-[#c2410c] shadow-xs"
                    : "text-[#5c5346]"
                }`}
              >
                <List className="w-4 h-4" />
              </button>
              </div>
            </div>
          </div>

          {visibleBooks.length === 0 ? (
            <div className="bg-white rounded-3xl border border-[#e7dfd3] p-10 text-center space-y-3">
              <p className="font-bold text-lg">
                {isHi
                  ? "इस चयन में अभी कोई किताब नहीं मिली।"
                  : "No books match this filter yet."}
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-4 py-2 rounded-xl bg-[#c2410c] text-white text-sm font-bold cursor-pointer"
              >
                {isHi ? "सभी किताबें दिखाएँ" : "Show All Books"}
              </button>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {visibleBooks.map((book) => {
                const langMeta = getLanguageMeta(book.language);
                const audMeta = getAudienceMeta(book.audience);
                const isBorrowed = activeBorrows.some(
                  (b) => b.bookId === book.id
                );
                const canOpen = book.isFree || isBorrowed;
                const coverGradient =
                  SPINE_COLORS[book.audience] || SPINE_COLORS.other;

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
                            <div className="text-[11px] font-bold uppercase tracking-wider text-white/85">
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
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#5c5346]">
                          <span className="truncate">
                            {isHi ? `लेखक: ${book.author}` : `By ${book.author}`}
                            {!book.isFree &&
                              (isHi
                                ? ` • ${book.borrowDays} दिन`
                                : ` • ${book.borrowDays}d`)}
                          </span>
                          <span className="shrink-0 text-[#c2410c] font-bold">
                            {isHi
                              ? `${book.readCount} बार पढ़ी`
                              : `${book.readCount} reads`}
                          </span>
                        </div>
                        {book.description && (
                          <p className="text-sm text-[#3f3831] line-clamp-2 leading-relaxed">
                            {book.description}
                          </p>
                        )}
                      </div>
                    </div>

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
          ) : (
            /* List View (inspired by Standard Ebooks & Project Gutenberg) */
            <div className="space-y-3">
              {visibleBooks.map((book) => {
                const langMeta = getLanguageMeta(book.language);
                const audMeta = getAudienceMeta(book.audience);
                const isBorrowed = activeBorrows.some(
                  (b) => b.bookId === book.id
                );
                const canOpen = book.isFree || isBorrowed;
                const coverGradient =
                  SPINE_COLORS[book.audience] || SPINE_COLORS.other;

                return (
                  <article
                    key={book.id}
                    className="bg-white rounded-2xl border border-[#e7dfd3] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs hover:border-[#c2410c] transition"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <span
                        className={`w-12 h-14 rounded-xl bg-gradient-to-br ${coverGradient} text-white flex items-center justify-center text-2xl shrink-0 shadow-xs`}
                      >
                        {book.coverEmoji || "📖"}
                      </span>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-base text-[#1e1b18]">
                            {book.title}
                          </h3>
                          <span className="px-2 py-0.5 rounded-full bg-[#faf6ef] border border-[#e7dfd3] text-[11px] font-bold">
                            {isHi ? langMeta.nativeLabel : langMeta.label} •{" "}
                            {isHi ? audMeta.hindiLabel : audMeta.label}
                          </span>
                        </div>
                        <p className="text-xs text-[#5c5346]">
                          {isHi ? `लेखक: ${book.author}` : `By ${book.author}`}
                        </p>
                        {book.description && (
                          <p className="text-sm text-[#3f3831] line-clamp-1">
                            {book.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {canOpen ? (
                        <>
                          <Link
                            href={`/books/${book.id}`}
                            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1e1b18] text-white text-sm font-bold flex items-center gap-1.5"
                          >
                            <BookOpen className="w-4 h-4" />
                            <span>{isHi ? "पढ़ें" : "Read"}</span>
                          </Link>
                          {book.hasText && (
                            <Link
                              href={`/books/${book.id}?listen=1`}
                              className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-700 text-white text-sm font-bold flex items-center gap-1.5"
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
                          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#c2410c] text-white text-sm font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Lock className="w-4 h-4" />
                          <span>
                            {isHi
                              ? `₹${book.borrowPriceInr} उधार लें`
                              : `Borrow ₹${book.borrowPriceInr}`}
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
    </div>
  );
}
