"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, Square, Volume2 } from "lucide-react";

interface BlogAudioPlayerProps {
  titleHi: string;
  titleEn: string;
  bodyHi: string[];
  bodyEn: string[];
  defaultLang: "hi" | "en";
}

const SPEEDS = [0.75, 1, 1.25, 1.5] as const;

export function BlogAudioPlayer({
  titleHi,
  titleEn,
  bodyHi,
  bodyEn,
  defaultLang,
}: BlogAudioPlayerProps) {
  const [audioLang, setAudioLang] = useState<"hi" | "en">(defaultLang);
  const [rate, setRate] = useState<number>(1);
  const [status, setStatus] = useState<"idle" | "playing" | "paused">("idle");
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const stop = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    utteranceRef.current = null;
    setStatus("idle");
  }, []);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const startSpeaking = useCallback(
    (lang: "hi" | "en", speed: number) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }
      window.speechSynthesis.cancel();

      const text =
        lang === "hi"
          ? `${titleHi}. ${bodyHi.join(" ")}`
          : `${titleEn}. ${bodyEn.join(" ")}`;

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang === "hi" ? "hi-IN" : "en-IN";
      utterance.rate = speed;
      utterance.onend = () => setStatus("idle");
      utterance.onerror = () => setStatus("idle");

      utteranceRef.current = utterance;
      setStatus("playing");
      window.speechSynthesis.speak(utterance);
    },
    [titleHi, titleEn, bodyHi, bodyEn]
  );

  const handlePlayPause = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    if (status === "playing") {
      window.speechSynthesis.pause();
      setStatus("paused");
      return;
    }

    if (status === "paused") {
      window.speechSynthesis.resume();
      setStatus("playing");
      return;
    }

    startSpeaking(audioLang, rate);
  };

  const handleSpeedChange = (nextRate: number) => {
    setRate(nextRate);
    if (status === "playing" || status === "paused") {
      startSpeaking(audioLang, nextRate);
    }
  };

  const handleLangChange = (nextLang: "hi" | "en") => {
    setAudioLang(nextLang);
    if (status === "playing" || status === "paused") {
      startSpeaking(nextLang, rate);
    }
  };

  const isHi = audioLang === "hi";

  return (
    <div
      role="region"
      aria-label={isHi ? "ऑडियो प्लेयर" : "Audio article player"}
      className="rounded-2xl bg-[#1e1b18] text-white p-4 sm:p-5 space-y-4 shadow-md"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              status === "playing"
                ? "bg-[#c2410c] animate-pulse"
                : "bg-[#3a332c]"
            }`}
          >
            <Volume2 className="w-5 h-5 text-white" />
          </span>
          <div className="min-w-0">
            <div className="text-sm font-bold text-white">
              {isHi ? "यह लेख सुनें" : "Listen to this article"}
            </div>
            <div className="text-xs text-white/70">
              {status === "playing"
                ? isHi
                  ? `चल रहा है • ${rate}× गति`
                  : `Playing • ${rate}× speed`
                : status === "paused"
                ? isHi
                  ? "रोका गया — जारी रखने के लिए दबाएँ"
                  : "Paused — tap Resume to continue"
                : isHi
                ? "शुरू करने के लिए Play दबाएँ"
                : "Tap Play to start reading aloud"}
            </div>
          </div>
        </div>

        {/* Audio Language Toggle */}
        <div className="inline-flex rounded-xl bg-[#2f2923] p-1 border border-white/10">
          <button
            type="button"
            onClick={() => handleLangChange("hi")}
            className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
              audioLang === "hi"
                ? "bg-[#c2410c] text-white"
                : "text-white/75 hover:text-white"
            }`}
          >
            हिंदी
          </button>
          <button
            type="button"
            onClick={() => handleLangChange("en")}
            className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
              audioLang === "en"
                ? "bg-[#c2410c] text-white"
                : "text-white/75 hover:text-white"
            }`}
          >
            EN
          </button>
        </div>
      </div>

      {/* Prominent Play / Pause / Resume / Stop & Playback Speed Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePlayPause}
            className={`min-h-[46px] px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 cursor-pointer transition shadow-sm ${
              status === "playing"
                ? "bg-amber-500 hover:bg-amber-600 text-[#1e1b18]"
                : "bg-emerald-600 hover:bg-emerald-700 text-white"
            }`}
          >
            {status === "playing" ? (
              <>
                <Pause className="w-4 h-4 fill-current" />
                <span>{isHi ? "रोकें" : "Pause"}</span>
              </>
            ) : status === "paused" ? (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>{isHi ? "जारी रखें" : "Resume"}</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>{isHi ? "सुनो (Play)" : "Play Audio"}</span>
              </>
            )}
          </button>

          {status !== "idle" && (
            <button
              type="button"
              onClick={stop}
              aria-label={isHi ? "बंद करें" : "Stop audio"}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm flex items-center gap-1.5 cursor-pointer transition"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>{isHi ? "बंद करें" : "Stop"}</span>
            </button>
          )}
        </div>

        {/* Playback Speed Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <span className="text-xs font-semibold text-white/70 mr-1 shrink-0">
            {isHi ? "गति:" : "Speed:"}
          </span>
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => handleSpeedChange(s)}
              className={`shrink-0 min-h-[38px] min-w-[44px] px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition ${
                rate === s
                  ? "bg-white text-[#1e1b18] border-white"
                  : "bg-transparent text-white/80 border-white/20 hover:border-white/50"
              }`}
            >
              {s}×
            </button>
          ))}
        </div>
      </div>

      {/* Subtle Active Indicator Bar */}
      <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            status === "playing"
              ? "w-full bg-[#c2410c] animate-pulse"
              : status === "paused"
              ? "w-1/2 bg-amber-500"
              : "w-0 bg-transparent"
          }`}
        />
      </div>
    </div>
  );
}
