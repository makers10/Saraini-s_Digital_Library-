"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bookmark, BookOpen, Library, X } from "lucide-react";
import { useUiLang } from "@/components/LanguageContext";
import {
  getAllReadingStates,
  toggleBookshelf,
  type SavedBookState,
} from "@/lib/readingState";

export function BookshelfStrip() {
  const { uiLang } = useUiLang();
  const isHi = uiLang === "hi";
  const [items, setItems] = useState<SavedBookState[]>([]);

  useEffect(() => {
    const refresh = () => setItems(getAllReadingStates());
    Promise.resolve().then(refresh);
    window.addEventListener("saraini-reading-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("saraini-reading-updated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const continueReading = items.filter((b) => b.lastPage > 1 && b.numPages > 0);
  const shelfBooks = items.filter((b) => b.inShelf);

  if (continueReading.length === 0 && shelfBooks.length === 0) return null;

  return (
    <section className="bg-white rounded-3xl border border-[#e7dfd3] p-5 sm:p-6 space-y-5 shadow-xs">
      {continueReading.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-[#1e1b18] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#c2410c]" />
            <span>{isHi ? "पढ़ना जारी रखें" : "Continue Reading"}</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {continueReading.slice(0, 3).map((b) => {
              const pct = Math.min(
                100,
                Math.round((b.lastPage / b.numPages) * 100)
              );
              return (
                <Link
                  key={b.key}
                  href={b.href}
                  className="p-4 rounded-2xl bg-[#faf6ef] border border-[#e7dfd3] hover:border-[#c2410c] transition space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-sm text-[#1e1b18] line-clamp-1">
                      {b.title}
                    </h3>
                    <span className="text-[11px] font-bold text-[#c2410c] shrink-0">
                      {pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#e7dfd3] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#c2410c]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#5c5346]">
                    <span>
                      {isHi
                        ? `पृष्ठ ${b.lastPage} / ${b.numPages}`
                        : `Page ${b.lastPage} of ${b.numPages}`}
                    </span>
                    {b.bookmarks.length > 0 && (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                        <Bookmark className="w-3 h-3 fill-current" />
                        {b.bookmarks.length}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {shelfBooks.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-[#1e1b18] flex items-center gap-2">
            <Library className="w-5 h-5 text-emerald-700" />
            <span>
              {isHi
                ? `मेरी बुकशेल्फ़ (${shelfBooks.length})`
                : `My Bookshelf (${shelfBooks.length})`}
            </span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {shelfBooks.map((b) => (
              <div
                key={b.key}
                className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-full bg-[#faf6ef] border border-[#e7dfd3] text-xs font-bold text-[#1e1b18]"
              >
                <Link href={b.href} className="hover:text-[#c2410c] truncate max-w-[180px]">
                  {b.title}
                </Link>
                <button
                  type="button"
                  aria-label="Remove from bookshelf"
                  onClick={() =>
                    toggleBookshelf({
                      key: b.key,
                      title: b.title,
                      href: b.href,
                      numPages: b.numPages,
                    })
                  }
                  className="p-1 rounded-full hover:bg-[#e7dfd3] text-[#5c5346] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
