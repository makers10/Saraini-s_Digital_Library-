"use client";

import { useEffect, useState } from "react";
import {
  BookPlus,
  Check,
  IndianRupee,
  KeyRound,
  LogOut,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { AUDIENCES, GENRES, LANGUAGES } from "@/lib/constants";

interface UpiReq {
  id: number;
  phone: string;
  amountInr: number;
  utrReference: string;
  status: string;
  createdAt: string;
  userName: string;
  userCardId: string;
  villageName: string;
}

interface ReadingLogRow {
  id: number;
  action: string;
  createdAt: string;
  userName: string;
  userCardId: string;
  villageName: string;
  bookTitle: string;
  bookLanguage: string;
  bookAudience: string;
}

interface MemberRow {
  id: number;
  cardId: string;
  name: string;
  fatherName: string;
  villageName: string;
  phone: string;
  registrationUtr: string | null;
  registrationStatus: string;
  walletBalanceInr: number | null;
}

interface BookRow {
  id: number;
  title: string;
  author: string;
  language: string;
  audience: string;
  isFree: boolean;
  borrowPriceInr: number;
  sourceType: string;
}

interface GithubPdfItem {
  path: string;
  name: string;
  sizeMb: number | null;
  pagesUrl: string;
  rawUrl: string;
}

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [tab, setTab] = useState<"books" | "upi" | "logs" | "members">("books");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Data
  const [books, setBooks] = useState<BookRow[]>([]);
  const [upiReqs, setUpiReqs] = useState<UpiReq[]>([]);
  const [logs, setLogs] = useState<ReadingLogRow[]>([]);
  const [members, setMembers] = useState<MemberRow[]>([]);

  // Add Book Form
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [description, setDescription] = useState("");
  const [language, setLanguage] = useState("hindi");
  const [audience, setAudience] = useState("children");
  const [genre, setGenre] = useState("fiction");
  const [isFree, setIsFree] = useState(true);
  const [borrowPriceInr, setBorrowPriceInr] = useState("11");
  const [borrowDays, setBorrowDays] = useState("7");
  const [sourceType, setSourceType] = useState<"text" | "external_url">("text");
  const [contentText, setContentText] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [coverEmoji, setCoverEmoji] = useState("📖");

  // GitHub bookorbit sync
  const [ghRepo, setGhRepo] = useState("bookorbit/bookorbit");
  const [ghPdfs, setGhPdfs] = useState<GithubPdfItem[]>([]);
  const [ghLoading, setGhLoading] = useState(false);

  const loadAll = async () => {
    const [bRes, uRes, lRes] = await Promise.all([
      fetch("/api/books"),
      fetch("/api/admin/upi"),
      fetch("/api/admin/logs"),
    ]);
    const bData = await bRes.json();
    const uData = await uRes.json();
    const lData = await lRes.json();
    if (bData?.books) setBooks(bData.books);
    if (uData?.requests) setUpiReqs(uData.requests);
    if (lData?.logs) setLogs(lData.logs);
    if (lData?.members) setMembers(lData.members);
  };

  useEffect(() => {
    fetch("/api/admin/login")
      .then((r) => r.json())
      .then((d) => {
        setAuthed(Boolean(d.authenticated));
        if (d.authenticated) loadAll();
      });
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) {
      setError("Incorrect admin password.");
      return;
    }
    setAuthed(true);
    loadAll();
  };

  const handleLogout = async () => {
    await fetch("/api/admin/login", { method: "DELETE" });
    setAuthed(false);
  };

  const handleAddBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const res = await fetch("/api/admin/books", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        author,
        description,
        language,
        audience,
        genre,
        isFree,
        borrowPriceInr: Number(borrowPriceInr),
        borrowDays: Number(borrowDays),
        sourceType,
        contentText: sourceType === "text" ? contentText : null,
        externalUrl: sourceType === "external_url" ? externalUrl : null,
        coverEmoji,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to add book");
      return;
    }
    setNotice(`Added "${title}" to the library!`);
    setTitle("");
    setAuthor("");
    setDescription("");
    setContentText("");
    setExternalUrl("");
    loadAll();
  };

  const handleDeleteBook = async (id: number) => {
    await fetch(`/api/admin/books?id=${id}`, { method: "DELETE" });
    loadAll();
  };

  const handleFetchGithubPdfs = async () => {
    setError(null);
    setGhLoading(true);
    try {
      const res = await fetch(
        `/api/admin/github-pdfs?repo=${encodeURIComponent(ghRepo)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to fetch GitHub PDFs");
        setGhPdfs([]);
        return;
      }
      setGhPdfs(data.pdfs || []);
      if ((data.pdfs || []).length === 0) {
        setNotice(`No .pdf files found in ${ghRepo}.`);
      }
    } finally {
      setGhLoading(false);
    }
  };

  const handleUpiDecision = async (
    requestId: number,
    decision: "approved" | "rejected"
  ) => {
    await fetch("/api/admin/upi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId, decision }),
    });
    loadAll();
  };

  const handleApproveRegistration = async (userId: number, cardId: string) => {
    const res = await fetch("/api/admin/users/approve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    if (res.ok) {
      setNotice(`Approved ₹1 registration for ${cardId}`);
      loadAll();
    }
  };

  const handleResetPin = async (userId: number, cardId: string) => {
    const newPin = window.prompt(`Enter new 4-digit PIN for ${cardId}:`);
    if (!newPin) return;
    const res = await fetch("/api/admin/users/reset-pin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, newPin }),
    });
    if (res.ok) {
      setNotice(`PIN updated for ${cardId}`);
    } else {
      setError("PIN must be exactly 4 digits.");
    }
  };

  if (authed === null) {
    return <div className="p-8 text-center text-[#5c5346]">Loading...</div>;
  }

  if (!authed) {
    return (
      <form
        onSubmit={handleLogin}
        className="max-w-md mx-auto bg-white rounded-3xl border border-[#e7dfd3] p-8 space-y-5 shadow-xs"
      >
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-7 h-7 text-[#c2410c]" />
          <h1 className="text-xl font-bold">Saraini Admin Login</h1>
        </div>
        {error && (
          <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm">
            {error}
          </div>
        )}
        <div>
          <label className="block text-sm font-bold mb-1">Admin Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter ADMIN_PASSWORD"
            className="w-full px-4 py-3 rounded-xl border border-[#e7dfd3]"
          />
        </div>
        <button
          type="submit"
          className="w-full min-h-[48px] rounded-xl bg-[#c2410c] text-white font-bold cursor-pointer"
        >
          Sign In to Admin
        </button>
      </form>
    );
  }

  const pendingUpiCount = upiReqs.filter((r) => r.status === "pending").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#c2410c]" />
            <span>Admin Dashboard</span>
          </h1>
          <p className="text-sm text-[#5c5346]">
            Manage books, approve UPI wallet top-ups, and view reading logs.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="px-4 py-2 rounded-xl bg-white border border-[#e7dfd3] text-sm font-bold flex items-center gap-2 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("books")}
          className={`px-4 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 cursor-pointer ${
            tab === "books"
              ? "bg-[#c2410c] text-white"
              : "bg-white border border-[#e7dfd3]"
          }`}
        >
          <BookPlus className="w-4 h-4" />
          <span>Books ({books.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("upi")}
          className={`px-4 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 cursor-pointer ${
            tab === "upi"
              ? "bg-[#c2410c] text-white"
              : "bg-white border border-[#e7dfd3]"
          }`}
        >
          <IndianRupee className="w-4 h-4" />
          <span>UPI Approvals ({pendingUpiCount} pending)</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("logs")}
          className={`px-4 py-2.5 rounded-xl font-bold text-sm cursor-pointer ${
            tab === "logs"
              ? "bg-[#c2410c] text-white"
              : "bg-white border border-[#e7dfd3]"
          }`}
        >
          Reading Logs ({logs.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("members")}
          className={`px-4 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 cursor-pointer ${
            tab === "members"
              ? "bg-[#c2410c] text-white"
              : "bg-white border border-[#e7dfd3]"
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Members ({members.length})</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          {notice}
        </div>
      )}

      {tab === "books" && (
        <div className="grid lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleAddBook}
            className="bg-white rounded-3xl border border-[#e7dfd3] p-6 space-y-4"
          >
            <h2 className="text-lg font-bold">Add New Book</h2>
            <div className="grid grid-cols-4 gap-3">
              <div className="col-span-3">
                <label className="block text-xs font-bold mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#e7dfd3]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Emoji</label>
                <input
                  type="text"
                  value={coverEmoji}
                  onChange={(e) => setCoverEmoji(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#e7dfd3] text-center"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Author</label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g. Munshi Premchand"
                className="w-full px-3 py-2.5 rounded-xl border border-[#e7dfd3]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                Short Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#e7dfd3]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Language</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#e7dfd3] bg-white"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.key} value={l.key}>
                      {l.nativeLabel} ({l.label})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  Category / Audience
                </label>
                <select
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#e7dfd3] bg-white"
                >
                  {AUDIENCES.map((a) => (
                    <option key={a.key} value={a.key}>
                      {a.emoji} {a.label} ({a.hindiLabel})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Genre / Stack</label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#e7dfd3] bg-white"
              >
                {GENRES.map((g) => (
                  <option key={g.key} value={g.key}>
                    {g.emoji} {g.label} ({g.hindiLabel})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <label className="flex items-center gap-2 text-sm font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFree}
                  onChange={(e) => setIsFree(e.target.checked)}
                />
                <span>Free Book (मुफ्त)</span>
              </label>
              {!isFree && (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={11}
                    max={51}
                    value={borrowPriceInr}
                    onChange={(e) => setBorrowPriceInr(e.target.value)}
                    className="w-20 px-2.5 py-1.5 rounded-lg border border-[#e7dfd3] text-sm"
                  />
                  <span className="text-xs">₹ (11–51) for</span>
                  <input
                    type="number"
                    min={1}
                    value={borrowDays}
                    onChange={(e) => setBorrowDays(e.target.value)}
                    className="w-16 px-2.5 py-1.5 rounded-lg border border-[#e7dfd3] text-sm"
                  />
                  <span className="text-xs">days</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold">Book Source</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSourceType("text")}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                    sourceType === "text"
                      ? "bg-[#1e1b18] text-white border-[#1e1b18]"
                      : "bg-[#faf6ef] border-[#e7dfd3]"
                  }`}
                >
                  Paste Text (Enables TTS)
                </button>
                <button
                  type="button"
                  onClick={() => setSourceType("external_url")}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border cursor-pointer ${
                    sourceType === "external_url"
                      ? "bg-[#1e1b18] text-white border-[#1e1b18]"
                      : "bg-[#faf6ef] border-[#e7dfd3]"
                  }`}
                >
                  External PDF / Website Link
                </button>
              </div>
            </div>

            {sourceType === "text" ? (
              <div>
                <label className="block text-xs font-bold mb-1">
                  Book Content Text (for Read + Listen TTS) *
                </label>
                <textarea
                  rows={6}
                  required
                  value={contentText}
                  onChange={(e) => setContentText(e.target.value)}
                  placeholder="Paste story, chapter, or notes here..."
                  className="w-full px-3 py-2.5 rounded-xl border border-[#e7dfd3]"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold mb-1">
                  PDF Path or External Website URL *
                </label>
                <input
                  type="text"
                  required
                  value={externalUrl}
                  onChange={(e) => setExternalUrl(e.target.value)}
                  placeholder="/pdfs/my-book.pdf or https://archive.org/..."
                  className="w-full px-3 py-2.5 rounded-xl border border-[#e7dfd3]"
                />
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#c2410c] text-white font-bold cursor-pointer"
            >
              Add Book to Library
            </button>
          </form>

          <div className="bg-white rounded-3xl border border-[#e7dfd3] p-6 space-y-4">
            <div className="p-4 rounded-2xl bg-[#faf6ef] border border-[#e7dfd3] space-y-2.5">
              <div className="text-sm font-bold">
                Connect External GitHub Repo (e.g. bookorbit)
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={ghRepo}
                  onChange={(e) => setGhRepo(e.target.value)}
                  placeholder="owner/bookorbit"
                  className="flex-1 px-3 py-2 rounded-xl border border-[#e7dfd3] bg-white text-sm"
                />
                <button
                  type="button"
                  disabled={ghLoading}
                  onClick={handleFetchGithubPdfs}
                  className="px-4 py-2 rounded-xl bg-[#1e1b18] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {ghLoading ? "Loading..." : "Fetch PDFs"}
                </button>
              </div>
              {ghPdfs.length > 0 && (
                <div className="space-y-1.5 max-h-40 overflow-y-auto pt-1">
                  {ghPdfs.map((p) => (
                    <div
                      key={p.path}
                      className="p-2 rounded-xl bg-white border border-[#e7dfd3] flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate font-medium">
                        {p.path} {p.sizeMb ? `(${p.sizeMb} MB)` : ""}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setTitle(p.name.replace(/[-_]+/g, " "));
                          setSourceType("external_url");
                          setExternalUrl(p.rawUrl);
                          setNotice(`Loaded "${p.name}" into the Add Book form!`);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#c2410c] text-white font-bold shrink-0 cursor-pointer"
                      >
                        Use
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <h2 className="text-lg font-bold">Existing Books ({books.length})</h2>
            <div className="space-y-2 max-h-[540px] overflow-y-auto">
              {books.map((b) => (
                <div
                  key={b.id}
                  className="p-3 rounded-xl bg-[#faf6ef] flex items-center justify-between gap-2 text-sm"
                >
                  <div>
                    <div className="font-bold">{b.title}</div>
                    <div className="text-xs text-[#5c5346]">
                      {b.language} • {b.audience} •{" "}
                      {b.isFree ? "Free" : `₹${b.borrowPriceInr}`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteBook(b.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                    title="Delete book"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "upi" && (
        <div className="bg-white rounded-3xl border border-[#e7dfd3] p-6 space-y-3">
          <h2 className="text-lg font-bold">UPI Wallet Top-Up Requests</h2>
          {upiReqs.length === 0 ? (
            <p className="text-sm text-[#5c5346]">No UPI requests yet.</p>
          ) : (
            <div className="space-y-2">
              {upiReqs.map((r) => (
                <div
                  key={r.id}
                  className="p-4 rounded-2xl bg-[#faf6ef] flex flex-wrap items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <div className="font-bold">
                      {r.userName} ({r.userCardId}) • ₹{r.amountInr}
                    </div>
                    <div className="text-xs text-[#5c5346]">
                      Phone: {r.phone} • Village: {r.villageName} • UTR:{" "}
                      <span className="font-mono font-bold">
                        {r.utrReference}
                      </span>
                    </div>
                  </div>
                  {r.status === "pending" ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleUpiDecision(r.id, "approved")}
                        className="px-3.5 py-2 rounded-xl bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-4 h-4" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpiDecision(r.id, "rejected")}
                        className="px-3.5 py-2 rounded-xl bg-red-600 text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-4 h-4" /> Reject
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs font-bold uppercase px-2.5 py-1 rounded-lg bg-white border border-[#e7dfd3]">
                      {r.status}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "logs" && (
        <div className="bg-white rounded-3xl border border-[#e7dfd3] p-6 space-y-3 overflow-x-auto">
          <h2 className="text-lg font-bold">
            Who Is Reading What (Recent Activity)
          </h2>
          {logs.length === 0 ? (
            <p className="text-sm text-[#5c5346]">No reading activity yet.</p>
          ) : (
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-[#e7dfd3] text-[#5c5346]">
                  <th className="py-2 pr-3">Reader</th>
                  <th className="py-2 pr-3">Village</th>
                  <th className="py-2 pr-3">Book</th>
                  <th className="py-2 pr-3">Action</th>
                  <th className="py-2">Time</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id} className="border-b border-[#f2ece1]">
                    <td className="py-2.5 pr-3 font-medium">
                      {l.userName ? `${l.userName} (${l.userCardId})` : "Reader"}
                    </td>
                    <td className="py-2.5 pr-3">{l.villageName || "-"}</td>
                    <td className="py-2.5 pr-3 font-medium">{l.bookTitle}</td>
                    <td className="py-2.5 pr-3">
                      <span className="px-2 py-0.5 rounded-lg bg-[#faf6ef] text-xs font-bold">
                        {l.action}
                      </span>
                    </td>
                    <td className="py-2.5 text-xs text-[#5c5346]">
                      {new Date(l.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {tab === "members" && (
        <div className="bg-white rounded-3xl border border-[#e7dfd3] p-6 space-y-3 overflow-x-auto">
          <h2 className="text-lg font-bold">Registered Library Card Holders</h2>
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-[#e7dfd3] text-[#5c5346]">
                <th className="py-2 pr-3">Card ID</th>
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Father&apos;s Name</th>
                <th className="py-2 pr-3">Village</th>
                <th className="py-2 pr-3">Phone</th>
                <th className="py-2 pr-3">₹1 Reg</th>
                <th className="py-2 pr-3">Wallet</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} className="border-b border-[#f2ece1]">
                  <td className="py-2.5 pr-3 font-mono font-bold text-[#c2410c]">
                    {m.cardId}
                  </td>
                  <td className="py-2.5 pr-3 font-medium">{m.name}</td>
                  <td className="py-2.5 pr-3">{m.fatherName}</td>
                  <td className="py-2.5 pr-3">{m.villageName}</td>
                  <td className="py-2.5 pr-3">{m.phone}</td>
                  <td className="py-2.5 pr-3 text-xs">
                    {m.registrationStatus === "approved" ? (
                      <span className="text-emerald-700 font-bold">✓ Paid</span>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <span className="text-amber-700 font-mono">
                          {m.registrationUtr || "Pending"}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleApproveRegistration(m.id, m.cardId)}
                          className="px-2 py-0.5 rounded bg-emerald-700 text-white font-bold cursor-pointer"
                        >
                          Approve
                        </button>
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 font-bold">
                    ₹{m.walletBalanceInr ?? 0}
                  </td>
                  <td className="py-2.5">
                    <button
                      type="button"
                      onClick={() => handleResetPin(m.id, m.cardId)}
                      className="px-2.5 py-1 rounded-lg bg-[#faf6ef] border border-[#e7dfd3] text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" /> Reset PIN
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
