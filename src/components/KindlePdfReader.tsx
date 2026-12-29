"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useUiLang } from "@/components/LanguageContext";

interface KindlePdfReaderProps {
  pdfUrl: string;
  title: string;
}

export function KindlePdfReader({ pdfUrl, title }: KindlePdfReaderProps) {
  const { uiLang } = useUiLang();
  const isHi = uiLang === "hi";

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const touchStartX = useRef<number | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfDocRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const renderTaskRef = useRef<any>(null);

  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const renderPage = useCallback(
    async (num: number, scaleMultiplier: number) => {
      const pdfDoc = pdfDocRef.current;
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!pdfDoc || !canvas || !container) return;

      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
      }

      const page = await pdfDoc.getPage(num);
      const baseViewport = page.getViewport({ scale: 1 });
      const availableWidth = Math.max(280, container.clientWidth - 24);
      const fitScale = Math.min(
        availableWidth / baseViewport.width,
        (window.innerHeight * 0.76) / baseViewport.height
      );
      const finalScale = Math.max(0.4, fitScale * scaleMultiplier);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const viewport = page.getViewport({ scale: finalScale * dpr });
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
      canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const task = page.render({ canvasContext: ctx, viewport });
      renderTaskRef.current = task;
      try {
        await task.promise;
      } catch {
        // cancelled render
      }
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const loadingTask = pdfjsLib.getDocument({ url: pdfUrl });
        const doc = await loadingTask.promise;
        if (cancelled) return;
        pdfDocRef.current = doc;
        setNumPages(doc.numPages);
        setPageNum(1);
        setLoading(false);
        await renderPage(1, zoom);
      } catch (err) {
        console.error("PDF load error:", err);
        if (!cancelled) {
          setError(
            isHi
              ? "PDF लोड नहीं हो सका। नीचे दिए बटन से खोलें।"
              : "Could not render PDF inline. Use Open PDF below."
          );
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfUrl]);

  useEffect(() => {
    if (numPages > 0) {
      renderPage(pageNum, zoom);
    }
  }, [pageNum, zoom, numPages, renderPage]);

  useEffect(() => {
    const onResize = () => {
      if (numPages > 0) renderPage(pageNum, zoom);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [pageNum, zoom, numPages, renderPage]);

  const goPrev = useCallback(() => {
    setPageNum((p) => Math.max(1, p - 1));
  }, []);

  const goNext = useCallback(() => {
    setPageNum((p) => (numPages > 0 ? Math.min(numPages, p + 1) : p));
  }, [numPages]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goPrev, goNext]);

  return (
    <div className="space-y-3">
      {/* Top Kindle Toolbar */}
      <div className="bg-white rounded-2xl border border-[#e7dfd3] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={pageNum <= 1}
            onClick={goPrev}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#faf6ef] border border-[#e7dfd3] text-xs sm:text-sm font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer hover:border-[#c2410c]"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{isHi ? "पिछला" : "Prev"}</span>
          </button>
          <span className="px-3 py-1.5 rounded-xl bg-[#1e1b18] text-white text-xs sm:text-sm font-bold">
            {isHi
              ? `पृष्ठ ${pageNum} / ${numPages || "-"}`
              : `Page ${pageNum} / ${numPages || "-"}`}
          </span>
          <button
            type="button"
            disabled={numPages === 0 || pageNum >= numPages}
            onClick={goNext}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#faf6ef] border border-[#e7dfd3] text-xs sm:text-sm font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer hover:border-[#c2410c]"
          >
            <span>{isHi ? "अगला" : "Next"}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))}
            aria-label="Zoom out"
            className="p-2 rounded-xl bg-[#faf6ef] border border-[#e7dfd3] hover:border-[#c2410c] cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold text-[#5c5346] min-w-[44px] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2, +(z + 0.15).toFixed(2)))}
            aria-label="Zoom in"
            className="p-2 rounded-xl bg-[#faf6ef] border border-[#e7dfd3] hover:border-[#c2410c] cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <a
            href={pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#c2410c] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 hover:bg-[#9a3412]"
          >
            <span>{isHi ? "PDF खोलें" : "Open PDF"}</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>

      {/* Kindle Single-Page Stage (No Scroll, Tap/Swipe/Arrow Keys) */}
      <div
        ref={containerRef}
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
        className="relative bg-[#efe7da] rounded-3xl border border-[#e7dfd3] p-3 sm:p-5 flex items-center justify-center min-h-[72vh] select-none overflow-hidden"
      >
        {loading && (
          <div className="text-sm font-bold text-[#5c5346]">
            {isHi ? "किताब खुल रही है..." : `Loading ${title}...`}
          </div>
        )}
        {error && (
          <div className="text-center space-y-3">
            <p className="text-sm font-medium text-red-700">{error}</p>
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#c2410c] text-white font-bold text-sm"
            >
              <span>{isHi ? "PDF खोलें" : "Open PDF"}</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        )}

        {!loading && !error && (
          <>
            <button
              type="button"
              disabled={pageNum <= 1}
              onClick={goPrev}
              aria-label="Previous page"
              className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 border border-[#e7dfd3] shadow-md items-center justify-center text-[#1e1b18] hover:border-[#c2410c] disabled:opacity-25 cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <canvas
              ref={canvasRef}
              className="rounded-xl shadow-lg bg-white max-w-full"
            />

            <button
              type="button"
              disabled={pageNum >= numPages}
              onClick={goNext}
              aria-label="Next page"
              className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 border border-[#e7dfd3] shadow-md items-center justify-center text-[#1e1b18] hover:border-[#c2410c] disabled:opacity-25 cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
