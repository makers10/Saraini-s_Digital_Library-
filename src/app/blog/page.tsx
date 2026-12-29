"use client";

import { useEffect, useState } from "react";
import { BookOpenText, Pause, Volume2 } from "lucide-react";
import { BLOG_POSTS, type BlogPost } from "@/data/blogPosts";
import { useUiLang } from "@/components/LanguageContext";

export default function BlogPage() {
  const { uiLang } = useUiLang();
  const isHi = uiLang === "hi";
  const [viewMode, setViewMode] = useState<"auto" | "both">("auto");
  const [speakingSlug, setSpeakingSlug] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const toggleSpeak = (post: BlogPost) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    if (speakingSlug === post.slug) {
      window.speechSynthesis.cancel();
      setSpeakingSlug(null);
      return;
    }

    window.speechSynthesis.cancel();
    const text = isHi
      ? `${post.titleHi}. ${post.bodyHi.join(" ")}`
      : `${post.titleEn}. ${post.bodyEn.join(" ")}`;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = isHi ? "hi-IN" : "en-IN";
    utterance.rate = 0.95;
    utterance.onend = () => setSpeakingSlug(null);
    utterance.onerror = () => setSpeakingSlug(null);

    setSpeakingSlug(post.slug);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <section className="bg-[#c2410c] text-white rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
            <BookOpenText className="w-3.5 h-3.5" />
            <span>{isHi ? "सरैनी ब्लॉग" : "Saraini Blog"}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold">
            {isHi
              ? "पढ़ना क्यों ज़रूरी है?"
              : "Why Reading Is Important"}
          </h1>
          <p className="text-white/90 text-sm sm:text-base">
            {isHi
              ? "हिंदी और अंग्रेज़ी दोनों भाषाओं में पठन, सीखने और गाँव के विकास पर लेख।"
              : "Articles in both Hindi and English on reading habits, learning, and community growth."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setViewMode((m) => (m === "auto" ? "both" : "auto"))}
          className="shrink-0 min-h-[44px] px-4 py-2.5 rounded-2xl bg-white text-[#c2410c] text-xs sm:text-sm font-bold cursor-pointer hover:bg-[#faf6ef]"
        >
          {viewMode === "both"
            ? isHi
              ? "केवल चुनी भाषा दिखाएँ"
              : "Show Selected Language"
            : isHi
            ? "हिंदी + English दोनों पढ़ें"
            : "Read Hindi + English Together"}
        </button>
      </section>

      {/* Articles */}
      <div className="space-y-5">
        {BLOG_POSTS.map((post) => {
          const isSpeaking = speakingSlug === post.slug;
          const showHi = viewMode === "both" || isHi;
          const showEn = viewMode === "both" || !isHi;

          return (
            <article
              key={post.slug}
              className="bg-white rounded-3xl border border-[#e7dfd3] p-6 sm:p-8 space-y-4 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="w-12 h-12 rounded-2xl bg-[#faf6ef] border border-[#e7dfd3] flex items-center justify-center text-2xl shrink-0">
                    {post.emoji}
                  </span>
                  <div>
                    {showHi && (
                      <h2 className="text-lg sm:text-xl font-bold text-[#1e1b18]">
                        {post.titleHi}
                      </h2>
                    )}
                    {showEn && (
                      <h2
                        className={`font-bold text-[#1e1b18] ${
                          showHi
                            ? "text-base text-[#5c5346] mt-0.5"
                            : "text-lg sm:text-xl"
                        }`}
                      >
                        {post.titleEn}
                      </h2>
                    )}
                    <p className="text-xs font-semibold text-[#c2410c] mt-1">
                      {isHi
                        ? `${post.readMinutes} मिनट पठन`
                        : `${post.readMinutes} min read`}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleSpeak(post)}
                  className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer ${
                    isSpeaking
                      ? "bg-[#c2410c] text-white"
                      : "bg-emerald-700 text-white hover:bg-emerald-800"
                  }`}
                >
                  {isSpeaking ? (
                    <>
                      <Pause className="w-4 h-4" />
                      <span>{isHi ? "रोकें" : "Stop"}</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4" />
                      <span>{isHi ? "सुनो" : "Listen"}</span>
                    </>
                  )}
                </button>
              </div>

              {showHi && (
                <div className="space-y-2.5 text-[#2a2520] text-base leading-relaxed">
                  {post.bodyHi.map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>
              )}

              {showHi && showEn && <hr className="border-[#f2ece1]" />}

              {showEn && (
                <div className="space-y-2.5 text-[#3f3831] text-sm sm:text-base leading-relaxed">
                  {post.bodyEn.map((para, i) => (
                    <p key={i}>{para}</p>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
