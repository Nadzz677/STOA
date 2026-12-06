import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Search, X } from "lucide-react";
import type { WorkCardDto } from "../types/api";
import { WorkCoverIllustration } from "./ClassicalArtwork";

interface AllCanonicalWorksPageProps {
  open: boolean;
  previewMode?: boolean;
  works: WorkCardDto[];
  completedWorkIds?: Set<number>;
  categories: string[];
  initialCategory?: string;
  initialQuery?: string;
  onClose: () => void;
  onOpenWork: (workSlug: string) => void;
}

export const AllCanonicalWorksPage: React.FC<AllCanonicalWorksPageProps> = ({
  open,
  previewMode = false,
  works,
  completedWorkIds,
  categories,
  initialCategory = "ALL",
  initialQuery = "",
  onClose,
  onOpenWork,
}) => {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setSelectedCategory(initialCategory || "ALL");
      setSearchQuery(initialQuery || "");
      if (scrollRef.current) {
        scrollRef.current.scrollTop = 0;
      }
    }
  }, [open, initialCategory, initialQuery]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const filteredWorks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return works.filter((w) => {
      const catMatch =
        selectedCategory === "ALL" ||
        w.category.toUpperCase() === selectedCategory.toUpperCase();
      if (!catMatch) return false;
      if (!q) return true;
      return (
        w.title.toLowerCase().includes(q) ||
        w.philosopherName.toLowerCase().includes(q) ||
        w.synopsis.toLowerCase().includes(q) ||
        w.category.toLowerCase().includes(q)
      );
    });
  }, [works, selectedCategory, searchQuery]);

  if (!open) return null;

  return (
    <div
      ref={scrollRef}
      className={`fixed right-0 bottom-0 left-0 z-40 overflow-y-auto overscroll-contain bg-parchment text-ink ${
        previewMode ? "top-12" : "top-0"
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="All Canonical Works"
    >
      {/* Full-Screen Sticky Header */}
      <header
        className={`sticky top-0 z-20 border-b border-stone-border bg-parchment/95 px-4 pb-3 backdrop-blur-sm ${
          previewMode ? "pt-3" : "pt-[max(env(safe-area-inset-top),2.25rem)] sm:pt-3"
        }`}
      >
        <div className="mx-auto flex max-w-md items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-stone-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink-secondary transition hover:border-bronze hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>

          <h1 className="truncate font-serif text-lg font-medium tracking-[0.03em] text-ink">
            Canonical Works
          </h1>

          <span className="shrink-0 rounded-full bg-stone-recessed px-2.5 py-1 text-[10px] font-bold tracking-[0.06em] text-bronze uppercase">
            {filteredWorks.length} Works
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-md space-y-4 px-4 pt-5 pb-16">
        <div>
          <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
            <BookOpen className="h-3.5 w-3.5" />
            COMPLETE ARCHIVE
          </div>
          <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
            Browse every canonical treatise, letter collection, and fragment across the Stoic tradition.
          </p>
        </div>

        {/* Instant Search */}
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-muted" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter works by title, sage, or theme..."
            className="w-full rounded-xl border border-stone-border bg-surface py-2.5 pr-9 pl-10 text-sm text-ink placeholder:text-ink-muted focus:border-bronze focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear filter"
              className="absolute right-2.5 rounded-full p-1 text-ink-muted hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Theme Filter Chips */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold tracking-[0.06em] uppercase transition ${
                  active
                    ? "border-ink bg-ink text-surface"
                    : "border-stone-border bg-surface text-ink-secondary hover:border-bronze/50"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Full 2-Column Works Grid */}
        {filteredWorks.length === 0 ? (
          <div className="rounded-2xl border border-stone-border bg-surface p-6 text-center text-sm text-ink-muted">
            No canonical works matched your filter.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filteredWorks.map((work) => (
              <article
                key={work.id}
                className="flex flex-col justify-between rounded-2xl border border-stone-border bg-surface p-3 shadow-[0_2px_8px_rgba(35,31,27,0.03)]"
              >
                <div>
                  <div className="relative">
                    <WorkCoverIllustration theme={work.coverTheme} />
                    <span className="absolute top-2 left-2 rounded-md bg-surface/95 px-2 py-0.5 text-[9px] font-bold tracking-[0.08em] text-ink uppercase shadow-2xs">
                      {work.workTypeBadge}
                    </span>
                    {completedWorkIds?.has(work.id) && (
                      <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 rounded-md bg-emerald-700/95 px-1.5 py-0.5 text-[9px] font-bold text-white shadow-2xs">
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        Done
                      </span>
                    )}
                  </div>
                  <div className="mt-2.5 text-[9px] font-bold tracking-[0.1em] text-bronze uppercase">
                    {work.philosopherName}
                  </div>
                  <h2 className="mt-0.5 font-serif text-[17px] leading-snug font-medium text-ink">
                    {work.title}
                  </h2>
                  <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-ink-muted">
                    {work.synopsis}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenWork(work.slug)}
                  className="mt-3 inline-flex items-center gap-1 text-[10px] font-bold tracking-[0.08em] text-bronze uppercase hover:text-bronze-hover"
                >
                  OPEN SCROLL
                  <ArrowRight className="h-3 w-3" />
                </button>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
