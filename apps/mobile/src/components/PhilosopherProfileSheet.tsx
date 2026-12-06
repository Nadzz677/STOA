import React, { useEffect } from "react";
import { ArrowRight, BookOpen, Bookmark, Quote, ScrollText, X } from "lucide-react";
import type { PassageDetailDto, PhilosopherDetailResponseDto } from "../types/api";
import { PhilosopherAvatar } from "./PhilosopherAvatar";

interface PhilosopherProfileSheetProps {
  detail: PhilosopherDetailResponseDto | null;
  onClose: () => void;
  onOpenWork: (workSlug: string) => void;
  onOpenPassage: (passage: PassageDetailDto) => void;
  onNavigateQuotes: (philosopherSlug: string) => void;
  onToggleBookmark: (quoteId: number) => Promise<void>;
}

export const PhilosopherProfileSheet: React.FC<PhilosopherProfileSheetProps> = ({
  detail,
  onClose,
  onOpenWork,
  onOpenPassage,
  onNavigateQuotes,
  onToggleBookmark,
}) => {
  useEffect(() => {
    if (!detail) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [detail, onClose]);

  if (!detail) return null;

  const { philosopher, works, passages, quotes } = detail;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sage-profile-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-stone-border bg-parchment shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="border-b border-stone-border bg-parchment px-6 pt-5 pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5">
              <PhilosopherAvatar
                slug={philosopher.slug}
                name={philosopher.name}
                className="h-14 w-14 shrink-0 rounded-2xl border border-stone-border"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-terracotta-wash px-2.5 py-0.5 text-[9px] font-bold tracking-[0.08em] text-bronze uppercase">
                    {philosopher.roleEpithet}
                  </span>
                  <span className="text-[10px] font-semibold tracking-[0.08em] text-ink-muted uppercase">
                    {philosopher.eraLabel}
                  </span>
                </div>
                <h2
                  id="sage-profile-title"
                  className="mt-1 font-serif text-2xl leading-tight font-medium text-ink"
                >
                  {philosopher.name}
                </h2>
                <p className="text-xs text-ink-muted">
                  {philosopher.originCity ? `${philosopher.originCity} · ` : ""}
                  {philosopher.lifespan}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close philosopher profile"
              className="rounded-full border border-stone-border bg-surface p-2 text-ink-secondary hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-6 py-5">
          {philosopher.spotlightQuote && (
            <div className="rounded-2xl border border-stone-border bg-surface p-4">
              <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
                <Quote className="h-3 w-3" />
                GUIDING MAXIM
              </div>
              <p className="mt-1.5 font-serif text-lg leading-snug italic text-ink">
                “{philosopher.spotlightQuote}”
              </p>
              {philosopher.spotlightQuoteRef && (
                <div className="mt-1.5 text-right text-[11px] text-ink-muted">
                  {philosopher.spotlightQuoteRef}
                </div>
              )}
            </div>
          )}

          <div className="space-y-3">
            <div>
              <div className="text-[10px] font-bold tracking-[0.12em] text-ink-muted uppercase">
                BIOGRAPHY
              </div>
              <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
                {philosopher.bio}
              </p>
            </div>

            <div>
              <div className="text-[10px] font-bold tracking-[0.12em] text-ink-muted uppercase">
                CORE PHILOSOPHICAL FOCUS
              </div>
              <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
                {philosopher.coreFocus}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { value: philosopher.booksDisplayCount, label: "BOOKS" },
              { value: philosopher.passagesDisplayCount, label: "PASSAGES" },
              { value: philosopher.quotesDisplayCount, label: "QUOTES" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-stone-border bg-surface py-2.5 text-center"
              >
                <div className="font-serif text-lg font-medium text-ink">{stat.value}</div>
                <div className="text-[9px] font-bold tracking-[0.1em] text-ink-muted uppercase">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          {/* Works */}
          {works.length > 0 && (
            <div>
              <div className="mb-2.5 flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
                <BookOpen className="h-3.5 w-3.5" />
                WRITINGS &amp; TEXTS
              </div>
              <div className="space-y-2.5">
                {works.map((work) => (
                  <button
                    key={work.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenWork(work.slug);
                    }}
                    className="flex w-full items-center justify-between rounded-2xl border border-stone-border bg-surface p-3.5 text-left transition hover:border-bronze"
                  >
                    <div className="min-w-0 pr-3">
                      <div className="flex items-center gap-2">
                        <span className="font-serif text-lg font-medium text-ink">
                          {work.title}
                        </span>
                        <span className="rounded-md bg-stone-recessed px-2 py-0.5 text-[9px] font-bold tracking-[0.06em] text-bronze uppercase">
                          {work.workTypeBadge}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-ink-muted">
                        {work.synopsis}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-bronze" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Direct Passages Preview */}
          {passages.length > 0 && (
            <div>
              <div className="mb-2.5 flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
                <ScrollText className="h-3.5 w-3.5" />
                SELECTED PASSAGES ({passages.length})
              </div>
              <div className="space-y-2">
                {passages.slice(0, 3).map((passage) => (
                  <button
                    key={passage.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenPassage(passage);
                    }}
                    className="w-full rounded-xl border border-stone-border bg-surface p-3 text-left transition hover:border-bronze"
                  >
                    <div className="text-[10px] font-semibold tracking-[0.08em] text-bronze uppercase">
                      {passage.sectionRef}
                    </div>
                    <div className="mt-0.5 font-serif text-base font-medium text-ink">
                      {passage.title}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quotes */}
          {quotes.length > 0 && (
            <div>
              <div className="mb-2.5 text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
                NOTABLE SAYINGS
              </div>
              <div className="space-y-2.5">
                {quotes.map((quote) => (
                  <div
                    key={quote.id}
                    className="rounded-2xl border border-stone-border bg-surface p-3.5"
                  >
                    <p className="font-serif text-[16px] leading-snug text-ink">
                      “{quote.body}”
                    </p>
                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-ink-muted">
                      <span>{quote.citation}</span>
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(quote.id)}
                        aria-label={quote.isBookmarked ? "Remove saved quote" : "Save quote"}
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold transition ${
                          quote.isBookmarked
                            ? "bg-terracotta-wash text-bronze"
                            : "hover:bg-stone-recessed"
                        }`}
                      >
                        <Bookmark
                          className={`h-3.5 w-3.5 ${quote.isBookmarked ? "fill-current" : ""}`}
                        />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-stone-border bg-surface px-6 py-4">
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigateQuotes(philosopher.slug);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-ink py-3 text-sm font-semibold text-surface transition hover:bg-ink/90"
          >
            Explore All {philosopher.shortName} Quotes
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
