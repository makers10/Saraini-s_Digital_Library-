"use client";

import { useEffect, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { QUOTES_366, getDayOfYearIndex } from "@/data/quotes366";
import { useUiLang } from "@/components/LanguageContext";

export function QuoteBanner() {
  const { uiLang } = useUiLang();
  const [todayIndex, setTodayIndex] = useState(0);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const idx = getDayOfYearIndex(new Date());
    setTodayIndex(idx);
    setIndex(idx);
  }, []);

  const current = QUOTES_366[index] ?? QUOTES_366[0];
  const isHi = uiLang === "hi";

  const prev = () =>
    setIndex((i) => (i - 1 + QUOTES_366.length) % QUOTES_366.length);
  const next = () => setIndex((i) => (i + 1) % QUOTES_366.length);

  return (
    <section
      aria-label="Daily Reading Quote"
      className="relative overflow-hidden rounded-3xl border border-[#e7dfd3] bg-[#2a1f18] text-white shadow-md"
    >
      <img
        src={current.image}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-20 blur-[1px] scale-105 transition-all duration-500"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#1e1510]/95 via-[#2a1f18]/85 to-[#1e1510]/90" />

      <div className="relative z-10 p-5 sm:p-7 flex flex-col sm:flex-row items-center gap-5 sm:gap-7">
        <div className="shrink-0 flex flex-col items-center gap-1.5">
          <img
            src={current.image}
            alt={isHi ? current.speakerHi : current.speaker}
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border-2 border-amber-300/80 shadow-lg"
          />
          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
            <Calendar className="w-3 h-3" />
            {isHi ? `दिन ${current.day} / 366` : `Day ${current.day} / 366`}
          </span>
        </div>

        <div className="flex-1 space-y-2 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-amber-300">
            <Quote className="w-4 h-4 shrink-0" />
            <span className="text-xs font-bold uppercase tracking-wider">
              {isHi ? current.speakerHi : current.speaker}
            </span>
          </div>

          <p className="text-base sm:text-xl font-semibold leading-relaxed text-white">
            &ldquo;{isHi ? current.quoteHi : current.quoteEn}&rdquo;
          </p>

          <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-between gap-3">
            <span className="text-xs text-amber-200/80 hidden sm:inline">
              {isHi ? "— आज का पठन विचार" : `— ${current.role}`}
            </span>

            <div className="flex items-center gap-2">
              {index !== todayIndex && (
                <button
                  type="button"
                  onClick={() => setIndex(todayIndex)}
                  className="px-3 py-1.5 rounded-xl bg-amber-300/20 hover:bg-amber-300/30 text-amber-200 text-xs font-bold cursor-pointer"
                >
                  {isHi ? "आज" : "Today"}
                </button>
              )}
              <button
                type="button"
                onClick={prev}
                aria-label="Previous day quote"
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next day quote"
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
