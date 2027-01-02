"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpenText,
  Calendar,
  Clock,
  Pause,
  Play,
  Quote,
  Square,
  User,
  Volume2,
} from "lucide-react";
import {
  BLOG_POSTS,
  formatBlogDate,
  type BlogPost,
} from "@/data/blogPosts";
import { useUiLang } from "@/components/LanguageContext";

const SPEEDS = [0.75, 1, 1.25, 1.5] as const;

const HINDI_POET_QUOTES = [
  {
    poetHi: "हरिवंश राय बच्चन",
    poetEn: "Harivansh Rai Bachchan",
    quoteHi: "लहरों से डर कर नौका पार नहीं होती, कोशिश करने वालों की हार नहीं होती।",
    quoteEn:
      "A boat does not cross the sea by fearing the waves; those who keep trying never lose.",
  },
  {
    poetHi: "कबीर दास",
    poetEn: "Kabir Das",
    quoteHi: "पोथी पढ़ि पढ़ि जग मुआ, पंडित भया न कोय; ढाई आखर प्रेम का, पढ़े सो पंडित होय।",
    quoteEn:
      "Mere memorising without empathy brings no wisdom; true learning opens the heart.",
  },
  {
    poetHi: "रामधारी सिंह 'दिनकर'",
    poetEn: "Ramdhari Singh Dinkar",
    quoteHi: "सौभाग्य न सब दिन सोता है, देखें, आगे क्या होता है।",
    quoteEn:
      "Fortune does not sleep forever—keep learning and moving forward.",
  },
  {
    poetHi: "मैथिलीशरण गुप्त",
    poetEn: "Maithilisharan Gupt",
    quoteHi: "नर हो, न निराश करो मन को, कुछ काम करो, कुछ काम करो।",
    quoteEn:
      "Never let your spirit despair; keep striving, keep building, and keep learning.",
  },
  {
    poetHi: "महादेवी वर्मा",
    poetEn: "Mahadevi Verma",
    quoteHi: "जो तुम आ जाते एक बार, कितनी करुणा कितने संदेश पथ में बिछ जाते बन पराग।",
    quoteEn:
      "Literature turns ordinary moments into compassion, beauty, and lasting thought.",
  },
  {
    poetHi: "दुष्यंत कुमार",
    poetEn: "Dushyant Kumar",
    quoteHi: "हो गई है पीर पर्वत-सी पिघलनी चाहिए, इस हिमालय से कोई गंगा निकलनी चाहिए।",
    quoteEn:
      "When hardship rises like a mountain, knowledge and courage must flow like a river.",
  },
];

