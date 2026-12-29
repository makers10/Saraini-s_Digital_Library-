import { count, eq } from "drizzle-orm";
import { db } from "./index";
import { books, readerGroups } from "./schema";

async function seed() {
  const [{ value: groupCount }] = await db
    .select({ value: count() })
    .from(readerGroups);

  if (groupCount === 0) {
    await db.insert(readerGroups).values([
      {
        name: "हिंदी पाठक समूह (Hindi Readers)",
        language: "hindi",
        description: "कहानियाँ, कविताएँ और पढ़ाई की चर्चा।",
      },
      {
        name: "अवधी लोक साहित्य (Awadhi Group)",
        language: "awadhi",
        description: "अवधी लोकगीत, रामचरितमानस और गाँव की बातें।",
      },
      {
        name: "Students & Exam Corner",
        language: "hinglish",
        description: "Board exams, science, math & career help.",
      },
      {
        name: "English Reading Club",
        language: "english",
        description: "Practice English reading & share summaries.",
      },
    ]);
    console.log("Seeded reader groups.");
  }

  const [{ value: bookCount }] = await db.select({ value: count() }).from(books);

  if (bookCount === 0) {
    await db.insert(books).values([
      {
        title: "ईदगाह (Idgah) — मुंशी प्रेमचंद",
        author: "Munshi Premchand",
        description: "बच्चों और परिवार के लिए एक अमर हिंदी कहानी।",
        language: "hindi",
        audience: "children",
        isFree: true,
        borrowPriceInr: 0,
        borrowDays: 7,
        sourceType: "text",
        coverEmoji: "🌙",
        contentText:
          "रमज़ान के पूरे तीस रोज़ों के बाद ईद आई है। कितना मनोहर, कितना सुहावना प्रभात है।\n\nगाँव में कितनी हलचल है। ईदगाह जाने की तैयारियाँ हो रही हैं। लड़के सबसे ज़्यादा प्रसन्न हैं।\n\nहामिद चार-पाँच साल का गरीब सूरत, दुबला-पतला लड़का था। उसके पास केवल तीन पैसे थे, लेकिन उसने अपने लिए खिलौने या मिठाई नहीं खरीदी। उसने अपनी दादी अमीना के लिए लोहे का चिमटा खरीदा ताकि रोटी सेकते समय उनकी उँगलियाँ न जलें।",
      },
      {
        title: "अवधी लोक कथा: चतुर किसान",
        author: "Saraini Lok Sahitya",
        description: "गाँव के बुज़ुर्गों और बच्चों के लिए सरल अवधी कहानी।",
        language: "awadhi",
        audience: "elders",
        isFree: true,
        borrowPriceInr: 0,
        borrowDays: 7,
        sourceType: "text",
        coverEmoji: "🪔",
        contentText:
          "एक गाँव मा एक बहुत चतुर किसान रहत रहा। ऊ रोज़ भोरहीं उठिके अपन खेत मा जात रहा और मेहनत से काम करत रहा।\n\nएक दिन गाँव मा पानी न बरसा। सब लोग चिंतित होइ गए। तब किसान सबका समझाइस कि मिल-जुलिके ताल खोदा जाए तौ पानी की कमी न होई।\n\nसब गाँव वाले मिलिके काम करिन और पूरा गाँव खुशहाल होइ गवा।",
      },
      {
        title: "NCERT Class 10 Science Notes (Hinglish)",
        author: "Saraini Study Circle",
        description: "Board exam ke liye asaan Hinglish revision notes.",
        language: "hinglish",
        audience: "students",
        isFree: true,
        borrowPriceInr: 0,
        borrowDays: 7,
        sourceType: "text",
        coverEmoji: "🎒",
        contentText:
          "Chapter 1: Chemical Reactions and Equations.\n\nJab do ya do se zyada substances milkar ek naya substance banate hain jiski properties alag hoti hain, toh use Chemical Reaction kehte hain.\n\nExample: Magnesium ribbon ko hawa mein jalane par white powder Magnesium Oxide banta hai. Yeh ek combination reaction hai.",
      },
      {
        title: "Smart Farming & Soil Health Guide",
        author: "Krishi Mitra",
        description: "Practical guide for crop rotation, organic compost & water saving.",
        language: "hindi",
        audience: "mid_age",
        isFree: false,
        borrowPriceInr: 11,
        borrowDays: 7,
        sourceType: "text",
        coverEmoji: "🌾",
        contentText:
          "मिट्टी की सेहत अच्छी रखने के लिए हर साल एक ही फसल न बोएँ। फसल चक्र अपनाने से जमीन की उर्वरता बढ़ती है और खाद का खर्च कम होता है।\n\nगोबर और सूखे पत्तों से बनी जैविक खाद का उपयोग करने से पैदावार टिकाऊ होती है।",
      },
      {
        title: "Digital Skills & Small Business Accounting",
        author: "Saraini Career Desk",
        description: "Essential UPI, GST basics, and Excel habits for rural professionals.",
        language: "english",
        audience: "professionals",
        isFree: false,
        borrowPriceInr: 21,
        borrowDays: 14,
        sourceType: "text",
        coverEmoji: "💼",
        contentText:
          "Keeping a daily record of income and expenses is the foundation of every successful small business.\n\nSeparate your personal household spending from shop or farm cashflow. Review your weekly profit every Sunday evening.",
      },
      {
        title: "StoryWeaver Open Children's Books",
        author: "Pratham Books (External Free)",
        description: "Free illustrated stories in Hindi & English on StoryWeaver.",
        language: "english",
        audience: "other",
        isFree: true,
        borrowPriceInr: 0,
        borrowDays: 7,
        sourceType: "external_url",
        externalUrl: "https://storyweaver.org.in/en/",
        coverEmoji: "🌐",
      },
    ]);
    console.log("Seeded sample books.");
  }

  const [chalisa] = await db
    .select({ id: books.id })
    .from(books)
    .where(eq(books.title, "श्री हनुमान चालीसा"))
    .limit(1);

  if (!chalisa) {
    await db.insert(books).values({
      title: "श्री हनुमान चालीसा",
      author: "गोस्वामी तुलसीदास",
      description: "संपूर्ण श्री हनुमान चालीसा — सरैनी डिजिटल पुस्तकालय संस्करण (A4 PDF)।",
      language: "awadhi",
      audience: "other",
      isFree: true,
      borrowPriceInr: 0,
      borrowDays: 7,
      sourceType: "pdf_url",
      externalUrl: "/pdfs/shri-hanuman-chalisa-saraini.pdf",
      coverEmoji: "🪔",
    });
    console.log("Added श्री हनुमान चालीसा to books.");
  }
}

seed()
  .then(() => {
    console.log("Seed complete.");
    process.exit(0);
  })
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
