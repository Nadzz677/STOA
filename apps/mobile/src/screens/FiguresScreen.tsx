import React from "react";
import { ArrowRight, BookOpen, Quote, ScrollText, Search } from "lucide-react";
import type { FiguresResponseDto } from "../types/api";
import { PhilosopherAvatar } from "../components/PhilosopherAvatar";

interface FiguresScreenProps {
  data: FiguresResponseDto;
  selectedEra: string;
  searchQuery: string;
  onSelectEra: (era: string) => void;
  onChangeSearch: (q: string) => void;
  onNavigateQuotes: (philosopherSlug: string) => void;
  onOpenProfile: (philosopherSlug: string) => void;
  onReadCanon: (philosopherSlug: string) => void;
}

const ERA_FILTERS = [
  { key: "ALL_ERAS", label: "ALL ERAS" },
  { key: "EARLY_STOA", label: "EARLY STOA (ATHENS)" },
  { key: "MIDDLE_STOA", label: "MIDDLE STOA" },
  { key: "LATE_ROMAN", label: "LATE ROMAN STOA" },
];

export const FiguresScreen: React.FC<FiguresScreenProps> = ({
  data,
  selectedEra,
  searchQuery,
  onSelectEra,
  onChangeSearch,
  onNavigateQuotes,
  onOpenProfile,
  onReadCanon,
}) => {
  const searchLower = searchQuery.trim().toLowerCase();
  const spotlightMatchesEra =
    selectedEra === "ALL_ERAS" ||
    data.spotlightSage?.era.toUpperCase() === selectedEra.toUpperCase();
  const spotlightMatchesSearch =
    !searchLower ||
    Boolean(
      data.spotlightSage &&
        (data.spotlightSage.name.toLowerCase().includes(searchLower) ||
          data.spotlightSage.coreFocus.toLowerCase().includes(searchLower) ||
          (data.spotlightSage.masterpieceTitle ?? "").toLowerCase().includes(searchLower))
    );
  const showSpotlight = Boolean(data.spotlightSage && spotlightMatchesEra && spotlightMatchesSearch);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section>
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold tracking-[0.14em] text-bronze uppercase">
            DIRECTORY OF SAGES
          </span>
        </div>
        <h1 className="mt-1 font-serif text-[32px] leading-tight font-medium text-ink">
          Stoic Philosophers
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          The minds, emperors, and teachers behind the Stoa.
        </p>
      </section>

      {/* Search & Era Chips */}
      <section className="space-y-3">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-ink-muted" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="Search philosophers, virtues, or works..."
            className="w-full rounded-xl border border-stone-border bg-surface py-2.5 pr-4 pl-10 text-sm text-ink placeholder:text-ink-muted focus:border-bronze focus:outline-none"
          />
        </div>

        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {ERA_FILTERS.map((era) => {
            const active = selectedEra === era.key;
            return (
              <button
                key={era.key}
                type="button"
                onClick={() => onSelectEra(era.key)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[11px] font-bold tracking-[0.06em] uppercase transition ${
                  active
                    ? "border-ink bg-ink text-surface"
                    : "border-stone-border bg-surface text-ink-secondary"
                }`}
              >
                {era.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Spotlight Sage Hero Card */}
      {showSpotlight && data.spotlightSage && (
        <section className="rounded-2xl border border-stone-border bg-surface p-5 shadow-[0_2px_10px_rgba(35,31,27,0.03)]">
          <div className="flex items-start gap-3.5">
            <PhilosopherAvatar
              slug={data.spotlightSage.slug}
              name={data.spotlightSage.name}
              className="h-16 w-16 shrink-0 rounded-2xl border border-stone-border"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
                  SPOTLIGHT SAGE
                </span>
                <span className="rounded-full bg-terracotta-wash px-2.5 py-0.5 text-[10px] font-semibold text-bronze">
                  {data.spotlightSage.eraLabel}
                </span>
              </div>
              <h2 className="mt-0.5 font-serif text-2xl leading-tight font-medium text-ink">
                {data.spotlightSage.name}
              </h2>
              <p className="text-xs text-ink-muted">
                {data.spotlightSage.roleEpithet} · {data.spotlightSage.lifespan}
              </p>
            </div>
          </div>

          {data.spotlightSage.spotlightQuote && (
            <div className="mt-4 rounded-xl bg-stone-recessed/70 p-4">
              <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
                <Quote className="h-3 w-3" />
                {data.spotlightSage.masterpieceTitle ?? "GUIDING MAXIM"}
              </div>
              <p className="mt-1 font-serif text-[16px] leading-snug italic text-ink">
                “{data.spotlightSage.spotlightQuote}”
              </p>
              <div className="mt-1.5 text-right text-[11px] text-ink-muted">
                {data.spotlightSage.spotlightQuoteRef}
              </div>
            </div>
          )}

          <div className="mt-4">
            <div className="text-[10px] font-bold tracking-[0.12em] text-ink-muted uppercase">
              CORE FOCUS
            </div>
            <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
              {data.spotlightSage.coreFocus}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              { value: data.spotlightSage.booksDisplayCount, label: "BOOKS" },
              { value: data.spotlightSage.passagesDisplayCount, label: "PASSAGES" },
              { value: data.spotlightSage.quotesDisplayCount, label: "QUOTES" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl bg-stone-recessed/70 py-2.5 text-center"
              >
                <div className="font-serif text-lg font-medium text-ink">{stat.value}</div>
                <div className="text-[9px] font-bold tracking-[0.1em] text-ink-muted uppercase">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onOpenProfile(data.spotlightSage!.slug)}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-ink py-3 text-sm font-semibold text-surface transition hover:bg-ink/90"
          >
            Explore Life &amp; Teachings
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      )}

      {/* Chronological Masters */}
      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <div className="flex items-baseline gap-2">
            <h2 className="font-serif text-2xl font-medium text-ink">The Masters</h2>
            <span className="text-[11px] text-ink-muted">
              ({data.masters.length} PHILOSOPHERS)
            </span>
          </div>
          <span className="text-[10px] font-bold tracking-[0.1em] text-bronze uppercase">
            CHRONOLOGICAL
          </span>
        </div>

        <div className="space-y-3.5">
          {data.masters.map((master) => (
            <article
              key={master.id}
              className="rounded-2xl border border-stone-border bg-surface p-4 shadow-[0_2px_8px_rgba(35,31,27,0.03)]"
            >
              <button
                type="button"
                onClick={() => onOpenProfile(master.slug)}
                className="flex w-full items-start gap-3 text-left"
              >
                <PhilosopherAvatar
                  slug={master.slug}
                  name={master.name}
                  className="h-12 w-12 shrink-0 rounded-xl border border-stone-border"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-terracotta-wash px-2 py-0.5 text-[9px] font-bold tracking-[0.08em] text-bronze uppercase">
                      {master.roleEpithet}
                    </span>
                    <span className="text-[10px] font-semibold tracking-[0.08em] text-ink-muted uppercase">
                      {master.eraLabel}
                    </span>
                  </div>
                  <h3 className="mt-1 font-serif text-xl font-medium text-ink hover:text-bronze">
                    {master.name}
                  </h3>
                  <p className="text-xs text-ink-muted">
                    {master.originCity} · {master.lifespan}
                  </p>
                </div>
              </button>

              <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                {master.coreFocus}
              </p>

              {master.masterpieceTitle && (
                <div className="mt-3.5 flex items-center justify-between rounded-xl bg-stone-recessed/70 px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <BookOpen className="h-4 w-4 text-bronze" />
                    <div>
                      <div className="text-[9px] font-bold tracking-[0.1em] text-ink-muted uppercase">
                        {master.masterpieceLabel ?? "MASTERPIECE"}
                      </div>
                      <div className="text-xs font-semibold text-ink">
                        {master.masterpieceTitle}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-bronze">
                    {master.masterpieceMeta}
                  </span>
                </div>
              )}

              <div className="mt-3.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
                  <Quote className="h-3 w-3 text-bronze" />
                  {master.quotesDisplayCount} Quotes
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigateQuotes(master.slug)}
                    className="rounded-lg border border-stone-border bg-surface px-3 py-1.5 text-[10px] font-bold tracking-[0.08em] text-ink uppercase hover:border-bronze"
                  >
                    QUOTES
                  </button>
                  <button
                    type="button"
                    onClick={() => onReadCanon(master.slug)}
                    className="rounded-lg bg-ink px-3 py-1.5 text-[10px] font-bold tracking-[0.08em] text-surface uppercase hover:bg-ink/90"
                  >
                    READ CANON
                  </button>
                </div>
              </div>
            </article>
          ))}

          {data.masters.length === 0 && !showSpotlight && (
            <div className="rounded-2xl border border-stone-border bg-surface p-6 text-center text-sm text-ink-muted">
              No Stoic philosophers matched the selected era or search query.
            </div>
          )}
        </div>
      </section>

      {/* Lineage Footer */}
      <section className="rounded-2xl border border-stone-border bg-stone-recessed/80 p-4">
        <div className="flex items-center gap-2 text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
          <ScrollText className="h-3.5 w-3.5" />
          LINEAGE OF THE PORCH
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
          From Athenian colonnades to imperial Roman palaces, Stoicism thrived across five
          centuries, evolving from systematic physics and logic into a practical art of inner
          serenity.
        </p>
        <div className="mt-3 flex items-center justify-between text-[10px] font-semibold tracking-[0.08em] text-ink-muted uppercase">
          <span>ATHENIAN • RHODIAN • ROMAN</span>
          <span>300 BC – 200 AD</span>
        </div>
      </section>
    </div>
  );
};
