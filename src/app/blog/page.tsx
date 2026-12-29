"use client";

import { useEffect, useState } from "react";
import { BookOpenText, Pause, Quote, Volume2 } from "lucide-react";
import { BLOG_POSTS, type BlogPost } from "@/data/blogPosts";
import { useUiLang } from "@/components/LanguageContext";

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
      {/* Editorial Blog Hero with Picture */}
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
              ? "सुनने के लिए किसी भी लेख पर 'सुनो' दबाएँ।"
              : "Tap Listen on any article to hear it read aloud."}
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
