import fs from "node:fs";
import path from "node:path";
import type { CatalogBook } from "@/components/LibraryCatalog";

const PDF_DIR = path.join(process.cwd(), "public", "pdfs");

function inferLanguage(relPath: string): string {
  const lower = relPath.toLowerCase();
  if (lower.includes("hindi")) return "hindi";
  if (lower.includes("awadhi")) return "awadhi";
  if (lower.includes("hinglish")) return "hinglish";
  return "english";
}

function formatTitle(filename: string): string {
  return filename
    .replace(/\.pdf$/i, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function collectPdfFiles(dir: string, base: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectPdfFiles(full, base));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".pdf")) {
      results.push(path.relative(base, full).split(path.sep).join("/"));
    }
  }
  return results;
}

export function getLocalPdfBooks(): CatalogBook[] {
  try {
    return collectPdfFiles(PDF_DIR, PDF_DIR).map((relPath) => {
      const encoded = relPath
        .split("/")
        .map((seg) => encodeURIComponent(seg))
        .join("/");
      return {
        id: `local-${Buffer.from(relPath, "utf8").toString("base64url")}`,
        title: formatTitle(path.posix.basename(relPath)),
        author: "Saraini Library",
        description: `PDF available in Saraini Digital Library (${relPath}).`,
        language: inferLanguage(relPath),
        audience: "other",
        genre: "fiction",
        isFree: true,
        borrowPriceInr: 0,
        borrowDays: 7,
        sourceType: "pdf_url",
        externalUrl: `/pdfs/${encoded}`,
        coverEmoji: "📖",
        hasText: false,
        readCount: 0,
      };
    });
  } catch {
    return [];
  }
}

export function getLocalPdfBookById(id: string): CatalogBook | null {
  if (!id.startsWith("local-")) return null;
  return getLocalPdfBooks().find((b) => b.id === id) ?? null;
}
