import React, { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  HeartHandshake,
  Scale,
  ScrollText,
  Search,
  SlidersHorizontal,
  Sparkles,
  Sun,
} from "lucide-react";
import type { LibraryResponseDto } from "../types/api";
import { WorkCoverIllustration } from "../components/ClassicalArtwork";

interface LibraryScreenProps {
  data: LibraryResponseDto;
  totalCanonicalCount?: number;
  selectedCategory: string;
  searchQuery: string;
  onSelectCategory: (cat: string) => void;
  onChangeSearch: (q: string) => void;
  onOpenWork: (workSlug: string, currentPassageId?: number) => void;
  onOpenAllWorks: () => void;
  onOpenCompletedWorks: () => void;
  onOpenAnthology: (anthologySlug: string) => void;
  onDrawRandom: () => void;
}

const ANTHOLOGY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "heart-hand": HeartHandshake,
  sun: Sun,
  scale: Scale,
  scroll: ScrollText,
};

export const LibraryScreen: React.FC<LibraryScreenProps> = ({
  data,
  totalCanonicalCount,
  selectedCategory,
  searchQuery,
  onSelectCategory,
  onChangeSearch,
  onOpenWork,
  onOpenAllWorks,
  onOpenCompletedWorks,
  onOpenAnthology,
  onDrawRandom,
}) => {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const hasActiveFilter = selectedCategory !== "ALL";
  const featuredCanonicalWorks = data.canonicalWorks.slice(0, 4);
  const fullWorkCount = Math.max(data.canonicalWorks.length, totalCanonicalCount ?? 0);
  const completedWorks = data.completedWorks ?? [];
  const completedIds = new Set(completedWorks.map((w) => w.id));

  return (
    <div className="space-y-6">
      {/* Header */}
      <section>
        <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
          <BookOpen className="h-3.5 w-3.5" />
          CANONICAL ARCHIVE
        </div>
        <h1 className="mt-1 font-serif text-[32px] leading-tight font-medium text-ink">
          Classical Texts &amp; Passages
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
          Ancient wisdom structured for contemporary clarity and mindful daily inquiry.
        </p>
      </section>

      {/* Search & Category Chips */}
      <section className="space-y-3">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-muted" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="Search passages, themes, or books..."
            className="w-full rounded-xl border border-stone-border bg-surface py-2.5 pr-12 pl-10 text-sm text-ink placeholder:text-ink-muted focus:border-bronze focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setFiltersOpen((prev) => !prev)}
            aria-label="Toggle category filters"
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
          <div className="rounded-2xl border border-stone-border bg-surface p-3 shadow-xs">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-bold tracking-[0.1em] text-ink-muted uppercase">
                Filter by Theme
              </span>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={() => onSelectCategory("ALL")}
                  className="text-[11px] font-semibold text-bronze"
                >
                  Reset
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {data.categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => onSelectCategory(cat)}
                    className={`rounded-full border px-3 py-1 text-[11px] font-bold tracking-[0.06em] uppercase transition ${
                      active
                        ? "border-ink bg-ink text-surface"
                        : "border-stone-border bg-parchment text-ink-secondary hover:border-bronze/50"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Active Reading Progress (In-Progress only; completed works appear in Completed Works below) */}
      {data.activeProgress && data.activeProgress.status !== "COMPLETED" && (
        <section className="rounded-2xl border border-stone-border bg-surface p-5 shadow-[0_2px_10px_rgba(35,31,27,0.03)]">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-ink-secondary uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-bronze" />
              IN PROGRESS
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-stone-recessed px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
              Active Scroll
            </span>
          </div>

          <div className="mt-3 text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
            {data.activeProgress.philosopherName}
          </div>
          <h2 className="mt-0.5 font-serif text-2xl font-medium text-ink">
            {data.activeProgress.workTitle}
          </h2>
          <p className="font-serif text-xs italic text-ink-muted">
            {data.activeProgress.sectionRef}
          </p>

          <div className="mt-3.5 rounded-xl bg-stone-recessed/70 p-3.5 font-serif text-sm leading-relaxed italic text-ink-secondary">
            {data.activeProgress.excerpt}
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-ink-muted">Reading progress</span>
              <span className="font-semibold text-ink">
                {data.activeProgress.progressPercent}%
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-recessed">
              <div
                className="h-full rounded-full bg-ink transition-all duration-300"
                style={{ width: `${data.activeProgress.progressPercent}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              onOpenWork(
                data.activeProgress!.workSlug,
                data.activeProgress!.currentPassageId
              )
            }
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-ink py-3 text-sm font-semibold text-surface transition hover:bg-ink/90"
          >
            Open Full Work
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      )}

      {/* Canonical Works 2x2 Grid (Strictly 4 Featured; SEE ALL opens dedicated page) */}
      <section>
        <div className="mb-3 flex items-end justify-between">
          <div>
            <div className="flex items-baseline gap-2">
              <h2 className="font-serif text-2xl font-medium text-ink">Canonical Works</h2>
              <span className="text-[10px] font-bold tracking-[0.08em] text-ink-muted uppercase">
                {fullWorkCount} WORKS
              </span>
            </div>
            <p className="text-xs text-ink-muted">The pillars of Roman &amp; Greek Stoicism</p>
          </div>
          <button
            type="button"
            onClick={onOpenAllWorks}
            className="inline-flex items-center gap-1 rounded-full border border-bronze/35 bg-terracotta-wash px-3 py-1 text-[10px] font-bold tracking-[0.1em] text-bronze uppercase transition hover:bg-bronze hover:text-surface"
          >
            SEE ALL
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        {data.canonicalWorks.length === 0 ? (
          <div className="rounded-2xl border border-stone-border bg-surface p-6 text-center text-sm text-ink-muted">
            No canonical works matched the selected theme or search query.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {featuredCanonicalWorks.map((work) => (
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
                    {completedIds.has(work.id) && (
                      <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 rounded-md bg-emerald-700/95 px-1.5 py-0.5 text-[9px] font-bold text-white shadow-2xs">
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        Done
                      </span>
                    )}
                  </div>
                  <div className="mt-2.5 text-[9px] font-bold tracking-[0.1em] text-bronze uppercase">
                    {work.philosopherName}
                  </div>
                  <h3 className="mt-0.5 font-serif text-[17px] leading-snug font-medium text-ink">
                    {work.title}
                  </h3>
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
      </section>

      {/* Completed Works Section */}
      <section>
        <div className="mb-3 flex items-end justify-between">
          <div>
            <div className="flex items-baseline gap-2">
              <h2 className="font-serif text-2xl font-medium text-ink">Completed Works</h2>
              <span className="text-[10px] font-bold tracking-[0.08em] text-emerald-700 uppercase">
                {completedWorks.length} DONE
              </span>
            </div>
            <p className="text-xs text-ink-muted">Canonical texts you have finished reading</p>
          </div>
          {completedWorks.length > 0 && (
            <button
              type="button"
              onClick={onOpenCompletedWorks}
              className="inline-flex items-center gap-1 rounded-full border border-emerald-700/25 bg-emerald-50 px-3 py-1 text-[10px] font-bold tracking-[0.1em] text-emerald-800 uppercase transition hover:bg-emerald-700 hover:text-white"
            >
              SEE ALL
              <ArrowRight className="h-3 w-3" />
            </button>
          )}
        </div>

        {completedWorks.length === 0 ? (
          <div className="flex items-center gap-3 rounded-2xl border border-stone-border bg-surface p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-stone-recessed text-bronze">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <p className="text-xs leading-relaxed text-ink-secondary">
              No completed works yet — finish reading any canonical work and tap{" "}
              <strong className="text-ink">Mark Reading Complete</strong> to collect it here.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {completedWorks.slice(0, 3).map((work) => (
              <button
                key={work.id}
                type="button"
                onClick={() => onOpenWork(work.slug)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-stone-border bg-surface p-3.5 text-left transition hover:border-bronze/60"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <CheckCircle2 className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[9px] font-bold tracking-[0.1em] text-bronze uppercase">
                      {work.philosopherName}
                    </div>
                    <div className="truncate font-serif text-base font-medium text-ink">
                      {work.title}
                    </div>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 uppercase">
                  Done
                  <ChevronRight className="h-3 w-3" />
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Thematic Anthologies */}
      <section>
        <div className="mb-3 flex items-end justify-between">
          <div>
            <h2 className="font-serif text-2xl font-medium text-ink">Thematic Anthologies</h2>
            <p className="text-xs text-ink-muted">Guided paths grouped by life challenges</p>
          </div>
          <span className="text-[10px] font-bold tracking-[0.1em] text-bronze uppercase">
            {data.anthologies.length} CURATIONS
          </span>
        </div>

        <div className="space-y-2.5">
          {data.anthologies.length === 0 ? (
            <div className="rounded-2xl border border-stone-border bg-surface p-5 text-center text-sm text-ink-muted">
              No anthologies matched your search query.
            </div>
          ) : (
            data.anthologies.map((anthology) => {
            const Icon = ANTHOLOGY_ICONS[anthology.iconKey] ?? Sparkles;
            return (
              <button
                key={anthology.id}
                type="button"
                onClick={() => onOpenAnthology(anthology.slug)}
                className="flex w-full items-center justify-between rounded-2xl border border-stone-border bg-surface p-3.5 text-left transition hover:border-bronze/50"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-terracotta-wash text-bronze">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-ink">{anthology.title}</div>
                    <div className="text-xs text-ink-muted">{anthology.subtitleMeta}</div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
              </button>
            );
          })
          )}
        </div>
      </section>

      {/* Random Fragment Drawer */}
      <section className="flex items-center justify-between gap-3 rounded-2xl border border-stone-border bg-stone-recessed/80 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-terracotta-wash text-bronze">
            <BookOpen className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
              RANDOM FRAGMENT
            </div>
            <p className="text-xs leading-snug text-ink-secondary">
              Let chance deliver your noon contemplation.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onDrawRandom}
          className="shrink-0 rounded-xl border border-stone-border bg-surface px-4 py-2 text-[11px] font-bold tracking-[0.08em] text-ink uppercase shadow-2xs transition hover:border-bronze"
        >
          DRAW
        </button>
      </section>
    </div>
  );
};
