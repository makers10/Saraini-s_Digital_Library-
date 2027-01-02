"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  Library,
  Maximize2,
  Minimize2,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useUiLang } from "@/components/LanguageContext";
import {
  loadBookState,
  saveReadingProgress,
  toggleBookshelf,
  togglePageBookmark,
} from "@/lib/readingState";

interface KindlePdfReaderProps {
  pdfUrl: string;
  title: string;
}

export function KindlePdfReader({ pdfUrl, title }: KindlePdfReaderProps) {
  const { uiLang } = useUiLang();
  const isHi = uiLang === "hi";

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasLeftRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRightRef = useRef<HTMLCanvasElement | null>(null);
  const touchStartX = useRef<number | null>(null);
  const renderSeqRef = useRef(0);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const renderTasksRef = useRef<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfDocRef = useRef<any>(null);

  const [pageNum, setPageNum] = useState(1);
  const [pageInput, setPageInput] = useState("1");
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [twoPage, setTwoPage] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [renderingPage, setRenderingPage] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [accessibleText, setAccessibleText] = useState("");
  const [bookmarks, setBookmarks] = useState<number[]>([]);
  const [inShelf, setInShelf] = useState(false);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [resumePage, setResumePage] = useState<number | null>(null);

  const renderSingleCanvas = useCallback(
    async (
      num: number,
      canvas: HTMLCanvasElement | null,
      maxWidth: number,
      maxHeight: number,
      scaleMult: number,
      rot: number,
      seq: number
    ) => {
      const pdfDoc = pdfDocRef.current;
      if (!pdfDoc || !canvas || num < 1 || num > pdfDoc.numPages) return;

      const page = await pdfDoc.getPage(num);
      if (seq !== renderSeqRef.current) return;

      const baseViewport = page.getViewport({ scale: 1, rotation: rot });
      const fitScale = Math.min(
        maxWidth / baseViewport.width,
        maxHeight / baseViewport.height
      );
      const finalScale = Math.max(0.35, fitScale * scaleMult);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const viewport = page.getViewport({
        scale: finalScale * dpr,
        rotation: rot,
      });
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
      canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const renderTask = page.render({ canvasContext: ctx, viewport });
      renderTasksRef.current.push(renderTask);
      try {
        await renderTask.promise;
      } catch (err) {
        if (
          err &&
          typeof err === "object" &&
          "name" in err &&
          err.name === "RenderingCancelledException"
        ) {
          return;
        }
        throw err;
      }
      if (seq !== renderSeqRef.current) return;

      try {
        const textContent = await page.getTextContent();
        if (seq !== renderSeqRef.current) return;
        const extracted = textContent.items
          .map((item: { str?: string }) => item.str || "")
          .join(" ")
          .trim();
        if (extracted) {
          setAccessibleText(extracted);
        }
      } catch {
        // Screen-reader text fallback is best-effort
      }
    },
    []
  );

  const renderCurrentView = useCallback(async () => {
    const pdfDoc = pdfDocRef.current;
    const stage = stageRef.current;
    if (!pdfDoc || !stage) return;

    const seq = ++renderSeqRef.current;
    for (const task of renderTasksRef.current) {
      try {
        task.cancel();
      } catch {
        // Ignore already-completed render tasks
      }
    }
    renderTasksRef.current = [];
    setRenderingPage(true);

    const maxH = Math.max(240, stage.clientHeight - 40);
    const totalW = Math.max(260, stage.clientWidth - 48);
    const singleMaxW = twoPage ? Math.floor((totalW - 16) / 2) : totalW;

    try {
      const tasks = [
        renderSingleCanvas(
          pageNum,
          canvasLeftRef.current,
          singleMaxW,
          maxH,
          zoom,
          rotation,
          seq
        ),
      ];

      if (twoPage && pageNum + 1 <= pdfDoc.numPages) {
        tasks.push(
          renderSingleCanvas(
            pageNum + 1,
            canvasRightRef.current,
            singleMaxW,
            maxH,
            zoom,
            rotation,
            seq
          )
        );
      }

      await Promise.all(tasks);
      if (seq === renderSeqRef.current) {
        setError(null);
      }
    } catch (err) {
      if (seq === renderSeqRef.current) {
        console.error("PDF page render error:", err);
        setError(
          isHi
            ? "यह पृष्ठ रेंडर नहीं हो सका। पुनः प्रयास करें या PDF डाउनलोड करें।"
            : "Could not display this page. Please retry or download the PDF."
        );
      }
    } finally {
      if (seq === renderSeqRef.current) {
        setRenderingPage(false);
      }
    }
  }, [pageNum, zoom, rotation, twoPage, renderSingleCanvas, isHi]);

  useEffect(() => {
    let cancelled = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let loadingTask: any = null;

    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      setError(null);
      try {
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        loadingTask = pdfjsLib.getDocument({ url: pdfUrl });
        const doc = await loadingTask.promise;
        if (cancelled) {
          loadingTask?.destroy?.().catch(() => {});
          return;
        }
        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        const saved = loadBookState(pdfUrl);
        if (saved) {
          setBookmarks(saved.bookmarks || []);
          setInShelf(Boolean(saved.inShelf));
          if (saved.lastPage > 1 && saved.lastPage <= doc.numPages) {
            setResumePage(saved.lastPage);
          } else {
            setResumePage(null);
          }
        }
        setPageNum(1);
        setPageInput("1");
        setZoom(1);
        setLoading(false);
      } catch (err) {
        console.error("PDF load error:", err);
        if (!cancelled) {
          setError(
            isHi
              ? "PDF लोड नहीं हो सका। पुनः प्रयास करें या डाउनलोड बटन से खोलें।"
              : "Could not load this PDF. Please retry or open it directly."
          );
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      for (const task of renderTasksRef.current) {
        try {
          task.cancel();
        } catch {
          // Ignore already-completed render tasks
        }
      }
      renderTasksRef.current = [];
      if (loadingTask) {
        Promise.resolve(loadingTask.destroy?.()).catch(() => {});
      }
      pdfDocRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfUrl, loadAttempt]);

  useEffect(() => {
    if (loading || numPages <= 0) return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) renderCurrentView();
    });
    return () => {
      cancelled = true;
    };
  }, [loading, numPages, renderCurrentView]);

  useEffect(() => {
    if (stageRef.current) {
      stageRef.current.scrollTop = 0;
    }
    if (!loading && numPages > 0 && typeof window !== "undefined") {
      saveReadingProgress({
        key: pdfUrl,
        title,
        href: window.location.pathname,
        lastPage: pageNum,
        numPages,
      });
    }
  }, [pageNum, loading, numPages, pdfUrl, title]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onResize = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        if (!loading && numPages > 0) renderCurrentView();
      }, 150);
    };
    window.addEventListener("resize", onResize);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, [loading, numPages, renderCurrentView]);

  const step = twoPage ? 2 : 1;

  const goPrev = useCallback(() => {
    setPageNum((p) => {
      const next = Math.max(1, p - step);
      setPageInput(String(next));
      return next;
    });
  }, [step]);

  const goNext = useCallback(() => {
    setPageNum((p) => {
      if (numPages === 0) return p;
      const next = Math.min(numPages, p + step);
      setPageInput(String(next));
      return next;
    });
  }, [numPages, step]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === "INPUT") return;
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goPrev, goNext]);

  const toggleFullscreen = () => {
    if (!wrapperRef.current) return;
    if (!document.fullscreenElement) {
      wrapperRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const handleToggleBookmark = () => {
    if (typeof window === "undefined") return;
    const next = togglePageBookmark({
      key: pdfUrl,
      title,
      href: window.location.pathname,
      page: pageNum,
      numPages,
    });
    setBookmarks(next);
  };

  const handleToggleShelf = () => {
    if (typeof window === "undefined") return;
    const next = toggleBookshelf({
      key: pdfUrl,
      title,
      href: window.location.pathname,
      numPages,
    });
    setInShelf(next);
  };

  const progressPct =
    numPages > 0 ? Math.min(100, Math.round((pageNum / numPages) * 100)) : 0;
  const isCurrentBookmarked = bookmarks.includes(pageNum);

  const handlePageJump = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(pageInput);
    if (target >= 1 && target <= numPages) {
      setPageNum(target);
    } else {
      setPageInput(String(pageNum));
    }
  };

  return (
    <div
      ref={wrapperRef}
      className={`flex flex-col bg-[#2b2b2b] text-white overflow-hidden select-none ${
        isFullscreen ? "h-screen" : "h-[calc(100dvh-128px)] sm:h-[calc(100vh-64px)]"
      }`}
    >
      {/* Edge-style Dark Reader Toolbar */}
      <div className="bg-[#333333] border-b border-[#444444] px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2">
        {/* Left: Back & Book Title */}
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/"
            className="px-2.5 py-1.5 rounded-lg bg-[#424242] hover:bg-[#525252] text-xs font-semibold flex items-center gap-1.5 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {isHi ? "वापस" : "Back"}
            </span>
          </Link>
          <span className="text-xs sm:text-sm font-semibold truncate max-w-[180px] sm:max-w-xs text-white/90">
            {title}
          </span>
        </div>

        {/* Center: Zoom, Page Jump [ 1 ] of N, Rotate, 2-Page */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))
            }
            title="Zoom Out"
            aria-label="Zoom out"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg hover:bg-[#4a4a4a] cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.min(2.2, +(z + 0.15).toFixed(2)))
            }
            title="Zoom In"
            aria-label="Zoom in"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg hover:bg-[#4a4a4a] cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <span className="h-4 w-px bg-[#555555] mx-0.5" />

          <form onSubmit={handlePageJump} className="flex items-center gap-1.5">
            <input
              type="text"
              inputMode="numeric"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              onBlur={handlePageJump}
              className="w-10 text-center py-0.5 rounded bg-[#222222] border border-[#555555] text-xs font-bold focus:outline-none focus:border-amber-400"
            />
            <span className="text-xs text-white/80">
              {isHi ? `/ ${numPages || "-"}` : `of ${numPages || "-"}`}
            </span>
          </form>

          <span className="h-4 w-px bg-[#555555] mx-0.5" />

          <button
            type="button"
            onClick={() => setRotation((r) => (r + 90) % 360)}
            title="Rotate"
            className="p-1.5 rounded-lg hover:bg-[#4a4a4a] cursor-pointer"
          >
            <RotateCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setTwoPage((t) => !t)}
            title={twoPage ? "Single Page" : "Two Page Book View"}
            className={`hidden md:flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
              twoPage ? "bg-[#c2410c] text-white" : "hover:bg-[#4a4a4a]"
            }`}
          >
            <BookOpen className="w-4 h-4" />
          </button>
        </div>

        {/* Right: Bookmark, Bookshelf, Fullscreen & Download */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleToggleBookmark}
            title={
              isCurrentBookmarked
                ? isHi
                  ? "बुकमार्क हटाएँ"
                  : "Remove bookmark"
                : isHi
                ? "पृष्ठ बुकमार्क करें"
                : "Bookmark this page"
            }
            aria-label={isCurrentBookmarked ? "Remove bookmark" : "Bookmark page"}
            className={`min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg cursor-pointer transition ${
              isCurrentBookmarked
                ? "bg-amber-400 text-[#1e1b18]"
                : "hover:bg-[#4a4a4a] text-white"
            }`}
          >
            <Bookmark
              className={`w-4 h-4 ${isCurrentBookmarked ? "fill-current" : ""}`}
            />
          </button>

          {bookmarks.length > 0 && (
            <button
              type="button"
              onClick={() => setShowBookmarks((s) => !s)}
              title={isHi ? "सहेजे बुकमार्क" : "View bookmarks"}
              className="min-h-[38px] px-2 rounded-lg bg-[#424242] hover:bg-[#525252] text-[11px] font-bold cursor-pointer"
            >
              {bookmarks.length}
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleShelf}
            title={
              inShelf
                ? isHi
                  ? "मेरी शेल्फ से हटाएँ"
                  : "Remove from bookshelf"
                : isHi
                ? "मेरी शेल्फ में सहेजें"
                : "Save to bookshelf"
            }
            aria-label={inShelf ? "Remove from bookshelf" : "Save to bookshelf"}
            className={`min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg cursor-pointer transition ${
              inShelf
                ? "bg-emerald-600 text-white"
                : "hover:bg-[#4a4a4a] text-white"
            }`}
          >
            <Library className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title="Fullscreen"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg hover:bg-[#4a4a4a] cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
          <a
            href={pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Open / Download PDF"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg hover:bg-[#4a4a4a]"
          >
            <Download className="w-4 h-4" />
          </a>
        </div>
      </div>

      {/* Reading Progress Bar */}
      <div className="h-1 w-full bg-[#1f1f1f] shrink-0">
        <div
          className="h-full bg-[#c2410c] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Continue Reading Banner */}
      {resumePage && resumePage !== pageNum && !loading && (
        <div className="bg-[#1e1b18] border-b border-[#444444] px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm shrink-0">
          <span className="text-amber-300 font-semibold">
            {isHi
              ? `पिछली बार आप पृष्ठ ${resumePage} पर थे।`
              : `Continue where you left off (page ${resumePage})?`}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPageNum(resumePage);
                setPageInput(String(resumePage));
                setResumePage(null);
              }}
              className="px-3 py-1 rounded-lg bg-[#c2410c] hover:bg-[#9a3412] text-white font-bold cursor-pointer"
            >
              {isHi ? `पृष्ठ ${resumePage} पर जाएँ` : `Jump to ${resumePage}`}
            </button>
            <button
              type="button"
              onClick={() => setResumePage(null)}
              aria-label="Dismiss"
              className="p-1 rounded hover:bg-white/10 text-white/70 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Bookmarks Quick-Jump Bar */}
      {showBookmarks && bookmarks.length > 0 && (
        <div className="bg-[#242424] border-b border-[#444444] px-4 py-2 flex flex-wrap items-center gap-2 text-xs shrink-0">
          <span className="font-bold text-amber-300">
            {isHi ? "बुकमार्क:" : "Bookmarks:"}
          </span>
          {bookmarks.map((bp) => (
            <button
              key={bp}
              type="button"
              onClick={() => {
                setPageNum(bp);
                setPageInput(String(bp));
                setShowBookmarks(false);
              }}
              className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                bp === pageNum
                  ? "bg-amber-400 text-[#1e1b18]"
                  : "bg-[#3a3a3a] text-white hover:bg-[#505050]"
              }`}
            >
              {isHi ? `पृष्ठ ${bp}` : `Page ${bp}`}
            </button>
          ))}
        </div>
      )}

      {/* Dark Charcoal Centered Page Stage */}
      <div className="relative flex-1 min-h-0 flex">
        {!loading && !error && (
          <>
            <button
              type="button"
              disabled={pageNum <= 1}
              onClick={goPrev}
              aria-label="Previous page"
              className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/45 hover:bg-black/75 border border-white/15 flex items-center justify-center text-white disabled:opacity-20 cursor-pointer z-10"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <button
              type="button"
              disabled={pageNum >= numPages}
              onClick={goNext}
              aria-label="Next page"
              className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/45 hover:bg-black/75 border border-white/15 flex items-center justify-center text-white disabled:opacity-20 cursor-pointer z-10"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}

        <div
          ref={stageRef}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchStartX.current;
            touchStartX.current = null;
            if (dx > 50) goPrev();
            if (dx < -50) goNext();
          }}
          className="flex-1 min-h-0 flex items-center justify-center p-3 sm:p-5 overflow-auto"
        >
          {loading && (
            <div className="text-sm text-white/80">
              {isHi ? "किताब खुल रही है..." : `Loading ${title}...`}
            </div>
          )}
          {error && (
            <div className="text-center space-y-4 max-w-md px-4">
              <p className="text-sm text-red-300">{error}</p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (numPages > 0) {
                      renderCurrentView();
                    } else {
                      setLoadAttempt((n) => n + 1);
                    }
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#1e1b18] font-bold text-sm hover:bg-white/90 cursor-pointer"
                >
                  <span>{isHi ? "पुनः प्रयास करें" : "Retry"}</span>
                </button>
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#c2410c] text-white font-bold text-sm"
                >
                  <Download className="w-4 h-4" />
                  <span>{isHi ? "PDF खोलें" : "Open PDF"}</span>
                </a>
              </div>
            </div>
          )}

          {!loading && !error && (
            <>
              {renderingPage && (
                <div className="pointer-events-none fixed top-20 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/70 text-white/90 text-xs font-semibold z-20">
                  {isHi ? "पृष्ठ लोड हो रहा है..." : "Rendering page..."}
                </div>
              )}
              <div className="flex items-center justify-center gap-4 m-auto shrink-0">
                <canvas
                  ref={canvasLeftRef}
                  className="shadow-2xl bg-white shrink-0"
                />
                {twoPage && pageNum + 1 <= numPages && (
                  <canvas
                    ref={canvasRightRef}
                    className="shadow-2xl bg-white shrink-0 hidden md:block"
                  />
                )}
              </div>

              <div className="sr-only" aria-live="polite" aria-label="Current page text">
                {accessibleText}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
