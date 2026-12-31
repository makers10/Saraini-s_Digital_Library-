import type { CatalogBook } from "@/components/LibraryCatalog";

const DEFAULT_REPO = "bookorbit/bookorbit";
const DEFAULT_BRANCH = "main";

export function getBookorbitConfig() {
  const repo = (process.env.BOOKORBIT_REPO || DEFAULT_REPO).trim();
  const branch = (process.env.BOOKORBIT_BRANCH || DEFAULT_BRANCH).trim();
  return { repo, branch };
}

function inferLanguageFromPath(path: string): string {
  const lower = path.toLowerCase();
  if (lower.includes("/english/") || lower.startsWith("english/")) return "english";
  if (lower.includes("/awadhi/") || lower.startsWith("awadhi/")) return "awadhi";
  if (lower.includes("/hinglish/") || lower.startsWith("hinglish/")) return "hinglish";
  return "hindi";
}

function formatTitleFromPath(path: string): string {
  const file = path.split("/").pop() || path;
  return file
    .replace(/\.pdf$/i, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function fetchBookorbitBooks(): Promise<CatalogBook[]> {
  const { repo, branch } = getBookorbitConfig();
  if (!/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo)) {
    return [];
  }

  try {
    const res = await fetch(
      `https://api.github.com/repos/${repo}/git/trees/${branch}?recursive=1`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "Saraini-Digital-Library",
        },
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(4000),
      }
    );

    if (!res.ok) return [];
    const data = await res.json();
    const tree: { type?: string; path?: string }[] = Array.isArray(data.tree)
      ? data.tree
      : [];

    return tree
      .filter(
        (item) =>
          item.type === "blob" &&
          typeof item.path === "string" &&
          item.path.toLowerCase().endsWith(".pdf")
      )
      .map((item) => {
        const path = item.path as string;
        const encodedPath = path
          .split("/")
          .map((seg) => encodeURIComponent(seg))
          .join("/");
        return {
          id: `gh-${Buffer.from(path, "utf8").toString("base64url")}`,
          title: formatTitleFromPath(path),
          author: repo,
          description: `Synced from ${repo} (${path})`,
          language: inferLanguageFromPath(path),
          audience: "other",
          genre: "religion",
          isFree: true,
          borrowPriceInr: 0,
          borrowDays: 7,
          sourceType: "external_url",
          externalUrl: `https://raw.githubusercontent.com/${repo}/${branch}/${encodedPath}`,
          coverEmoji: "📖",
          hasText: false,
          readCount: 0,
        };
      });
  } catch {
    return [];
  }
}

export async function getBookorbitBookById(
  id: string
): Promise<CatalogBook | null> {
  if (!id.startsWith("gh-")) return null;
  const list = await fetchBookorbitBooks();
  return list.find((b) => b.id === id) ?? null;
}
