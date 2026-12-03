import React, { useState } from "react";
import {
  Bookmark,
  Check,
  Copy,
  Heart,
  Image,
  Search,
  Share2,
  Shuffle,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { QuoteDto, QuotesResponseDto } from "../types/api";

interface QuotesScreenProps {
  data: QuotesResponseDto;
  selectedPhilosopher: string;
  selectedTag: string;
  mode: "trending" | "saved" | "virtues" | "shuffle";
  searchQuery: string;
  onSelectPhilosopher: (slug: string) => void;
  onSelectTag: (slug: string) => void;
  onSelectMode: (mode: "trending" | "saved" | "virtues" | "shuffle") => void;
  onChangeSearch: (q: string) => void;
  onToggleBookmark: (quoteId: number) => Promise<void>;
  onOpenWallpaper: (quote: QuoteDto) => void;
}

export const QuotesScreen: React.FC<QuotesScreenProps> = ({
  data,
  selectedPhilosopher,
  selectedTag,
  mode,
  searchQuery,
  onSelectPhilosopher,
  onSelectTag,
  onSelectMode,
  onChangeSearch,
  onToggleBookmark,
  onOpenWallpaper,
}) => {
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const handleCopy = async (quote: QuoteDto) => {
    try {
      await navigator.clipboard.writeText(`“${quote.body}” — ${quote.philosopherName}`);
    } catch {
      // Ignore restricted clipboard environments
    }
    setCopiedId(quote.id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const displayedQuotes =
    mode === "shuffle"
      ? [...data.quotes].sort((a, b) => ((a.id * 7) % 11) - ((b.id * 7) % 11))
      : data.quotes;

  return (
    <div className="space-y-5">
      {/* Header */}
      <section>
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
            COMPENDIUM OF WISDOM
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-terracotta-wash px-2.5 py-0.5 text-[11px] font-semibold text-bronze">
            <span className="h-1.5 w-1.5 rounded-full bg-bronze" />
            {data.totalContemplations.toLocaleString()} Contemplations
          </span>
        </div>
        <h1 className="mt-1 font-serif text-[32px] leading-tight font-medium text-ink">
          Quotes Explorer
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Timeless insights categorized by discipline, virtue, and philosopher.
        </p>
      </section>

      {/* Search & Filters */}
      <section className="space-y-3">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-muted" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="Search by keyword, concept, or phrase..."
            className="w-full rounded-xl border border-stone-border bg-surface py-2.5 pr-4 pl-10 text-sm text-ink placeholder:text-ink-muted focus:border-bronze focus:outline-none"
          />
        </div>

        {/* Philosopher chips */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => onSelectPhilosopher("all")}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[11px] font-bold tracking-[0.06em] uppercase transition ${
              selectedPhilosopher === "all"
                ? "border-ink bg-ink text-surface"
                : "border-stone-border bg-surface text-ink-secondary"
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
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[11px] font-bold tracking-[0.06em] uppercase transition ${
                  active
                    ? "border-ink bg-ink text-surface"
                    : "border-stone-border bg-surface text-ink-secondary hover:border-bronze/50"
                }`}
              >
                {p.shortName}
              </button>
            );
          })}
        </div>

        {/* Mode Tabs */}
        <div className="flex items-center justify-between gap-1 rounded-xl border border-stone-border bg-surface p-1">
          {[
            { key: "trending" as const, label: "Trending", icon: TrendingUp },
            { key: "saved" as const, label: "Saved", icon: Heart },
            { key: "virtues" as const, label: "Virtues", icon: Sparkles },
            { key: "shuffle" as const, label: "Shuffle", icon: Shuffle },
          ].map(({ key, label, icon: Icon }) => {
            const active = mode === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectMode(key)}
                className={`flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                  active ? "bg-stone-recessed text-ink" : "text-ink-muted hover:text-ink"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </div>

        {mode === "virtues" && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => onSelectTag("")}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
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
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  selectedTag === tag.slug
                    ? "bg-bronze text-surface"
                    : "bg-stone-recessed text-ink-secondary hover:text-ink"
                }`}
              >
                #{tag.name}
              </button>
            ))}
          </div>
        )}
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
          <p className="mt-0.5 text-xs text-ink-secondary">
            Set daily axioms straight to your lock screen canvas.
          </p>
        </div>

        <button
          type="button"
          onClick={() => displayedQuotes[0] && onOpenWallpaper(displayedQuotes[0])}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-ink px-3.5 py-2.5 text-xs font-semibold text-surface transition hover:bg-ink/90"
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
                      aria-label="Favorite quote"
                      className={`transition ${isSaved ? "text-bronze" : "hover:text-ink"}`}
                    >
                      <Heart className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(quote)}
                      aria-label="Copy quote"
                      className="hover:text-ink"
                    >
                      {copiedId === quote.id ? (
                        <Check className="h-4 w-4 text-emerald-700" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(quote.id)}
                      aria-label="Bookmark quote"
                      className={`transition ${isSaved ? "text-bronze" : "hover:text-ink"}`}
                    >
                      <Bookmark className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
                    </button>
                  </div>

                  {quote.id === 2 ? (
                    <button
                      type="button"
                      onClick={() => onOpenWallpaper(quote)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-border bg-stone-recessed/70 px-3 py-1 text-[10px] font-bold tracking-[0.08em] text-ink uppercase hover:border-bronze"
                    >
                      <Image className="h-3.5 w-3.5 text-bronze" />
                      WALLPAPER
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpenWallpaper(quote)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted hover:text-ink"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      {quote.sourceSubtitle ?? quote.citation}
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
};
