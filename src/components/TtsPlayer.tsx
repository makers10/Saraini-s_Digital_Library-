"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  ListOrdered,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from "lucide-react";
import { getLanguageMeta } from "@/lib/constants";
import { useUiLang } from "@/components/LanguageContext";

interface TtsPlayerProps {
  bookId: number;
  language: string;
  contentText: string;
  autoStart?: boolean;
}

type ReaderTheme = "paper" | "light" | "sepia" | "dark";

const THEME_STYLES: Record<
  ReaderTheme,
  { bg: string; border: string; text: string; activeBg: string; labelHi: string; labelEn: string }
> = {
  paper: {
    bg: "bg-[#faf6ef]",
    border: "border-[#e7dfd3]",
    text: "text-[#1e1b18]",
    activeBg: "bg-amber-100/80 border-l-4 border-[#c2410c]",
    labelHi: "कागज़",
    labelEn: "Paper",
  },
  light: {
    bg: "bg-white",
    border: "border-[#e7dfd3]",
    text: "text-[#1e1b18]",
    activeBg: "bg-amber-50 border-l-4 border-[#c2410c]",
    labelHi: "उजला",
    labelEn: "Light",
  },
  sepia: {
    bg: "bg-[#f4ecd8]",
    border: "border-[#dfd3b8]",
    text: "text-[#3b2f22]",
    activeBg: "bg-[#e9dcc0] border-l-4 border-[#b45309]",
    labelHi: "सेपिया",
    labelEn: "Sepia",
  },
  dark: {
    bg: "bg-[#181614]",
    border: "border-[#322c26]",
    text: "text-[#ede5da]",
    activeBg: "bg-amber-900/40 border-l-4 border-amber-400",
    labelHi: "रात्रि",
    labelEn: "Dark",
  },
};

