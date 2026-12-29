export type LanguageKey = "hindi" | "awadhi" | "hinglish" | "english";

export type AudienceKey =
  | "children"
  | "students"
  | "mid_age"
  | "professionals"
  | "elders"
  | "other";

export const LANGUAGES: {
  key: LanguageKey;
  label: string;
  nativeLabel: string;
  ttsLang: string;
}[] = [
  { key: "hindi", label: "Hindi", nativeLabel: "हिंदी", ttsLang: "hi-IN" },
  { key: "awadhi", label: "Awadhi", nativeLabel: "अवधी", ttsLang: "hi-IN" },
  { key: "hinglish", label: "Hinglish", nativeLabel: "Hinglish", ttsLang: "hi-IN" },
  { key: "english", label: "English", nativeLabel: "English", ttsLang: "en-IN" },
];

export const AUDIENCES: {
  key: AudienceKey;
  label: string;
  hindiLabel: string;
  emoji: string;
  description: string;
}[] = [
  {
    key: "children",
    label: "Children",
    hindiLabel: "बच्चे",
    emoji: "🧸",
    description: "Stories, rhymes & picture tales",
  },
  {
    key: "students",
    label: "Students",
    hindiLabel: "छात्र",
    emoji: "🎒",
    description: "School notes, GK & exam prep",
  },
  {
    key: "mid_age",
    label: "Mid-Age",
    hindiLabel: "युवा / वयस्क",
    emoji: "🌾",
    description: "Farming, health, family & skills",
  },
  {
    key: "professionals",
    label: "Professionals",
    hindiLabel: "पेशेवर",
    emoji: "💼",
    description: "Business, finance, tech & career",
  },
  {
    key: "elders",
    label: "Elders",
    hindiLabel: "बुज़ुर्ग",
    emoji: "🪔",
    description: "Bhajan, Ramcharitmanas, folk & audio",
  },
  {
    key: "other",
    label: "All Others",
    hindiLabel: "अन्य सभी",
    emoji: "📚",
    description: "General reading & community",
  },
];

export function getLanguageMeta(key: string) {
  return LANGUAGES.find((l) => l.key === key) ?? LANGUAGES[0];
}

export function getAudienceMeta(key: string) {
  return AUDIENCES.find((a) => a.key === key) ?? AUDIENCES[5];
}

export const GENRES: {
  key: string;
  label: string;
  hindiLabel: string;
  emoji: string;
  colors: [string, string, string];
}[] = [
  { key: "romance", label: "Romance", hindiLabel: "रोमांस", emoji: "❤️", colors: ["bg-rose-500", "bg-pink-600", "bg-red-500"] },
  { key: "fantasy", label: "Fantasy", hindiLabel: "फैंटेसी", emoji: "🐉", colors: ["bg-purple-600", "bg-indigo-700", "bg-violet-600"] },
  { key: "mystery", label: "Mystery", hindiLabel: "रहस्य", emoji: "🕵️", colors: ["bg-red-700", "bg-slate-800", "bg-amber-700"] },
  { key: "thriller", label: "Thriller", hindiLabel: "रोमांच", emoji: "⚡", colors: ["bg-zinc-800", "bg-blue-900", "bg-red-800"] },
  { key: "horror", label: "Horror", hindiLabel: "डरावनी", emoji: "🕯️", colors: ["bg-neutral-900", "bg-emerald-900", "bg-red-950"] },
  { key: "sci-fi", label: "Sci-Fi", hindiLabel: "विज्ञान कथा", emoji: "🚀", colors: ["bg-cyan-700", "bg-indigo-800", "bg-slate-900"] },
  { key: "fiction", label: "Fiction", hindiLabel: "कथा साहित्य", emoji: "📖", colors: ["bg-amber-600", "bg-orange-700", "bg-teal-700"] },
  { key: "non-fiction", label: "Non-Fiction", hindiLabel: "कथेतर", emoji: "📘", colors: ["bg-sky-700", "bg-slate-700", "bg-emerald-700"] },
  { key: "biography", label: "Biography", hindiLabel: "जीवनी", emoji: "👤", colors: ["bg-stone-700", "bg-amber-800", "bg-slate-700"] },
  { key: "self-help", label: "Self-Help", hindiLabel: "आत्म-विकास", emoji: "🌱", colors: ["bg-emerald-600", "bg-teal-700", "bg-lime-700"] },
  { key: "history", label: "History", hindiLabel: "इतिहास", emoji: "🏛️", colors: ["bg-amber-800", "bg-stone-800", "bg-yellow-800"] },
  { key: "religion", label: "Religion", hindiLabel: "धर्म व अध्यात्म", emoji: "🪔", colors: ["bg-orange-600", "bg-[#c2410c]", "bg-amber-700"] },
  { key: "kids", label: "Kids", hindiLabel: "बच्चे", emoji: "🧸", colors: ["bg-amber-500", "bg-emerald-600", "bg-sky-500"] },
  { key: "crime-thriller", label: "Crime Thriller", hindiLabel: "अपराध रोमांच", emoji: "🔍", colors: ["bg-neutral-800", "bg-rose-800", "bg-amber-700"] },
  { key: "drama", label: "Drama", hindiLabel: "नाटक", emoji: "🎭", colors: ["bg-fuchsia-800", "bg-rose-700", "bg-indigo-800"] },
];

export function getGenreMeta(key: string) {
  return GENRES.find((g) => g.key === key);
}
