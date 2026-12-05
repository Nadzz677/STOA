import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  Check,
  Copy,
  Image,
  Search,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import type { QuoteDto, QuotesResponseDto } from "../types/api";

interface QuotesScreenProps {
  data: QuotesResponseDto;
  selectedPhilosopher: string;
  selectedTag: string;
  savedOnly: boolean;
  searchQuery: string;
  onSelectPhilosopher: (slug: string) => void;
  onSelectTag: (slug: string) => void;
  onToggleSavedOnly: () => void;
  onChangeSearch: (q: string) => void;
  onToggleBookmark: (quoteId: number) => Promise<void>;
  onOpenWallpaper: (quote: QuoteDto) => void;
}

export const QuotesScreen: React.FC<QuotesScreenProps> = ({
  data,
  selectedPhilosopher,
  selectedTag,
  savedOnly,
  searchQuery,
  onSelectPhilosopher,
  onSelectTag,
  onToggleSavedOnly,
  onChangeSearch,
  onToggleBookmark,
  onOpenWallpaper,
}) => {
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const hasActiveFilter = selectedPhilosopher !== "all" || selectedTag !== "";

  const handleCopy = async (quote: QuoteDto) => {
    const text = `“${quote.body}” — ${quote.philosopherName}`;
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand("copy");
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      setCopiedId(quote.id);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedId(null);
        copyTimerRef.current = null;
      }, 1600);
    }
  };

  const displayedQuotes = useMemo(() => {
    if (shuffleSeed === 0) return data.quotes;
    return [...data.quotes].sort((a, b) => {
      const scoreA = (a.id * 2654435761 + shuffleSeed * 1597334677) % 1009;
      const scoreB = (b.id * 2654435761 + shuffleSeed * 1597334677) % 1009;
      return scoreA - scoreB;
    });
  }, [data.quotes, shuffleSeed]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <section>
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
            COMPENDIUM OF WISDOM
          </span>
        </div>
        <h1 className="mt-1 font-serif text-[32px] leading-tight font-medium text-ink">
          Quotes Explorer
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Timeless insights categorized by discipline, virtue, and philosopher.
        </p>
      </section>

      {/* Search, Filter Drawer & Saved/Shuffle Bar */}
      <section className="space-y-3">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-muted" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="Search by keyword, concept, or phrase..."
            className="w-full rounded-xl border border-stone-border bg-surface py-2.5 pr-12 pl-10 text-sm text-ink placeholder:text-ink-muted focus:border-bronze focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setFiltersOpen((prev) => !prev)}
            aria-label="Toggle quote filters"
            aria-expanded={filtersOpen}
            className={`absolute right-2 flex h-8 w-8 items-center justify-center rounded-lg transition ${
              filtersOpen || hasActiveFilter
                ? "bg-terracotta-wash text-bronze"
                : "text-ink-muted hover:bg-stone-recessed hover:text-ink"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            {hasActiveFilter && (
              <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-bronze" />
            )}
          </button>
        </div>

        {filtersOpen && (
          <div className="space-y-3 rounded-2xl border border-stone-border bg-surface p-3.5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold tracking-[0.1em] text-ink-muted uppercase">
                Philosopher
              </span>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectPhilosopher("all");
                    onSelectTag("");
                  }}
                  className="text-[11px] font-semibold text-bronze"
                >
                  Reset All
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onSelectPhilosopher("all")}
                className={`rounded-full border px-3 py-1 text-[11px] font-bold tracking-[0.06em] uppercase transition ${
                  selectedPhilosopher === "all"
                    ? "border-ink bg-ink text-surface"
                    : "border-stone-border bg-parchment text-ink-secondary"
                }`}
              >
                ALL
              </button>
              {data.philosophers.map((p) => {
                const active = selectedPhilosopher === p.slug;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectPhilosopher(p.slug)}
                    className={`rounded-full border px-3 py-1 text-[11px] font-bold tracking-[0.06em] uppercase transition ${
                      active
                        ? "border-ink bg-ink text-surface"
                        : "border-stone-border bg-parchment text-ink-secondary hover:border-bronze/50"
                    }`}
                  >
                    {p.shortName}
                  </button>
                );
              })}
            </div>

            <div className="border-t border-stone-border/70 pt-2.5">
              <div className="mb-1.5 text-[10px] font-bold tracking-[0.1em] text-ink-muted uppercase">
                Tags
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => onSelectTag("")}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    selectedTag === ""
                      ? "bg-bronze text-surface"
                      : "bg-stone-recessed text-ink-secondary"
                  }`}
                >
                  All Tags
                </button>
                {data.tags.map((tag) => (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => onSelectTag(selectedTag === tag.slug ? "" : tag.slug)}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                      selectedTag === tag.slug
                        ? "bg-bronze text-surface"
                        : "bg-stone-recessed text-ink-secondary hover:text-ink"
                    }`}
                  >
                    #{tag.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Saved (Toggle) & Shuffle (Tap-Only) */}
        <div className="grid grid-cols-2 gap-2 rounded-xl border border-stone-border bg-surface p-1">
          <button
            type="button"
            onClick={onToggleSavedOnly}
            aria-pressed={savedOnly}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              savedOnly
                ? "bg-ink text-surface"
                : "text-ink-muted hover:bg-stone-recessed/70 hover:text-ink"
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${savedOnly ? "fill-current" : ""}`} />
            {savedOnly ? "Saved Only" : "Saved"}
          </button>

          <button
            type="button"
            onClick={() => setShuffleSeed((s) => s + 1)}
            className="flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold text-ink-secondary transition hover:bg-stone-recessed/70 hover:text-ink active:scale-[0.98]"
          >
            <Shuffle className="h-3.5 w-3.5 text-bronze" />
            Shuffle
          </button>
        </div>
      </section>

      {/* Lock Screen Series Promo */}
      <section className="flex items-center justify-between gap-3 rounded-2xl border border-terracotta-border bg-gradient-to-r from-terracotta-wash/80 to-stone-recessed p-4">
        <div>
          <div className="text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
            MEMENTO MORI SERIES
          </div>
          <h2 className="mt-0.5 font-serif text-xl font-medium text-ink">
            Export as Lock Screen
          </h2>
          <p className="mt-0.5 text-xs leading-snug text-ink-secondary">
            Save any quote as a custom wallpaper using the WALLPAPER button on each card.
          </p>
        </div>

        <button
          type="button"
          disabled={displayedQuotes.length === 0}
          onClick={() => displayedQuotes[0] && onOpenWallpaper(displayedQuotes[0])}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-ink px-3.5 py-2.5 text-xs font-semibold text-surface transition hover:bg-ink/90 disabled:opacity-45"
        >
          <Image className="h-3.5 w-3.5" />
          Craft
        </button>
      </section>

      {/* Quote Cards */}
      <section className="space-y-4">
        {displayedQuotes.length === 0 ? (
          <div className="rounded-2xl border border-stone-border bg-surface p-6 text-center text-sm text-ink-muted">
            No quotes matched the selected filters.
          </div>
        ) : (
          displayedQuotes.map((quote) => {
            const isSaved = quote.isBookmarked;
            const displayFavs = quote.favoritesCount;

            return (
              <article
                key={quote.id}
                className={`rounded-2xl border bg-surface p-5 shadow-[0_2px_10px_rgba(35,31,27,0.03)] ${
                  quote.isEditorsAxiom
                    ? "border-stone-border border-l-4 border-l-ink"
                    : "border-stone-border"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-recessed font-serif text-xs font-semibold text-bronze">
                      {quote.philosopherShortName.slice(0, 1)}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                        {quote.philosopherName}
                        {quote.isEditorsAxiom && (
                          <span className="text-[10px] font-bold tracking-[0.08em] text-bronze uppercase">
                            • EDITOR&apos;S AXIOM
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-semibold tracking-[0.08em] text-ink-muted uppercase">
                        {quote.citation}
                      </div>
                    </div>
                  </div>

                  {quote.isEditorsAxiom ? (
                    <Sparkles className="h-4 w-4 text-bronze" />
                  ) : (
                    <span className="rounded-full bg-stone-recessed px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
                      {displayFavs >= 1000
                        ? `${(displayFavs / 1000).toFixed(1)}k favorites`
                        : `${displayFavs} favorites`}
                    </span>
                  )}
                </div>

                <blockquote className="mt-4 font-serif text-[21px] leading-[1.35] text-ink">
                  “{quote.body}”
                </blockquote>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {quote.tags.map((tag) => (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => onSelectTag(selectedTag === tag.slug ? "" : tag.slug)}
                      className="rounded-md bg-stone-recessed px-2.5 py-1 text-[11px] font-semibold text-bronze transition hover:bg-terracotta-wash"
                    >
                      #{tag.name}
                    </button>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-stone-border/70 pt-3">
                  <div className="flex items-center gap-3 text-ink-secondary">
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(quote.id)}
                      aria-label="Save quote"
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition ${
                        isSaved
                          ? "bg-terracotta-wash text-bronze"
                          : "hover:bg-stone-recessed hover:text-ink"
                      }`}
                    >
                      <Bookmark className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
                      <span>{isSaved ? "Saved" : "Save"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(quote)}
                      aria-label="Copy quote"
                      className="rounded-lg p-1.5 hover:bg-stone-recessed hover:text-ink"
                    >
                      {copiedId === quote.id ? (
                        <Check className="h-4 w-4 text-emerald-700" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenWallpaper(quote)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-border bg-stone-recessed/70 px-3 py-1.5 text-[10px] font-bold tracking-[0.08em] text-ink uppercase transition hover:border-bronze"
                  >
                    <Image className="h-3.5 w-3.5 text-bronze" />
                    WALLPAPER
                  </button>
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
};
