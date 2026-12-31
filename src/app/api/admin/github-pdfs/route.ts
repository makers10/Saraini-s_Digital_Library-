import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const repo = (searchParams.get("repo") || "bookorbit/bookorbit").trim();
  const branch = (searchParams.get("branch") || "main").trim();

  if (!/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo)) {
    return NextResponse.json(
      { error: "Invalid repo format. Use owner/repo (e.g. makers10/bookorbit)." },
      { status: 400 }
    );
  }

  try {
    const res = await fetch(
      `https://api.github.com/repos/${repo}/git/trees/${branch}?recursive=1`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "Saraini-Digital-Library",
        },
        cache: "no-store",
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        {
          error: `Could not read ${repo} (${branch}). Make sure the repo exists and is Public.`,
        },
        { status: res.status }
      );
    }

    const data = await res.json();
    const [owner, repoName] = repo.split("/");
    const pdfs = (data.tree || [])
      .filter(
        (item: { type: string; path: string }) =>
          item.type === "blob" && item.path.toLowerCase().endsWith(".pdf")
      )
      .map((item: { path: string; size?: number }) => ({
        path: item.path,
        name: item.path.split("/").pop()?.replace(/\.pdf$/i, "") || item.path,
        sizeMb: item.size ? +(item.size / (1024 * 1024)).toFixed(2) : null,
        pagesUrl: `https://${owner}.github.io/${repoName}/${item.path}`,
        rawUrl: `https://raw.githubusercontent.com/${repo}/${branch}/${item.path}`,
      }));

    return NextResponse.json({ repo, branch, pdfs });
  } catch {
    return NextResponse.json(
      { error: "Failed to connect to GitHub API." },
      { status: 500 }
    );
  }
}
