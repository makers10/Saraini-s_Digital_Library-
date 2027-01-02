export interface BlogPost {
  slug: string;
  emoji: string;
  readMinutes: number;
  categoryHi: string;
  categoryEn: string;
  authorHi: string;
  authorEn: string;
  publishedDate: string; // ISO YYYY-MM-DD
  thumbnail: string;
  thumbnailFit: "cover" | "contain";
  relatedSlugs: string[];
  titleHi: string;
  titleEn: string;
  summaryHi: string;
  summaryEn: string;
  bodyHi: string[];
  bodyEn: string[];
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "why-reading-matters-village",
    emoji: "📚",
    readMinutes: 3,
    categoryHi: "पठन संस्कृति",
    categoryEn: "Reading Culture",
    authorHi: "सरैनी संपादकीय टीम",
    authorEn: "Saraini Editorial Team",
    publishedDate: "2026-12-18",
    thumbnail: "/blog-reading.jpg",
    thumbnailFit: "cover",
    relatedSlugs: [
      "reading-habit-for-children",
      "listening-for-elders-and-all",
      "fifteen-minutes-daily-for-students",
    ],
    titleHi: "पढ़ना क्यों ज़रूरी है? गाँव के हर घर में किताबों की शक्ति",
    titleEn: "Why Reading Matters: The Power of Books in Every Village Home",
    summaryHi:
      "किताबें केवल परीक्षा पास करने का साधन नहीं हैं—वे सोचने, समझने और आत्मनिर्भर बनने की सबसे बड़ी ताकत हैं।",
    summaryEn:
      "Books are not just for passing exams—they are the strongest foundation for clear thinking, confidence, and self-reliance.",
    bodyHi: [
      "जब एक बच्चा, छात्र, किसान या बुज़ुर्ग रोज़ कुछ मिनट किताब पढ़ता है या सुनता है, तो उसका मन नए विचारों के लिए खुलता है। पढ़ना हमें केवल जानकारी नहीं देता, बल्कि सही और गलत में फर्क करने की समझ भी देता है।",
      "गाँव में अक्सर अच्छी किताबें आसानी से नहीं मिल पातीं। सरैनी डिजिटल पुस्तकालय इसी दूरी को खत्म करने के लिए बनाया गया है—ताकि हिंदी, अवधी, हिंग्लिश और अंग्रेज़ी में हर उम्र के लोगों तक ज्ञान पहुँच सके।",
      "चाहे खेती की नई तकनीक सीखनी हो, बच्चों को अच्छी कहानियाँ सुनानी हों, या प्रतियोगी परीक्षाओं की तैयारी करनी हो—हर सवाल का रास्ता किताबों से होकर जाता है।",
    ],
    bodyEn: [
      "When a child, student, farmer, or elder spends even a few minutes reading or listening to a book each day, their mind opens to new possibilities. Reading builds more than information—it sharpens judgment and clarity.",
      "In many villages, quality books are hard to reach. Saraini Digital Library bridges this gap by bringing Hindi, Awadhi, Hinglish, and English books directly to every household phone.",
      "Whether it is learning modern farming practices, sharing bedtime stories with children, or preparing for competitive exams, every path to growth starts with a good book.",
    ],
  },
  {
    slug: "reading-habit-for-children",
    emoji: "🧸",
    readMinutes: 3,
    categoryHi: "बच्चे व परिवार",
    categoryEn: "Kids & Family",
    authorHi: "सरैनी पाठक मंच",
    authorEn: "Saraini Readers Circle",
    publishedDate: "2026-12-22",
    thumbnail: "/stacks/kids.jpg",
    thumbnailFit: "contain",
    relatedSlugs: [
      "why-reading-matters-village",
      "fifteen-minutes-daily-for-students",
      "listening-for-elders-and-all",
    ],
    titleHi: "बच्चों में पढ़ने की आदत कैसे डालें — मोबाइल से कहानियों की ओर",
    titleEn: "Building a Reading Habit in Children: From Endless Scrolling to Stories",
    summaryHi:
      "बच्चे वही सीखते हैं जो वे घर में देखते हैं। रोज़ 10 मिनट कहानी पढ़ना या सुनना उनकी भाषा और कल्पना दोनों को मजबूत करता है।",
    summaryEn:
      "Children mirror what they see at home. Ten minutes of daily reading or audio stories builds strong vocabulary and imagination.",
    bodyHi: [
      "आज के समय में बच्चों का ज़्यादातर समय छोटे वीडियो देखने में चला जाता है, जिससे ध्यान लगाने की क्षमता कम होने लगती है। इसके उलट, एक कहानी पढ़ने या सुनने से बच्चे का दिमाग खुद दृश्य बनाता है और कल्पनाशक्ति बढ़ती है।",
      "माता-पिता को बस इतना करना है कि शाम को 10–15 मिनट बच्चों के साथ बैठकर सरैनी से एक कहानी खोलें—चाहे वे खुद पढ़ें या 'सुनो' बटन दबाकर साथ में सुनें।",
      "बचपन में बनी पढ़ने की आदत पूरे जीवन काम आती है और स्कूल की पढ़ाई को भी आसान बना देती है।",
    ],
    bodyEn: [
      "Today, children spend hours watching short videos, which quietly weakens their attention span. Reading or listening to a story exercises the brain to picture scenes, follow ideas, and think deeply.",
      "Parents only need to sit with their children for 10 to 15 minutes each evening—either reading a story together on Saraini or tapping the Listen button together.",
      "A reading habit formed in childhood stays for life and makes school learning natural and joyful.",
    ],
  },
  {
    slug: "listening-for-elders-and-all",
    emoji: "🪔",
    readMinutes: 2,
    categoryHi: "श्रवण साहित्य",
    categoryEn: "Audio Learning",
    authorHi: "सरैनी संपादकीय टीम",
    authorEn: "Saraini Editorial Team",
    publishedDate: "2026-12-27",
    thumbnail: "/stacks/religion.jpg",
    thumbnailFit: "contain",
    relatedSlugs: [
      "why-reading-matters-village",
      "reading-habit-for-children",
      "fifteen-minutes-daily-for-students",
    ],
    titleHi: "जो पढ़ नहीं सकते, वे भी सुनकर सीख सकते हैं — बुज़ुर्गों का पुस्तकालय",
    titleEn: "A Library for Elders & Non-Readers Too: Learning by Listening",
    summaryHi:
      "पढ़ाई केवल अक्षर पहचानने तक सीमित नहीं है। सुनकर ज्ञान पाना हमारी प्राचीन परंपरा है—और आज भी उतना ही कारगर है।",
    summaryEn:
      "Learning is not limited to reading text. Listening to stories, wisdom, and bhajans is an age-old tradition that works for everyone.",
    bodyHi: [
      "हमारे गाँव में कई बुज़ुर्ग और मेहनतकश लोग ऐसे हैं जिन्हें स्कूल जाने का मौका नहीं मिला या जिनकी आँखें छोटे अक्षर पढ़ने में थक जाती हैं। इसका मतलब यह नहीं कि वे किताबों की दुनिया से दूर रहें।",
      "सरैनी के हर पाठ में 'सुनो' (ऑडियो) की सुविधा दी गई है, ताकि कोई भी व्यक्ति एक बटन दबाकर पूरी किताब, कहानी या जानकारी आराम से सुन सके।",
      "ज्ञान पर हर उम्र और हर व्यक्ति का बराबर अधिकार है।",
    ],
    bodyEn: [
      "Many elders and hardworking residents in our villages never had the chance to attend school, or find small text tiring on their eyes. That should never keep anyone away from books.",
      "Saraini includes a large Listen button on text books so anyone can hear stories, practical guides, and folk literature aloud with a single tap.",
      "Knowledge belongs equally to every age and every person.",
    ],
  },
  {
    slug: "fifteen-minutes-daily-for-students",
    emoji: "🎒",
    readMinutes: 3,
    categoryHi: "छात्र व अध्ययन",
    categoryEn: "Students & Study",
    authorHi: "सरैनी अध्ययन समूह",
    authorEn: "Saraini Study Desk",
    publishedDate: "2027-01-01",
    thumbnail: "/stacks/self-help.jpg",
    thumbnailFit: "contain",
    relatedSlugs: [
      "reading-habit-for-children",
      "why-reading-matters-village",
      "listening-for-elders-and-all",
    ],
    titleHi: "छात्रों और युवाओं के लिए रोज़ 15 मिनट पढ़ने के 5 बड़े फायदे",
    titleEn: "5 Benefits of Reading 15 Minutes Daily for Students and Youth",
    summaryHi:
      "नियमित पठन एकाग्रता, शब्द-भंडार, आत्मविश्वास और करियर की तैयारी में सबसे बड़ा अंतर लाता है।",
    summaryEn:
      "Consistent daily reading transforms focus, vocabulary, confidence, and career readiness.",
    bodyHi: [
      "1. बेहतर एकाग्रता: रोज़ 15 मिनट बिना रुके पढ़ने से परीक्षा में ध्यान लगाने की शक्ति बढ़ती है।",
      "2. मज़बूत भाषा: हिंदी और अंग्रेज़ी दोनों में नए शब्द और वाक्य बनाने की समझ बढ़ती है।",
      "3. आत्मविश्वास: जब आप ज़्यादा पढ़ते हैं, तो किसी भी विषय पर बात रखने में झिझक नहीं होती।",
      "4. कम तनाव: अच्छी किताबें मन को शांत करती हैं और सकारात्मक सोच देती हैं।",
      "5. कम खर्च में बड़ा ज्ञान: सरैनी पर मुफ्त किताबें और केवल ₹11–₹51 में विशेष किताबें उपलब्ध हैं।",
    ],
    bodyEn: [
      "1. Stronger Focus: Reading 15 uninterrupted minutes daily trains your mind for long study sessions.",
      "2. Better Language Skills: Regular reading improves both Hindi and English expression naturally.",
      "3. Confidence: Knowing more gives you clarity when speaking in classrooms, interviews, or community meetings.",
      "4. Calm Mind: Good books reduce stress and replace distraction with steady curiosity.",
      "5. Affordable Access: Free essentials and ₹11–₹51 borrows on Saraini keep learning within everyone's reach.",
    ],
  },
];

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}

export function getRelatedPosts(post: BlogPost): BlogPost[] {
  const fromList = post.relatedSlugs
    .map((s) => getBlogPostBySlug(s))
    .filter((p): p is BlogPost => Boolean(p && p.slug !== post.slug));
  if (fromList.length > 0) return fromList;
  return BLOG_POSTS.filter((p) => p.slug !== post.slug).slice(0, 3);
}

export function formatBlogDate(isoDate: string, isHi: boolean): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString(isHi ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
