"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Calendar, Clock, User } from "lucide-react";
import {
  formatBlogDate,
  type BlogPost,
} from "@/data/blogPosts";
import { useUiLang } from "@/components/LanguageContext";
import { BlogAudioPlayer } from "@/components/BlogAudioPlayer";

interface BlogArticleViewProps {
  post: BlogPost;
  related: BlogPost[];
}

export function BlogArticleView({ post, related }: BlogArticleViewProps) {
  const { uiLang } = useUiLang();
  const isHi = uiLang === "hi";
  const [viewMode, setViewMode] = useState<"auto" | "both">("auto");

  const showHi = viewMode === "both" || isHi;
  const showEn = viewMode === "both" || !isHi;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Back Link & Language Mode */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 text-sm font-bold text-[#c2410c] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isHi ? "सभी लेख देखें" : "Back to all articles"}</span>
        </Link>

        <button
          type="button"
          onClick={() => setViewMode((m) => (m === "auto" ? "both" : "auto"))}
          className="px-3.5 py-1.5 rounded-xl bg-white border border-[#e7dfd3] hover:border-[#c2410c] text-xs font-bold text-[#1e1b18] cursor-pointer transition"
        >
          {viewMode === "both"
            ? isHi
              ? "केवल चुनी भाषा दिखाएँ"
              : "Show Selected Language"
            : isHi
            ? "हिंदी + English दोनों पढ़ें"
            : "Read Hindi + English Together"}
        </button>
      </div>

      {/* Main Readable Article Card */}
      <article className="bg-white rounded-3xl border border-[#e7dfd3] overflow-hidden shadow-xs">
        {/* Article Thumbnail Hero */}
        <div
          className={`w-full h-56 sm:h-72 overflow-hidden border-b border-[#f2ece1] ${
            post.thumbnailFit === "contain"
              ? "bg-[#faf6ef] flex items-center justify-center p-6"
              : "bg-[#1e1510]"
          }`}
        >
          <img
            src={post.thumbnail}
            alt={isHi ? post.titleHi : post.titleEn}
            className={
              post.thumbnailFit === "contain"
                ? "h-full w-auto max-w-full object-contain mix-blend-multiply"
                : "w-full h-full object-cover"
            }
          />
        </div>

        <div className="p-6 sm:p-10 space-y-6">
          {/* Category & Title */}
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#faf6ef] border border-[#e7dfd3] text-[#c2410c] text-xs font-bold">
              <span>{post.emoji}</span>
              <span>{isHi ? post.categoryHi : post.categoryEn}</span>
            </span>

            {showHi && (
              <h1 className="text-2xl sm:text-3xl font-bold text-[#1e1b18] leading-snug">
                {post.titleHi}
              </h1>
            )}
            {showEn && (
              <h1
                className={`font-bold leading-snug ${
                  showHi
                    ? "text-lg sm:text-xl text-[#5c5346]"
                    : "text-2xl sm:text-3xl text-[#1e1b18]"
                }`}
              >
                {post.titleEn}
              </h1>
            )}

            {/* Author, Publication Date & Read Time */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 text-xs sm:text-sm text-[#5c5346] border-t border-[#f2ece1]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#1e1b18]">
                <User className="w-4 h-4 text-[#c2410c]" />
                {isHi ? post.authorHi : post.authorEn}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#c2410c]" />
                <time dateTime={post.publishedDate}>
                  {formatBlogDate(post.publishedDate, isHi)}
                </time>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#c2410c]" />
                {isHi
                  ? `${post.readMinutes} मिनट पठन`
                  : `${post.readMinutes} min read`}
              </span>
            </div>
          </div>

          {/* Prominent Audio Playback Controls */}
          <BlogAudioPlayer
            titleHi={post.titleHi}
            titleEn={post.titleEn}
            bodyHi={post.bodyHi}
            bodyEn={post.bodyEn}
            defaultLang={isHi ? "hi" : "en"}
          />

          {/* Summary Lead */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#faf6ef] border-l-4 border-[#c2410c] space-y-2">
            {showHi && (
              <p className="text-base sm:text-lg font-medium text-[#1e1b18] leading-relaxed">
                {post.summaryHi}
              </p>
            )}
            {showEn && (
              <p
                className={`leading-relaxed ${
                  showHi
                    ? "text-sm sm:text-base text-[#5c5346]"
                    : "text-base sm:text-lg font-medium text-[#1e1b18]"
                }`}
              >
                {post.summaryEn}
              </p>
            )}
          </div>

          {/* Readable Article Body */}
          {showHi && (
            <div className="space-y-4 text-[#231f1b] text-base sm:text-lg leading-[1.9]">
              {post.bodyHi.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          )}

          {showHi && showEn && <hr className="border-[#e7dfd3]" />}

          {showEn && (
            <div className="space-y-4 text-[#2f2924] text-base sm:text-[17px] leading-[1.85]">
              {post.bodyEn.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          )}
        </div>
      </article>

      {/* Related Articles */}
      {related.length > 0 && (
        <section className="space-y-4 pt-2">
          <h2 className="text-xl font-bold text-[#1e1b18]">
            {isHi ? "संबंधित लेख" : "Related Articles"}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {related.map((item) => (
              <Link
                key={item.slug}
                href={`/blog/${item.slug}`}
                className="group bg-white rounded-2xl border border-[#e7dfd3] hover:border-[#c2410c] overflow-hidden shadow-xs hover:shadow-md transition flex flex-col"
              >
                <div
                  className={`h-32 w-full overflow-hidden border-b border-[#f2ece1] ${
                    item.thumbnailFit === "contain"
                      ? "bg-[#faf6ef] flex items-center justify-center p-3"
                      : "bg-[#1e1510]"
                  }`}
                >
                  <img
                    src={item.thumbnail}
                    alt={isHi ? item.titleHi : item.titleEn}
                    className={
                      item.thumbnailFit === "contain"
                        ? "h-full w-auto object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-200"
                        : "w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    }
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-[#c2410c]">
                      {isHi ? item.categoryHi : item.categoryEn}
                    </span>
                    <h3 className="text-sm font-bold text-[#1e1b18] group-hover:text-[#c2410c] line-clamp-2 leading-snug">
                      {isHi ? item.titleHi : item.titleEn}
                    </h3>
                  </div>
                  <div className="text-[11px] text-[#5c5346] flex items-center justify-between pt-2 border-t border-[#f2ece1]">
                    <span>{formatBlogDate(item.publishedDate, isHi)}</span>
                    <span>
                      {isHi
                        ? `${item.readMinutes} मिनट`
                        : `${item.readMinutes} min`}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
