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

  const [chalisa] = await db
    .select({ id: books.id })
    .from(books)
    .where(eq(books.title, "श्री हनुमान चालीसा"))
    .limit(1);

  if (!chalisa) {
    await db.insert(books).values({
      title: "श्री हनुमान चालीसा",
      author: "गोस्वामी तुलसीदास",
      description:
        "संपूर्ण श्री हनुमान चालीसा — सरैनी डिजिटल पुस्तकालय संस्करण (A4 PDF)।",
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
