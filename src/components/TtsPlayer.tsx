"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { getLanguageMeta } from "@/lib/constants";

interface TtsPlayerProps {
  bookId: number;
  language: string;
  contentText: string;
  autoStart?: boolean;
}

export function TtsPlayer({
  bookId,
  language,
  contentText,
  autoStart = false,
}: TtsPlayerProps) {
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
  const [supported, setSupported] = useState(true);
  const loggedRef = useRef(false);
  const playingRef = useRef(false);

  const langMeta = getLanguageMeta(language);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSupported(false);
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

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(paragraphs[idx]);
    utterance.lang = langMeta.ttsLang;
    utterance.rate = playbackRate;

    const voices = window.speechSynthesis.getVoices();
    const matchingVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith(langMeta.ttsLang.toLowerCase())) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(langMeta.ttsLang.slice(0, 2)));
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }

    utterance.onend = () => {
      if (playingRef.current) {
        const next = idx + 1;
        setActiveIndex(next);
        speakParagraph(next, playbackRate);
      }
    };

    utterance.onerror = () => {
      playingRef.current = false;
      setIsPlaying(false);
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
      startListening(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart]);

  if (!supported) {
    return (
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center gap-3">
        <VolumeX className="w-6 h-6 shrink-0" />
        <p className="text-sm">
          Audio TTS is not supported in this browser. Please open in Chrome on Android or desktop.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Large Elder-Friendly Audio Bar */}
      <div className="sticky top-20 z-30 bg-white border-2 border-[#c2410c]/30 rounded-2xl p-4 shadow-md flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {isPlaying ? (
            <button
              type="button"
              onClick={pauseListening}
              className="min-h-[48px] px-5 py-3 rounded-xl bg-[#c2410c] text-white font-bold flex items-center gap-2 shadow hover:bg-[#9a3412] cursor-pointer"
            >
              <Pause className="w-5 h-5" />
              <span>Pause / रोकें</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => startListening(activeIndex)}
              className="min-h-[48px] px-5 py-3 rounded-xl bg-emerald-700 text-white font-bold flex items-center gap-2 shadow hover:bg-emerald-800 cursor-pointer"
            >
              <Play className="w-5 h-5" />
              <span>Listen / सुनो</span>
            </button>
          )}

          <button
            type="button"
            onClick={restartListening}
            title="Start from beginning"
            className="min-h-[48px] px-3.5 py-3 rounded-xl bg-[#faf6ef] border border-[#e7dfd3] text-[#1e1b18] font-semibold flex items-center gap-1.5 hover:bg-[#efe7da] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden sm:inline">Restart</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-[#5c5346]" />
          <span className="text-xs font-semibold text-[#5c5346]">Speed:</span>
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
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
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

      {/* Book Paragraphs with Tap-to-Listen */}
      <div className="bg-white rounded-2xl border border-[#e7dfd3] p-6 sm:p-8 space-y-5 shadow-xs">
        {paragraphs.map((para, idx) => {
          const isCurrent = isPlaying && idx === activeIndex;
          return (
            <p
              key={idx}
              onClick={() => {
                setActiveIndex(idx);
                startListening(idx);
              }}
              className={`text-lg sm:text-xl leading-relaxed rounded-xl p-3 transition cursor-pointer ${
                isCurrent
                  ? "bg-amber-50 border-l-4 border-[#c2410c] text-[#1e1b18] font-medium"
                  : "hover:bg-[#faf6ef] text-[#2a2520]"
              }`}
            >
              {para}
            </p>
          );
        })}
      </div>
    </div>
  );
}
