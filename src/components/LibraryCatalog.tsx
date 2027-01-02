"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  BookOpenText,
  Flame,
  Headphones,
  LayoutGrid,
  List,
  Lock,
  MessageCircle,
  Search,
  Sparkles,
  User,
  X,
} from "lucide-react";
import {
  AUDIENCES,
  GENRES,
  LANGUAGES,
  getAudienceMeta,
  getGenreMeta,
  getLanguageMeta,
} from "@/lib/constants";
import { QuoteBanner } from "@/components/QuoteBanner";
import { BookshelfStrip } from "@/components/BookshelfStrip";
import { useUiLang } from "@/components/LanguageContext";

export interface CatalogBook {
  id: number | string;
  title: string;
  author: string;
  description: string;
  language: string;
  audience: string;
  genre: string;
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
  bookId: number | string;
  expiresAt: string;
}

const VALID_STACK_IMAGES = new Set([
  "romance",
  "fantasy",
  "mystery",
  "thriller",
  "horror",
  "sci-fi",
  "fiction",
  "non-fiction",
  "biography",
  "self-help",
  "history",
  "religion",
  "kids",
  "crime-thriller",
  "drama",
]);

function getBookCoverImage(genre: string): string {
  return VALID_STACK_IMAGES.has(genre)
    ? `/stacks/${genre}.jpg`
    : "/stacks/featured.jpg";
}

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
  const [selectedGenre, setSelectedGenre] = useState<string>("all");
  const [jumpTab, setJumpTab] = useState<"all" | "free" | "tts" | "most_read">(
    "all"
  );
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState<string>("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loading, setLoading] = useState<boolean>(false);

  const [user, setUser] = useState<{
    id: number;
    cardId: string;
    walletBalanceInr: number;
  } | null>(null);
  const [activeBorrows, setActiveBorrows] = useState<ActiveBorrow[]>([]);
  const [borrowingId, setBorrowingId] = useState<number | string | null>(null);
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
    if (selectedGenre !== "all") params.set("genre", selectedGenre);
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
  }, [selectedLang, selectedAudience, selectedGenre, search]);

  const counts = useMemo(() => {
    const langCounts: Record<string, number> = {};
    const audCounts: Record<string, number> = {};
    const genreCounts: Record<string, number> = {};
    for (const b of allBooks) {
      langCounts[b.language] = (langCounts[b.language] || 0) + 1;
      audCounts[b.audience] = (audCounts[b.audience] || 0) + 1;
      genreCounts[b.genre] = (genreCounts[b.genre] || 0) + 1;
    }
    return { langCounts, audCounts, genreCounts };
  }, [allBooks]);

  const mostReadBooks = useMemo(() => {
    return [...allBooks]
      .filter((b) => b.readCount > 0)
      .sort((a, b) => b.readCount - a.readCount)
      .slice(0, 3);
  }, [allBooks]);

  const recentlyAddedBooks = useMemo(() => allBooks.slice(0, 4), [allBooks]);

  const featuredBooks = useMemo(() => {
    const freeFirst = [...allBooks].sort(
      (a, b) => Number(b.isFree) - Number(a.isFree)
    );
    return freeFirst.slice(0, 4);
  }, [allBooks]);

  const freeBooksCount = useMemo(
    () => allBooks.filter((b) => b.isFree).length,
    [allBooks]
  );

  const searchSuggestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return allBooks
      .filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.genre.toLowerCase().includes(q) ||
          b.language.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [allBooks, search]);

  const visibleBooks = useMemo(() => {
    const filtered = books.filter((b) => {
      if (jumpTab === "free" && !b.isFree) return false;
      if (jumpTab === "tts" && !b.hasText) return false;
      return true;
    });
    if (jumpTab === "most_read") {
      return [...filtered].sort((a, b) => b.readCount - a.readCount);
    }
    return filtered;
  }, [books, jumpTab]);

  const clearAllFilters = () => {
    setSelectedLang("all");
    setSelectedAudience("all");
    setSelectedGenre("all");
    setJumpTab("all");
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

  const selectedGenreMeta = getGenreMeta(selectedGenre);
  const selectedStackTitle =
    selectedGenre !== "all" && selectedGenreMeta
      ? isHi
        ? selectedGenreMeta.hindiLabel
        : selectedGenreMeta.label
      : selectedAudience !== "all"
      ? isHi
        ? getAudienceMeta(selectedAudience).hindiLabel
        : getAudienceMeta(selectedAudience).label
      : isHi
      ? "प्रमुख किताबें"
      : "Featured";

  return (
    <div className="space-y-6">
      {/* Large Editorial Hero Section with Integrated Autocomplete Search */}
      <section className="relative rounded-3xl overflow-hidden border border-[#e2dacb] bg-[#1e1510] text-white shadow-md">
        <img
          src="/blog-reading.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1e1510]/95 via-[#1e1510]/70 to-[#1e1510]/45" />

        <div className="relative z-10 px-6 py-9 sm:px-10 sm:py-12 space-y-6 max-w-4xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#c2410c] text-xs font-bold shadow-xs">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {isHi
                ? "सरैनी ग्राम डिजिटल पुस्तकालय"
                : "Saraini Village Digital Library"}
            </span>
          </div>

          <div className="space-y-2.5">
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.15]">
              {isHi
                ? "पढ़ने की आदत जगाएँ, हर घर तक ज्ञान पहुँचाएँ"
                : "Stories, wisdom & books for every home"}
            </h1>
            <p className="text-white/85 text-sm sm:text-lg max-w-2xl leading-relaxed">
              {isHi
                ? "हिंदी, अवधी, हिंग्लिश और अंग्रेज़ी में मुफ्त किताबें पढ़ें और सुनें — सीधे अपने मोबाइल पर।"
                : "Read and listen to free books in Hindi, Awadhi, Hinglish, and English — built for village readers on every phone."}
            </p>
          </div>

          {/* Search Bar with Live Autocomplete */}
          <div className="relative max-w-2xl">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setShowSuggestions(false);
                document
                  .getElementById("catalog-results")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="flex items-center gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-5 h-5 text-[#c2410c] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 160)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setShowSuggestions(false);
                  }}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setShowSuggestions(true);
                  }}
                  placeholder={
                    isHi
                      ? "किताब का नाम, लेखक या भाषा खोजें..."
                      : "Search by title, author, genre or language..."
                  }
                  aria-label={isHi ? "किताब खोजें" : "Search books"}
                  aria-expanded={showSuggestions && searchSuggestions.length > 0}
                  aria-autocomplete="list"
                  className="w-full pl-12 pr-10 py-3.5 rounded-2xl bg-white border-2 border-white/90 focus:outline-none focus:border-[#c2410c] text-sm sm:text-base text-[#1e1b18] placeholder:text-[#7c7265] shadow-md transition"
                />
                {search && (
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setSearch("");
                      setShowSuggestions(false);
                    }}
                    aria-label={isHi ? "खोज साफ करें" : "Clear search"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#5c5346] hover:bg-[#faf6ef] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="min-h-[52px] px-5 sm:px-6 py-3 rounded-2xl bg-[#c2410c] hover:bg-[#9a3412] text-white font-bold text-sm shadow-md transition cursor-pointer shrink-0 flex items-center gap-2"
              >
                <Search className="w-4 h-4" />
                <span className="hidden sm:inline">
                  {isHi ? "खोजें" : "Search"}
                </span>
              </button>
            </form>

            {showSuggestions && search.trim().length > 0 && (
              <div
                role="listbox"
                aria-label={isHi ? "खोज सुझाव" : "Search suggestions"}
                className="absolute left-0 right-0 mt-2 rounded-2xl bg-white text-[#1e1b18] border border-[#e7dfd3] shadow-2xl overflow-hidden z-30 divide-y divide-[#f2ece1]"
              >
                {searchSuggestions.length === 0 ? (
                  <div className="px-4 py-3 text-sm text-[#5c5346]">
                    {isHi
                      ? `"${search.trim()}" के लिए कोई सुझाव नहीं मिला।`
                      : `No quick matches for "${search.trim()}".`}
                  </div>
                ) : (
                  searchSuggestions.map((item) => (
                    <Link
                      key={item.id}
                      href={`/books/${item.id}`}
                      onMouseDown={(e) => e.preventDefault()}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-[#faf6ef] transition"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-[#faf6ef] border border-[#e7dfd3] flex items-center justify-center p-1 shrink-0 overflow-hidden">
                          <img
                            src={getBookCoverImage(item.genre)}
                            alt=""
                            className="h-full w-auto object-contain mix-blend-multiply"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-[#1e1b18] truncate">
                            {item.title}
                          </div>
                          <div className="text-xs text-[#5c5346] truncate">
                            {item.author} •{" "}
                            {isHi
                              ? getLanguageMeta(item.language).nativeLabel
                              : getLanguageMeta(item.language).label}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                          item.isFree
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-200 text-[#1e1b18]"
                        }`}
                      >
                        {item.isFree
                          ? isHi
                            ? "मुफ्त"
                            : "FREE"
                          : `₹${item.borrowPriceInr}`}
                      </span>
                    </Link>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Hero Stats & Quick CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#catalog-results"
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white text-[#1e1b18] hover:bg-[#faf6ef] font-bold text-sm inline-flex items-center gap-2 transition"
            >
              <BookOpen className="w-4 h-4 text-[#c2410c]" />
              <span>{isHi ? "किताबें देखें" : "Browse Books"}</span>
            </a>
            <Link
              href="/blog"
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-sm inline-flex items-center gap-2 transition"
            >
              <BookOpenText className="w-4 h-4" />
              <span>{isHi ? "सरैनी ब्लॉग" : "Read Blog"}</span>
            </Link>
            <div className="flex items-center gap-4 text-xs sm:text-sm text-white/80 ml-auto">
              <span>
                <strong className="text-white">{allBooks.length}</strong>{" "}
                {isHi ? "किताबें" : "Books"}
              </span>
              <span>
                <strong className="text-white">{freeBooksCount}</strong>{" "}
                {isHi ? "मुफ्त" : "Free"}
              </span>
              <span>
                <strong className="text-white">{LANGUAGES.length}</strong>{" "}
                {isHi ? "भाषाएँ" : "Languages"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Top Library Availability & Language Breakdown Bar */}
      <div className="bg-white rounded-2xl border border-[#e7dfd3] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-xs">
        <div className="text-sm font-bold text-[#1e1b18] flex items-center gap-2 shrink-0">
          <BookOpen className="w-4 h-4 text-[#c2410c]" />
          <span>
            {isHi
              ? `भाषा के अनुसार देखें (${allBooks.length})`
              : `Browse by language (${allBooks.length})`}
          </span>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 sm:pb-0">
          <button
            type="button"
            onClick={() => setSelectedLang("all")}
            className={`shrink-0 min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
              selectedLang === "all"
                ? "bg-[#1e1b18] text-white border-[#1e1b18]"
                : "bg-[#faf6ef] text-[#1e1b18] border-[#e7dfd3] hover:border-[#c2410c]"
            }`}
          >
            {isHi ? "सभी" : "All"}: {allBooks.length}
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
              className={`shrink-0 min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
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

      {/* Continue Reading & Personal Bookshelf (localStorage) */}
      <BookshelfStrip />

      {/* Recently Added & Featured Quick Shelves */}
      {allBooks.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="bg-white rounded-3xl border border-[#e7dfd3] p-5 space-y-3 shadow-xs">
            <h2 className="text-base sm:text-lg font-bold text-[#1e1b18] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#c2410c]" />
              <span>{isHi ? "हाल ही में जोड़ी गईं" : "Recently Added"}</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {recentlyAddedBooks.map((b) => (
                <Link
                  key={b.id}
                  href={`/books/${b.id}`}
                  className="p-2.5 rounded-2xl bg-[#faf6ef] border border-[#e7dfd3] hover:border-[#c2410c] flex items-center gap-3 transition"
                >
                  <div className="w-11 h-11 rounded-xl bg-white border border-[#e7dfd3] p-1 flex items-center justify-center shrink-0">
                    <img
                      src={getBookCoverImage(b.genre)}
                      alt=""
                      className="h-full w-auto object-contain mix-blend-multiply"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-xs sm:text-sm text-[#1e1b18] truncate">
                      {b.title}
                    </div>
                    <div className="text-[11px] text-[#5c5346] truncate">
                      {b.author}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          <section className="bg-white rounded-3xl border border-[#e7dfd3] p-5 space-y-3 shadow-xs">
            <h2 className="text-base sm:text-lg font-bold text-[#1e1b18] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-700" />
              <span>{isHi ? "प्रमुख किताबें" : "Featured Books"}</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {featuredBooks.map((b) => (
                <Link
                  key={b.id}
                  href={`/books/${b.id}`}
                  className="p-2.5 rounded-2xl bg-[#faf6ef] border border-[#e7dfd3] hover:border-emerald-700 flex items-center gap-3 transition"
                >
                  <div className="w-11 h-11 rounded-xl bg-white border border-[#e7dfd3] p-1 flex items-center justify-center shrink-0">
                    <img
                      src={getBookCoverImage(b.genre)}
                      alt=""
                      className="h-full w-auto object-contain mix-blend-multiply"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-xs sm:text-sm text-[#1e1b18] truncate">
                      {b.title}
                    </div>
                    <div className="text-[11px] text-[#5c5346] truncate">
                      {b.isFree
                        ? isHi
                          ? "मुफ्त"
                          : "Free"
                        : `₹${b.borrowPriceInr}`}{" "}
                      • {b.author}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Open Library-Inspired White Main Sheet */}
      <div className="bg-white rounded-3xl border border-[#e2dacb] p-5 sm:p-8 space-y-8 shadow-xs">
        {/* 3 Feature Highlight Cards */}
        <section className="space-y-4">

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <button
              type="button"
              onClick={() => setJumpTab("tts")}
              className="p-4 rounded-2xl border border-[#e7dfd3] bg-[#faf6ef] hover:border-[#c2410c] text-left flex items-center gap-4 transition cursor-pointer"
            >
              <span className="w-12 h-12 rounded-xl bg-white border border-[#e7dfd3] flex items-center justify-center text-[#c2410c] shrink-0">
                <Headphones className="w-6 h-6" />
              </span>
              <div>
                <div className="font-bold text-sm text-[#1e1b18]">
                  {isHi
                    ? "मुफ्त पढ़ें और सुनें"
                    : "Read & Listen Online"}
                </div>
                <div className="text-xs text-[#5c5346] mt-0.5">
                  {isHi
                    ? "हिंदी, अवधी, हिंग्लिश व अंग्रेज़ी में ऑडियो सहित"
                    : "Books in Hindi, Awadhi, Hinglish & English"}
                </div>
              </div>
            </button>

            <Link
              href="/blog"
              className="p-4 rounded-2xl border border-[#e7dfd3] bg-[#faf6ef] hover:border-[#c2410c] text-left flex items-center gap-4 transition"
            >
              <span className="w-12 h-12 rounded-xl bg-white border border-[#e7dfd3] flex items-center justify-center text-[#c2410c] shrink-0">
                <BookOpenText className="w-6 h-6" />
              </span>
              <div>
                <div className="font-bold text-sm text-[#1e1b18]">
                  {isHi ? "सरैनी ब्लॉग पढ़ें" : "Read Saraini Blog"}
                </div>
                <div className="text-xs text-[#5c5346] mt-0.5">
                  {isHi
                    ? "पढ़ना क्यों ज़रूरी है — हिंदी व अंग्रेज़ी में"
                    : "Why reading matters in Hindi & English"}
                </div>
              </div>
            </Link>

            <Link
              href="/groups"
              className="p-4 rounded-2xl border border-[#e7dfd3] bg-[#faf6ef] hover:border-[#c2410c] text-left flex items-center gap-4 transition"
            >
              <span className="w-12 h-12 rounded-xl bg-white border border-[#e7dfd3] flex items-center justify-center text-[#c2410c] shrink-0">
                <MessageCircle className="w-6 h-6" />
              </span>
              <div>
                <div className="font-bold text-sm text-[#1e1b18]">
                  {isHi ? "गाँव के पाठक समूह" : "Join Reader Groups"}
                </div>
                <div className="text-xs text-[#5c5346] mt-0.5">
                  {isHi
                    ? "अन्य पाठकों से चर्चा और संदेश साझा करें"
                    : "Discuss books and connect with readers"}
                </div>
              </div>
            </Link>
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

        {/* Browse the Stacks (real hardcover book stack images) */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-[#1e1b18]">
            {isHi ? "श्रेणियाँ देखें" : "Browse the stacks"}
          </h2>
          <div className="flex gap-3 overflow-x-auto py-3 px-1">
            <button
              type="button"
              onClick={() => {
                setSelectedGenre("all");
                setSelectedAudience("all");
              }}
              className={`group shrink-0 w-36 p-2.5 rounded-2xl border text-center transition-all duration-200 cursor-pointer hover:scale-105 hover:-translate-y-1.5 hover:shadow-lg ${
                selectedGenre === "all" && selectedAudience === "all"
                  ? "bg-[#eef5fc] border-[#3b82f6] ring-2 ring-[#3b82f6]/20"
                  : "bg-white border-[#e7dfd3] hover:border-[#c2410c]"
              }`}
            >
              <div className="h-20 flex items-center justify-center mb-1.5 overflow-hidden">
                <img
                  src="/stacks/featured.jpg"
                  alt={isHi ? "प्रमुख किताबें" : "Featured books"}
                  className="h-20 w-auto object-contain mix-blend-multiply transition-transform duration-200 group-hover:scale-105"
                />
              </div>
              <div className="font-bold text-xs text-[#1e1b18]">
                {isHi ? "प्रमुख" : "Featured"}
              </div>
              <div className="text-[11px] text-[#5c5346]">{allBooks.length}</div>
            </button>

            {GENRES.map((g) => (
              <button
                key={g.key}
                type="button"
                onClick={() => {
                  setSelectedGenre(g.key);
                  setSelectedAudience("all");
                }}
                className={`group shrink-0 w-36 p-2.5 rounded-2xl border text-center transition-all duration-200 cursor-pointer hover:scale-105 hover:-translate-y-1.5 hover:shadow-lg ${
                  selectedGenre === g.key
                    ? "bg-[#eef5fc] border-[#3b82f6] ring-2 ring-[#3b82f6]/20"
                    : "bg-white border-[#e7dfd3] hover:border-[#c2410c]"
                }`}
              >
                <div className="h-20 flex items-center justify-center mb-1.5 overflow-hidden">
                  <img
                    src={`/stacks/${g.key}.jpg`}
                    alt={`${g.label} books`}
                    className="h-20 w-auto object-contain mix-blend-multiply transition-transform duration-200 group-hover:scale-105"
                  />
                </div>
                <div className="font-bold text-xs text-[#1e1b18] truncate">
                  {isHi ? g.hindiLabel : g.label}
                </div>
                <div className="text-[11px] text-[#5c5346]">
                  {counts.genreCounts[g.key] || 0}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Most Read Spotlight */}
        {mostReadBooks.length > 0 && (
          <section className="rounded-2xl bg-[#faf6ef] border border-[#e7dfd3] p-4 sm:p-5 space-y-3">
            <h2 className="text-base font-bold text-[#1e1b18] flex items-center gap-2">
              <Flame className="w-5 h-5 text-[#c2410c]" />
              <span>
                {isHi ? "सबसे ज़्यादा पढ़ी गई किताबें" : "Most Read Books"}
              </span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {mostReadBooks.map((book, idx) => (
                <Link
                  key={book.id}
                  href={`/books/${book.id}`}
                  className="p-3 rounded-xl bg-white border border-[#e7dfd3] hover:border-[#c2410c] flex items-center justify-between gap-3 transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-[#c2410c] text-white font-extrabold text-xs flex items-center justify-center shrink-0">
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
                  <span className="px-2 py-0.5 rounded-full bg-[#faf6ef] border border-[#e7dfd3] text-xs font-bold text-[#c2410c] shrink-0">
                    {isHi ? `${book.readCount} बार` : `${book.readCount} reads`}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Featured / Selected Shelf Container (Open Library Style) */}
        <section
          id="catalog-results"
          className="scroll-mt-20 rounded-2xl bg-[#f9f7f2] border border-[#e2dacb] p-5 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-[#1e1b18]">
                {selectedStackTitle} ({visibleBooks.length})
              </h2>
              <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
                <span className="text-[#5c5346] font-semibold">
                  {isHi ? "तुरंत चुनें:" : "Jump to"}
                </span>
                {(
                  [
                    { k: "all", hi: "सभी", en: "All" },
                    { k: "free", hi: "मुफ्त", en: "Free Books" },
                    { k: "tts", hi: "सुनने योग्य", en: "Audio TTS" },
                    { k: "most_read", hi: "सर्वाधिक पढ़ी", en: "Most Read" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.k}
                    type="button"
                    onClick={() => setJumpTab(item.k)}
                    className={`font-semibold cursor-pointer ${
                      jumpTab === item.k
                        ? "text-[#c2410c] underline underline-offset-4 font-bold"
                        : "text-[#1d4ed8] hover:underline"
                    }`}
                  >
                    {isHi ? item.hi : item.en}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedGenre}
                onChange={(e) => setSelectedGenre(e.target.value)}
                aria-label={isHi ? "श्रेणी चुनें" : "Filter by genre"}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-[#e7dfd3] text-xs font-bold text-[#1e1b18] focus:outline-none focus:border-[#c2410c] cursor-pointer"
              >
                <option value="all">
                  {isHi ? "सभी श्रेणियाँ" : "All Genres"}
                </option>
                {GENRES.map((g) => (
                  <option key={g.key} value={g.key}>
                    {isHi ? g.hindiLabel : g.label} (
                    {counts.genreCounts[g.key] || 0})
                  </option>
                ))}
              </select>

              <select
                value={selectedAudience}
                onChange={(e) => setSelectedAudience(e.target.value)}
                aria-label={isHi ? "पाठक वर्ग चुनें" : "Filter by audience"}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-[#e7dfd3] text-xs font-bold text-[#1e1b18] focus:outline-none focus:border-[#c2410c] cursor-pointer"
              >
                <option value="all">
                  {isHi ? "सभी पाठक" : "All Audiences"}
                </option>
                {AUDIENCES.map((a) => (
                  <option key={a.key} value={a.key}>
                    {isHi ? a.hindiLabel : a.label} (
                    {counts.audCounts[a.key] || 0})
                  </option>
                ))}
              </select>

              {loading && (
                <span className="text-xs text-[#5c5346]">
                  {isHi ? "लोड हो रहा है..." : "Updating..."}
                </span>
              )}
              <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-[#e7dfd3]">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-label="Grid view"
                  className={`p-2 rounded-lg cursor-pointer ${
                    viewMode === "grid"
                      ? "bg-[#faf6ef] text-[#c2410c]"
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
                      ? "bg-[#faf6ef] text-[#c2410c]"
                      : "text-[#5c5346]"
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {(selectedLang !== "all" ||
            selectedGenre !== "all" ||
            selectedAudience !== "all" ||
            jumpTab !== "all" ||
            search.trim()) && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-semibold text-[#5c5346]">
                {isHi ? "सक्रिय फ़िल्टर:" : "Active filters:"}
              </span>
              {search.trim() && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#e7dfd3] text-xs font-semibold text-[#1e1b18] hover:border-[#c2410c] cursor-pointer"
                >
                  <span>&ldquo;{search.trim()}&rdquo;</span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {selectedLang !== "all" && (
                <button
                  type="button"
                  onClick={() => setSelectedLang("all")}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#e7dfd3] text-xs font-semibold text-[#1e1b18] hover:border-[#c2410c] cursor-pointer"
                >
                  <span>
                    {isHi
                      ? getLanguageMeta(selectedLang).nativeLabel
                      : getLanguageMeta(selectedLang).label}
                  </span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {selectedGenre !== "all" && selectedGenreMeta && (
                <button
                  type="button"
                  onClick={() => setSelectedGenre("all")}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#e7dfd3] text-xs font-semibold text-[#1e1b18] hover:border-[#c2410c] cursor-pointer"
                >
                  <span>
                    {isHi
                      ? selectedGenreMeta.hindiLabel
                      : selectedGenreMeta.label}
                  </span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {selectedAudience !== "all" && (
                <button
                  type="button"
                  onClick={() => setSelectedAudience("all")}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#e7dfd3] text-xs font-semibold text-[#1e1b18] hover:border-[#c2410c] cursor-pointer"
                >
                  <span>
                    {isHi
                      ? getAudienceMeta(selectedAudience).hindiLabel
                      : getAudienceMeta(selectedAudience).label}
                  </span>
                  <X className="w-3 h-3" />
                </button>
              )}
              {jumpTab !== "all" && (
                <button
                  type="button"
                  onClick={() => setJumpTab("all")}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#e7dfd3] text-xs font-semibold text-[#1e1b18] hover:border-[#c2410c] cursor-pointer"
                >
                  <span>
                    {jumpTab === "free"
                      ? isHi
                        ? "मुफ्त"
                        : "Free"
                      : jumpTab === "tts"
                      ? isHi
                        ? "ऑडियो"
                        : "Audio TTS"
                      : isHi
                      ? "सर्वाधिक पढ़ी"
                      : "Most Read"}
                  </span>
                  <X className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-bold text-[#c2410c] hover:underline cursor-pointer ml-1"
              >
                {isHi ? "सभी हटाएँ" : "Clear all"}
              </button>
            </div>
          )}

          {visibleBooks.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#e7dfd3] p-8 sm:p-12 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#faf6ef] border border-[#e7dfd3] flex items-center justify-center mx-auto text-[#c2410c]">
                <BookOpen className="w-7 h-7" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <p className="font-bold text-lg text-[#1e1b18]">
                  {isHi
                    ? "इस खोज या फ़िल्टर में कोई किताब नहीं मिली"
                    : "No matching books found"}
                </p>
                <p className="text-sm text-[#5c5346]">
                  {search.trim()
                    ? isHi
                      ? `"${search.trim()}" के लिए कोई परिणाम नहीं। दूसरा शब्द आज़माएँ या फ़िल्टर हटाएँ।`
                      : `No results for "${search.trim()}". Try another keyword or reset filters.`
                    : isHi
                    ? "दूसरी भाषा या श्रेणी चुनें, या सभी किताबें देखें।"
                    : "Try switching language or genre, or view the full catalog."}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#c2410c] hover:bg-[#9a3412] text-white text-sm font-bold cursor-pointer"
                >
                  {isHi ? "सभी फ़िल्टर हटाएँ" : "Reset Filters"}
                </button>
                <Link
                  href="/groups"
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#faf6ef] border border-[#e7dfd3] hover:border-[#c2410c] text-[#1e1b18] text-sm font-bold inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4 text-[#c2410c]" />
                  <span>{isHi ? "पाठक समूह देखें" : "Explore Groups"}</span>
                </Link>
              </div>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleBooks.map((book) => {
                const langMeta = getLanguageMeta(book.language);
                const genreMeta = getGenreMeta(book.genre);
                const isBorrowed = activeBorrows.some(
                  (b) => b.bookId === book.id
                );
                const canOpen = book.isFree || isBorrowed;
                const coverImg = getBookCoverImage(book.genre);

                return (
                  <article
                    key={book.id}
                    className="group bg-white rounded-2xl border border-[#e2dacb] hover:border-[#c2410c] overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md transition"
                  >
                    <div>
                      <Link
                        href={canOpen ? `/books/${book.id}` : "#catalog-results"}
                        className="relative block h-40 bg-[#faf6ef] border-b border-[#f2ece1] p-3 flex items-center justify-center overflow-hidden"
                      >
                        <img
                          src={coverImg}
                          alt={book.title}
                          className="h-full w-auto max-w-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute top-2.5 right-2.5">
                          {book.isFree ? (
                            <span className="px-2.5 py-1 rounded-full bg-emerald-700 text-white text-[11px] font-extrabold shadow-xs">
                              {isHi ? "मुफ्त" : "FREE"}
                            </span>
                          ) : isBorrowed ? (
                            <span className="px-2.5 py-1 rounded-full bg-blue-700 text-white text-[11px] font-extrabold shadow-xs">
                              {isHi ? "सक्रिय" : "ACTIVE"}
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full bg-amber-300 text-[#1e1b18] text-[11px] font-extrabold shadow-xs">
                              ₹{book.borrowPriceInr}
                            </span>
                          )}
                        </div>
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-white/95 border border-[#e7dfd3] text-[11px] font-bold text-[#1e1b18]">
                          {isHi ? langMeta.nativeLabel : langMeta.label}
                        </span>
                      </Link>

                      <div className="p-4 pb-2 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-[#c2410c]">
                          <span className="truncate">
                            {genreMeta
                              ? isHi
                                ? genreMeta.hindiLabel
                                : genreMeta.label
                              : isHi
                              ? "पुस्तक"
                              : "Book"}
                          </span>
                          {book.readCount > 0 && (
                            <span className="shrink-0 text-[#5c5346]">
                              {isHi
                                ? `${book.readCount} बार पढ़ी`
                                : `${book.readCount} reads`}
                            </span>
                          )}
                        </div>

                        <h3 className="font-bold text-base text-[#1e1b18] leading-snug line-clamp-2">
                          {book.title}
                        </h3>

                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5c5346]">
                          <User className="w-3.5 h-3.5 text-[#c2410c] shrink-0" />
                          <span className="truncate">{book.author}</span>
                        </div>

                        {book.description && (
                          <p className="text-xs sm:text-sm text-[#5c5346] line-clamp-2 leading-relaxed">
                            {book.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-3 flex items-center gap-2">
                      {canOpen ? (
                        <>
                          <Link
                            href={`/books/${book.id}`}
                            className="flex-1 min-h-[46px] px-3 py-2 rounded-xl bg-[#1e1b18] text-white text-sm font-bold flex items-center justify-center gap-1.5 hover:bg-black transition"
                          >
                            <BookOpen className="w-4 h-4" />
                            <span>{isHi ? "पढ़ें" : "Read"}</span>
                          </Link>
                          {book.hasText && (
                            <Link
                              href={`/books/${book.id}?listen=1`}
                              className="flex-1 min-h-[46px] px-3 py-2 rounded-xl bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-800 transition"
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
                          className="w-full min-h-[46px] px-4 py-2 rounded-xl bg-[#c2410c] text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#9a3412] disabled:opacity-60 cursor-pointer transition"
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
            <div className="space-y-3">
              {visibleBooks.map((book) => {
                const langMeta = getLanguageMeta(book.language);
                const genreMeta = getGenreMeta(book.genre);
                const isBorrowed = activeBorrows.some(
                  (b) => b.bookId === book.id
                );
                const canOpen = book.isFree || isBorrowed;
                const coverImg = getBookCoverImage(book.genre);

                return (
                  <article
                    key={book.id}
                    className="bg-white rounded-2xl border border-[#e7dfd3] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs hover:border-[#c2410c] transition"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-16 h-16 rounded-xl bg-[#faf6ef] border border-[#e7dfd3] flex items-center justify-center p-1.5 shrink-0 overflow-hidden">
                        <img
                          src={coverImg}
                          alt={book.title}
                          className="h-full w-auto object-contain mix-blend-multiply"
                        />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-base text-[#1e1b18]">
                            {book.title}
                          </h3>
                          <span className="px-2 py-0.5 rounded-full bg-[#faf6ef] border border-[#e7dfd3] text-[11px] font-bold">
                            {isHi ? langMeta.nativeLabel : langMeta.label}
                            {genreMeta
                              ? ` • ${
                                  isHi
                                    ? genreMeta.hindiLabel
                                    : genreMeta.label
                                }`
                              : ""}
                          </span>
                        </div>
                        <p className="text-xs text-[#5c5346] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="inline-flex items-center gap-1 font-semibold">
                            <User className="w-3 h-3 text-[#c2410c]" />
                            {book.author}
                          </span>
                          {book.readCount > 0 && (
                            <span>
                              •{" "}
                              {isHi
                                ? `${book.readCount} बार पढ़ी`
                                : `${book.readCount} reads`}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                      {canOpen ? (
                        <>
                          <Link
                            href={`/books/${book.id}`}
                            className="flex-1 sm:flex-initial min-h-[46px] px-4 py-2 rounded-xl bg-[#1e1b18] text-white text-sm font-bold flex items-center justify-center gap-1.5"
                          >
                            <BookOpen className="w-4 h-4" />
                            <span>{isHi ? "पढ़ें" : "Read"}</span>
                          </Link>
                          {book.hasText && (
                            <Link
                              href={`/books/${book.id}?listen=1`}
                              className="flex-1 sm:flex-initial min-h-[46px] px-4 py-2 rounded-xl bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-1.5"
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
                          className="w-full sm:w-auto min-h-[46px] px-4 py-2 rounded-xl bg-[#c2410c] text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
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