export function TtsPlayer({
  bookId,
  language,
  contentText,
  autoStart = false,
}: TtsPlayerProps) {
  const { uiLang } = useUiLang();
  const isHi = uiLang === "hi";
  const paragraphs = useMemo(
    () =>
      contentText
        .split(/\n+/)
        .map((p) => p.trim())
        .filter(Boolean),
    [contentText]
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [rate, setRate] = useState<number>(0.95);
  const [fontSize, setFontSize] = useState<"md" | "lg" | "xl">("lg");
  const [theme, setTheme] = useState<ReaderTheme>("light");
  const [showSettings, setShowSettings] = useState(false);
  const [showToc, setShowToc] = useState(false);
  const [supported, setSupported] = useState(true);
  const [audioError, setAudioError] = useState<string | null>(null);
  const loggedRef = useRef(false);
  const playingRef = useRef(false);
  const utteranceSeqRef = useRef(0);

  const langMeta = getLanguageMeta(language);
  const themeStyle = THEME_STYLES[theme];

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      Promise.resolve().then(() => setSupported(false));
      return;
    }
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const speakParagraph = (idx: number, playbackRate: number) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (idx >= paragraphs.length) {
      playingRef.current = false;
      setIsPlaying(false);
      setActiveIndex(0);
      return;
    }

    const seq = ++utteranceSeqRef.current;
    window.speechSynthesis.cancel();
    setAudioError(null);
    const utterance = new SpeechSynthesisUtterance(paragraphs[idx]);
    utterance.lang = langMeta.ttsLang;
    utterance.rate = playbackRate;

    const voices = window.speechSynthesis.getVoices();
    const matchingVoice =
      voices.find((v) =>
        v.lang.toLowerCase().startsWith(langMeta.ttsLang.toLowerCase())
      ) ||
      voices.find((v) =>
        v.lang.toLowerCase().startsWith(langMeta.ttsLang.slice(0, 2))
      );
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }

    utterance.onend = () => {
      if (seq !== utteranceSeqRef.current) return;
      if (playingRef.current) {
        const next = idx + 1;
        setActiveIndex(next);
        speakParagraph(next, playbackRate);
      }
    };

    utterance.onerror = (event) => {
      if (seq !== utteranceSeqRef.current) return;
      if (event.error === "canceled" || event.error === "interrupted") return;
      playingRef.current = false;
      setIsPlaying(false);
      setAudioError(
        isHi
          ? "ऑडियो नहीं चल सका। कृपया दोबारा 'सुनो' दबाएँ।"
          : "Audio playback failed. Please tap Listen again."
      );
    };

    window.speechSynthesis.speak(utterance);
  };

  const startListening = (fromIndex = activeIndex) => {
    if (!supported || paragraphs.length === 0) return;

    if (!loggedRef.current) {
      loggedRef.current = true;
      fetch(`/api/books/${bookId}/log`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "listen_tts" }),
      }).catch(() => {});
    }

    playingRef.current = true;
    setIsPlaying(true);
    speakParagraph(fromIndex, rate);
  };

  const pauseListening = () => {
    utteranceSeqRef.current += 1;
    playingRef.current = false;
    setIsPlaying(false);
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  const restartListening = () => {
    setActiveIndex(0);
    startListening(0);
  };

  useEffect(() => {
    if (autoStart && supported && paragraphs.length > 0) {
      Promise.resolve().then(() => startListening(0));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart]);

  const progressPct =
    paragraphs.length > 0
      ? Math.round(((activeIndex + 1) / paragraphs.length) * 100)
      : 100;

  if (!supported) {
    return (
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center gap-3">
        <VolumeX className="w-6 h-6 shrink-0" />
        <p className="text-sm">
          Audio TTS is not supported in this browser. Please open in Chrome on
          Android or desktop.
        </p>
      </div>
    );
  }

  if (paragraphs.length === 0) {
    return (
      <div className="p-6 rounded-2xl bg-[#faf6ef] border border-[#e7dfd3] text-[#5c5346] text-center text-sm">
        {isHi ? "इस किताब में कोई पाठ उपलब्ध नहीं है।" : "No readable text found in this book."}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {audioError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm font-medium">
          {audioError}
        </div>
      )}
      {/* Sticky Editorial Reader Toolbar */}
      <div className="sticky top-20 z-30 bg-white/95 backdrop-blur border border-[#e7dfd3] rounded-2xl p-3.5 shadow-md space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            {isPlaying ? (
              <button
                type="button"
                onClick={pauseListening}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#c2410c] text-white font-bold text-sm flex items-center gap-2 shadow hover:bg-[#9a3412] cursor-pointer"
              >
                <Pause className="w-4 h-4" />
                <span>{isHi ? "रोकें" : "Pause"}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => startListening(activeIndex)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-700 text-white font-bold text-sm flex items-center gap-2 shadow hover:bg-emerald-800 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>{isHi ? "सुनो" : "Listen"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={restartListening}
              title={isHi ? "शुरू से" : "Restart"}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-[#faf6ef] border border-[#e7dfd3] text-[#1e1b18] text-xs font-bold flex items-center gap-1.5 hover:bg-[#efe7da] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span className="hidden sm:inline">
                {isHi ? "शुरू से" : "Restart"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowToc((v) => !v)}
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                showToc
                  ? "bg-[#1e1b18] text-white border-[#1e1b18]"
                  : "bg-[#faf6ef] text-[#1e1b18] border-[#e7dfd3]"
              }`}
            >
              <ListOrdered className="w-4 h-4" />
              <span>{isHi ? "अनुभाग" : "Sections"}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-[#faf6ef] border border-[#e7dfd3] text-xs font-bold text-[#c2410c]">
              {activeIndex + 1} / {paragraphs.length} ({progressPct}%)
            </span>

            <button
              type="button"
              onClick={() => setShowSettings((s) => !s)}
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                showSettings
                  ? "bg-[#1e1b18] text-white border-[#1e1b18]"
                  : "bg-[#faf6ef] text-[#1e1b18] border-[#e7dfd3]"
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Aa</span>
            </button>
          </div>
        </div>

        {/* Display & Speed Settings Drawer (inspired by Thorium / MarginReader) */}
        {showSettings && (
          <div className="pt-3 border-t border-[#f2ece1] flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-[#5c5346] mr-1">
                {isHi ? "अक्षर:" : "Size:"}
              </span>
              {(["md", "lg", "xl"] as const).map((sz, idx) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setFontSize(sz)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    fontSize === sz
                      ? "bg-[#1e1b18] text-white"
                      : "bg-[#faf6ef] text-[#1e1b18] border border-[#e7dfd3]"
                  }`}
                >
                  {idx === 0 ? "A-" : idx === 1 ? "A" : "A+"}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-[#5c5346] mr-1">
                {isHi ? "थीम:" : "Theme:"}
              </span>
              {(["light", "paper", "sepia", "dark"] as ReaderTheme[]).map(
                (t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTheme(t)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                      theme === t
                        ? "border-[#c2410c] ring-2 ring-[#c2410c]/20"
                        : "border-[#e7dfd3]"
                    } ${THEME_STYLES[t].bg} ${THEME_STYLES[t].text}`}
                  >
                    {isHi ? THEME_STYLES[t].labelHi : THEME_STYLES[t].labelEn}
                  </button>
                )
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-[#5c5346]" />
              <span className="text-xs font-bold text-[#5c5346]">
                {isHi ? "गति:" : "Speed:"}
              </span>
              {[
                { label: "0.8x", val: 0.8 },
                { label: "1x", val: 0.95 },
                { label: "1.2x", val: 1.2 },
              ].map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => {
                    setRate(s.val);
                    if (isPlaying) {
                      speakParagraph(activeIndex, s.val);
                    }
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    rate === s.val
                      ? "bg-[#c2410c] text-white"
                      : "bg-[#faf6ef] text-[#1e1b18] border border-[#e7dfd3]"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Main Reader Grid with Optional Contents Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {showToc && (
          <aside className="lg:col-span-4 bg-[#1e1b18] text-white rounded-3xl p-5 space-y-3 shadow-md max-h-[65vh] overflow-y-auto">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              <span>{isHi ? "विषय-सूची / भाग" : "Contents"}</span>
            </div>
            <div className="space-y-1.5">
              {paragraphs.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setActiveIndex(idx);
                    startListening(idx);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs transition cursor-pointer flex items-center justify-between gap-2 ${
                    idx === activeIndex
                      ? "bg-[#c2410c] text-white font-bold"
                      : "text-white/80 hover:bg-white/10"
                  }`}
                >
                  <span className="truncate">
                    {idx + 1}. {p.slice(0, 42)}...
                  </span>
                  <span className="opacity-70 shrink-0">{idx + 1}</span>
                </button>
              ))}
            </div>
          </aside>
        )}

        <div
          className={`${
            showToc ? "lg:col-span-8" : "lg:col-span-12"
          } rounded-3xl border p-6 sm:p-10 space-y-5 shadow-xs transition ${
            themeStyle.bg
          } ${themeStyle.border} ${themeStyle.text}`}
        >
          {paragraphs.map((para, idx) => {
            const isCurrent = isPlaying && idx === activeIndex;
            const sizeClass =
              fontSize === "md"
                ? "text-base sm:text-lg"
                : fontSize === "xl"
                ? "text-xl sm:text-2xl"
                : "text-lg sm:text-xl";
            return (
              <p
                key={idx}
                onClick={() => {
                  setActiveIndex(idx);
                  startListening(idx);
                }}
                className={`${sizeClass} leading-relaxed rounded-xl p-3 transition cursor-pointer ${
                  isCurrent
                    ? `${themeStyle.activeBg} font-medium`
                    : "hover:bg-black/5"
                }`}
              >
                {para}
              </p>
            );
          })}
        </div>
      </div>
    </div>
  );
}
