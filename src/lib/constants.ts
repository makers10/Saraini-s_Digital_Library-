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