export default function BlogPage() {
  const { uiLang } = useUiLang();
  const isHi = uiLang === "hi";
  const [viewMode, setViewMode] = useState<"auto" | "both">("auto");
  const [speakingSlug, setSpeakingSlug] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [rate, setRate] = useState<number>(1);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const startSpeak = (post: BlogPost, speed: number) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const text = isHi
      ? `${post.titleHi}. ${post.bodyHi.join(" ")}`
      : `${post.titleEn}. ${post.bodyEn.join(" ")}`;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = isHi ? "hi-IN" : "en-IN";
    utterance.rate = speed;
    utterance.onend = () => {
      setSpeakingSlug(null);
      setIsPaused(false);
    };
    utterance.onerror = () => {
      setSpeakingSlug(null);
      setIsPaused(false);
    };

    setSpeakingSlug(post.slug);
    setIsPaused(false);
    window.speechSynthesis.speak(utterance);
  };

  const toggleSpeak = (post: BlogPost) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    if (speakingSlug === post.slug) {
      if (isPaused) {
        window.speechSynthesis.resume();
        setIsPaused(false);
      } else {
        window.speechSynthesis.pause();
        setIsPaused(true);
      }
      return;
    }

    startSpeak(post, rate);
  };

  const stopSpeak = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingSlug(null);
    setIsPaused(false);
  };

  const activePost = BLOG_POSTS.find((p) => p.slug === speakingSlug) ?? null;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Editorial Blog Hero */}
      <section className="bg-white rounded-3xl border border-[#e7dfd3] overflow-hidden shadow-xs">
        <div className="relative h-56 sm:h-72 w-full">
          <img
            src="/blog-reading.jpg"
            alt={isHi ? "किताब पढ़ते हुए पाठक" : "Reader immersed in a book"}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-[#1e1510]/55 flex flex-col justify-end p-6 sm:p-8 text-white">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#c2410c] text-xs font-bold w-fit mb-2">
              <BookOpenText className="w-3.5 h-3.5" />
              <span>{isHi ? "सरैनी ब्लॉग" : "Saraini Blog"}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold">
              {isHi ? "पढ़ना क्यों ज़रूरी है?" : "Why Reading Is Important"}
            </h1>
            <p className="text-white/90 text-sm sm:text-base mt-1">
              {isHi
                ? "हिंदी और अंग्रेज़ी दोनों भाषाओं में पठन, सीखने और गाँव के विकास पर लेख।"
                : "Articles in both Hindi and English on reading habits, learning, and community growth."}
            </p>
          </div>
        </div>

        <div className="px-6 py-3.5 bg-[#faf6ef] border-t border-[#e7dfd3] flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs sm:text-sm font-semibold text-[#5c5346]">
            {isHi
              ? "पूरा लेख पढ़ने के लिए कार्ड पर क्लिक करें या ऑडियो के लिए 'सुनो' दबाएँ।"
              : "Tap any article to read in full, or press Listen for audio playback."}
          </span>
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === "auto" ? "both" : "auto"))}
            className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#c2410c] text-white text-xs sm:text-sm font-bold cursor-pointer hover:bg-[#9a3412]"
          >
            {viewMode === "both"
              ? isHi
                ? "केवल चुनी भाषा दिखाएँ"
                : "Show Selected Language"
              : isHi
              ? "हिंदी + English दोनों पढ़ें"
              : "Read Hindi + English Together"}
          </button>
        </div>
      </section>

      {/* Prominent Sticky-style Audio Bar when an article is playing */}
      {activePost && (
        <div
          role="region"
          aria-label="Audio controls"
          className="rounded-2xl bg-[#1e1b18] text-white p-4 flex flex-wrap items-center justify-between gap-3 shadow-lg"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isPaused ? "bg-amber-600" : "bg-[#c2410c] animate-pulse"
              }`}
            >
              <Volume2 className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="text-xs text-white/70 font-semibold">
                {isPaused
                  ? isHi
                    ? "ऑडियो रुका हुआ है"
                    : "Paused"
                  : isHi
                  ? "अभी चल रहा है"
                  : "Now playing"}
              </div>
              <div className="text-sm font-bold truncate max-w-[260px] sm:max-w-sm">
                {isHi ? activePost.titleHi : activePost.titleEn}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleSpeak(activePost)}
              className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer"
            >
              {isPaused ? (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>{isHi ? "जारी रखें" : "Resume"}</span>
                </>
              ) : (
                <>
                  <Pause className="w-4 h-4 fill-current" />
                  <span>{isHi ? "रोकें" : "Pause"}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={stopSpeak}
              className="min-h-[40px] px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>{isHi ? "बंद" : "Stop"}</span>
            </button>
            <div className="flex items-center gap-1 ml-1">
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setRate(s);
                    startSpeak(activePost, s);
                  }}
                  className={`px-2 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                    rate === s
                      ? "bg-white text-[#1e1b18] border-white"
                      : "border-white/25 text-white/80 hover:border-white"
                  }`}
                >
                  {s}×
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Articles Grid with Thumbnails, Author & Publication Date */}
      <section className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {BLOG_POSTS.map((post) => {
            const isActive = speakingSlug === post.slug;
            const showHi = viewMode === "both" || isHi;
            const showEn = viewMode === "both" || !isHi;

            return (
              <article
                key={post.slug}
                className="group bg-white rounded-3xl border border-[#e7dfd3] hover:border-[#c2410c] overflow-hidden shadow-xs hover:shadow-md transition flex flex-col"
              >
                <Link
                  href={`/blog/${post.slug}`}
                  className={`block h-48 w-full overflow-hidden border-b border-[#f2ece1] ${
                    post.thumbnailFit === "contain"
                      ? "bg-[#faf6ef] flex items-center justify-center p-4"
                      : "bg-[#1e1510]"
                  }`}
                >
                  <img
                    src={post.thumbnail}
                    alt={isHi ? post.titleHi : post.titleEn}
                    className={
                      post.thumbnailFit === "contain"
                        ? "h-full w-auto max-w-full object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-300"
                        : "w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    }
                  />
                </Link>

                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#faf6ef] border border-[#e7dfd3] text-[#c2410c] font-bold">
                        <span>{post.emoji}</span>
                        <span>{isHi ? post.categoryHi : post.categoryEn}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#5c5346]">
                        <Clock className="w-3.5 h-3.5" />
                        {isHi
                          ? `${post.readMinutes} मिनट`
                          : `${post.readMinutes} min read`}
                      </span>
                    </div>

                    <Link href={`/blog/${post.slug}`} className="block space-y-1">
                      {showHi && (
                        <h2 className="text-lg font-bold text-[#1e1b18] group-hover:text-[#c2410c] leading-snug transition-colors">
                          {post.titleHi}
                        </h2>
                      )}
                      {showEn && (
                        <h2
                          className={`font-bold leading-snug transition-colors ${
                            showHi
                              ? "text-sm text-[#5c5346]"
                              : "text-lg text-[#1e1b18] group-hover:text-[#c2410c]"
                          }`}
                        >
                          {post.titleEn}
                        </h2>
                      )}
                    </Link>

                    <p className="text-sm text-[#5c5346] leading-relaxed line-clamp-2">
                      {isHi ? post.summaryHi : post.summaryEn}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5c5346] pt-1">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#1e1b18]">
                        <User className="w-3.5 h-3.5 text-[#c2410c]" />
                        {isHi ? post.authorHi : post.authorEn}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#c2410c]" />
                        <time dateTime={post.publishedDate}>
                          {formatBlogDate(post.publishedDate, isHi)}
                        </time>
                      </span>
                    </div>
                  </div>

                  {/* Card Footer: Prominent Audio Button + Read Article Link */}
                  <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#f2ece1]">
                    <button
                      type="button"
                      onClick={() => toggleSpeak(post)}
                      className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer transition ${
                        isActive && !isPaused
                          ? "bg-amber-500 text-[#1e1b18] hover:bg-amber-600"
                          : "bg-emerald-700 text-white hover:bg-emerald-800"
                      }`}
                    >
                      {isActive && !isPaused ? (
                        <>
                          <Pause className="w-4 h-4 fill-current" />
                          <span>{isHi ? "रोकें" : "Pause"}</span>
                        </>
                      ) : isActive && isPaused ? (
                        <>
                          <Play className="w-4 h-4 fill-current" />
                          <span>{isHi ? "जारी रखें" : "Resume"}</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-4 h-4" />
                          <span>{isHi ? "सुनो" : "Listen"}</span>
                        </>
                      )}
                    </button>

                    <Link
                      href={`/blog/${post.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-[#c2410c] hover:underline"
                    >
                      <span>{isHi ? "पूरा लेख पढ़ें" : "Read Article"}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Hindi Poets Quotes Section */}
      <section className="bg-white rounded-3xl border border-[#e7dfd3] p-6 sm:p-8 space-y-4 shadow-xs">
        <h2 className="text-lg sm:text-xl font-bold text-[#1e1b18] flex items-center gap-2">
          <Quote className="w-5 h-5 text-[#c2410c]" />
          <span>
            {isHi
              ? "प्रमुख हिंदी कवियों के प्रेरणादायक विचार"
              : "Inspiring Quotes from Hindi Poets"}
          </span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {HINDI_POET_QUOTES.map((q) => (
            <blockquote
              key={q.poetEn}
              className="p-4 rounded-2xl bg-[#faf6ef] border border-[#e7dfd3] space-y-2"
            >
              <p className="text-base font-semibold text-[#1e1b18] leading-relaxed">
                &ldquo;{q.quoteHi}&rdquo;
              </p>
              {(viewMode === "both" || !isHi) && (
                <p className="text-xs sm:text-sm text-[#5c5346] leading-relaxed">
                  &ldquo;{q.quoteEn}&rdquo;
                </p>
              )}
              <footer className="text-xs font-bold text-[#c2410c]">
                — {isHi ? q.poetHi : `${q.poetHi} (${q.poetEn})`}
              </footer>
            </blockquote>
          ))}
        </div>
      </section>
    </div>
  );
}
