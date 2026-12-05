import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, CloudUpload, Trash2 } from "lucide-react";
import type {
  AdminDashboardResponseDto,
  AdminSection,
  CreateTagRequest,
  UpsertAnthologyRequest,
  UpsertPassageRequest,
  UpsertPhilosopherRequest,
  UpsertQuoteRequest,
  UpsertWorkRequest,
} from "../types/admin";
import { ConfirmDeleteModal, type DeleteConfirmTarget } from "./ConfirmDeleteModal";
import { formatTitleCase, statusPillClass, virtuePillClass } from "./CurationWorkspace";

interface CatalogWorkspacesProps {
  section: Exclude<AdminSection, "curations">;
  data: AdminDashboardResponseDto;
  searchQuery: string;
  createNonce: number;
  onJumpSection: (section: AdminSection, curationId?: number) => void;
  onSaveWork: (id: number | "new", payload: UpsertWorkRequest) => Promise<number>;
  onDeleteWork: (id: number) => Promise<void>;
  onSaveQuote: (id: number | "new", payload: UpsertQuoteRequest) => Promise<number>;
  onDeleteQuote: (id: number) => Promise<void>;
  onSavePassage: (id: number | "new", payload: UpsertPassageRequest) => Promise<number>;
  onDeletePassage: (id: number) => Promise<void>;
  onSavePhilosopher: (id: number | "new", payload: UpsertPhilosopherRequest) => Promise<number>;
  onDeletePhilosopher: (id: number) => Promise<void>;
  onSaveAnthology: (id: number | "new", payload: UpsertAnthologyRequest) => Promise<number>;
  onDeleteAnthology: (id: number) => Promise<void>;
  onCreateTag: (payload: CreateTagRequest) => Promise<void>;
  onDeleteTag: (id: number) => Promise<void>;
}

const GREEK_FOR_VIRTUE: Record<string, string> = {
  WISDOM: "Phronesis",
  COURAGE: "Andreia",
  JUSTICE: "Dikaiosyne",
  TEMPERANCE: "Sophrosyne",
};

const ERA_DEFAULT_LABELS: Record<string, string> = {
  EARLY_STOA: "EARLY ATHENS",
  MIDDLE_STOA: "MIDDLE STOA",
  LATE_ROMAN: "LATE ROMAN",
};

const WORK_CATEGORIES = [
  "RESILIENCE",
  "MEMENTO MORI",
  "CONTROL",
  "EQUANIMITY",
  "DUTY",
  "MINDFULNESS",
] as const;

const COVER_THEMES = [
  "marble-bust",
  "wax-scroll",
  "temple-columns",
  "hourglass",
  "stoa-porch",
  "laurel",
] as const;

const PAGE_SIZE = 20;

export const CatalogWorkspaces: React.FC<CatalogWorkspacesProps> = ({
  section,
  data,
  searchQuery,
  createNonce,
  onJumpSection,
  onSaveWork,
  onDeleteWork,
  onSaveQuote,
  onDeleteQuote,
  onSavePassage,
  onDeletePassage,
  onSavePhilosopher,
  onDeletePhilosopher,
  onSaveAnthology,
  onDeleteAnthology,
  onCreateTag,
  onDeleteTag,
}) => {
  const q = searchQuery.trim().toLowerCase();
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteConfirmTarget | null>(null);

  // Sub-tab inside "Canonical Works & Passages"
  const [librarySubTab, setLibrarySubTab] = useState<"passages" | "works">("works");

  // Selection IDs per entity
  const [workSel, setWorkSel] = useState<number | "new">(data.works[0]?.id ?? "new");
  const [quoteSel, setQuoteSel] = useState<number | "new">(data.quotes[0]?.id ?? "new");
  const [passageSel, setPassageSel] = useState<number | "new">(data.passages[0]?.id ?? "new");
  const [sageSel, setSageSel] = useState<number | "new">(data.philosophers[0]?.id ?? "new");
  const [anthSel, setAnthSel] = useState<number | "new">(data.anthologies[0]?.id ?? "new");

  // Pagination & Table filters
  const [quotesPage, setQuotesPage] = useState(1);
  const [quotesPhilFilter, setQuotesPhilFilter] = useState("ALL");
  const [quotesVirtueFilter, setQuotesVirtueFilter] = useState("ALL");

  const [worksPage, setWorksPage] = useState(1);
  const [worksPhilFilter, setWorksPhilFilter] = useState("ALL");

  const [passagesPage, setPassagesPage] = useState(1);
  const [passagesWorkFilter, setPassagesWorkFilter] = useState("ALL");

  const tagInputRef = useRef<HTMLInputElement | null>(null);
  const lastHandledNonceRef = useRef(createNonce);

  useEffect(() => {
    if (createNonce === 0 || createNonce === lastHandledNonceRef.current) return;
    lastHandledNonceRef.current = createNonce;
    if (section === "quotes") setQuoteSel("new");
    if (section === "passages") {
      if (librarySubTab === "works") setWorkSel("new");
      else setPassageSel("new");
    }
    if (section === "philosophers") setSageSel("new");
    if (section === "anthologies") setAnthSel("new");
    if (section === "tags") {
      setNewTagName("");
      window.setTimeout(() => tagInputRef.current?.focus(), 0);
    }
  }, [createNonce, section, librarySubTab]);

  // Reset pagination when filters/search change
  useEffect(() => {
    setQuotesPage(1);
  }, [q, quotesPhilFilter, quotesVirtueFilter]);

  useEffect(() => {
    setWorksPage(1);
  }, [q, worksPhilFilter]);

  useEffect(() => {
    setPassagesPage(1);
  }, [q, passagesWorkFilter]);

  // --- Canonical Work Form ---
  const activeWork =
    workSel === "new"
      ? null
      : data.works.find((w) => w.id === workSel) ?? data.works[0] ?? null;
  const [wPhilId, setWPhilId] = useState(1);
  const [wSlug, setWSlug] = useState("");
  const [wTitle, setWTitle] = useState("");
  const [wBadge, setWBadge] = useState("TREATISE");
  const [wCategory, setWCategory] = useState("RESILIENCE");
  const [wCoverTheme, setWCoverTheme] = useState("marble-bust");
  const [wSynopsis, setWSynopsis] = useState("");
  const [wCanonical, setWCanonical] = useState(true);

  useEffect(() => {
    if (workSel === "new") {
      setWPhilId(data.philosophers[0]?.id ?? 1);
      setWSlug("");
      setWTitle("");
      setWBadge("TREATISE");
      setWCategory("RESILIENCE");
      setWCoverTheme("marble-bust");
      setWSynopsis("");
      setWCanonical(true);
    } else if (activeWork) {
      setWPhilId(activeWork.philosopherId);
      setWSlug(activeWork.slug);
      setWTitle(activeWork.title);
      setWBadge(activeWork.workTypeBadge);
      setWCategory(activeWork.category);
      setWCoverTheme(activeWork.coverTheme);
      setWSynopsis(activeWork.synopsis);
      setWCanonical(activeWork.isCanonical);
    }
  }, [workSel, activeWork, data.philosophers]);

  // --- Quote Form ---
  const activeQuote =
    quoteSel === "new"
      ? null
      : data.quotes.find((item) => item.id === quoteSel) ?? data.quotes[0] ?? null;
  const [qPhilId, setQPhilId] = useState(1);
  const [qWorkId, setQWorkId] = useState<number | null>(null);
  const [qCitation, setQCitation] = useState("");
  const [qSubtitle, setQSubtitle] = useState("");
  const [qBody, setQBody] = useState("");
  const [qVirtue, setQVirtue] = useState("WISDOM");
  const [qEditors, setQEditors] = useState(false);
  const [qTagIds, setQTagIds] = useState<number[]>([]);

  useEffect(() => {
    if (quoteSel === "new") {
      setQPhilId(data.philosophers[0]?.id ?? 1);
      setQWorkId(null);
      setQCitation("");
      setQSubtitle("");
      setQBody("");
      setQVirtue("WISDOM");
      setQEditors(false);
      setQTagIds([]);
    } else if (activeQuote) {
      setQPhilId(activeQuote.philosopherId);
      setQWorkId(activeQuote.workId ?? null);
      setQCitation(activeQuote.citation);
      setQSubtitle(activeQuote.sourceSubtitle ?? "");
      setQBody(activeQuote.body);
      setQVirtue(activeQuote.virtue);
      setQEditors(activeQuote.isEditorsAxiom);
      setQTagIds(activeQuote.tags.map((t) => t.id));
    }
  }, [quoteSel, activeQuote, data.philosophers]);

  const quoteWorksForPhilosopher = useMemo(
    () => data.works.filter((w) => w.philosopherId === qPhilId),
    [data.works, qPhilId]
  );

  // --- Passage Form ---
  const activePassage =
    passageSel === "new"
      ? null
      : data.passages.find((item) => item.id === passageSel) ?? data.passages[0] ?? null;
  const [pWorkId, setPWorkId] = useState(1);
  const [pSectionRef, setPSectionRef] = useState("");
  const [pTitle, setPTitle] = useState("");
  const [pExcerpt, setPExcerpt] = useState("");
  const [pBody, setPBody] = useState("");
  const [pMinutes, setPMinutes] = useState(3);
  const [pCategory, setPCategory] = useState("RESILIENCE");
  const [pSequenceOrder, setPSequenceOrder] = useState(1);
  const [pIsDailyDiscourse, setPIsDailyDiscourse] = useState(false);

  useEffect(() => {
    if (passageSel === "new") {
      setPWorkId(data.works[0]?.id ?? 1);
      setPSectionRef("");
      setPTitle("");
      setPExcerpt("");
      setPBody("");
      setPMinutes(3);
      setPCategory("RESILIENCE");
      setPSequenceOrder(1);
      setPIsDailyDiscourse(false);
    } else if (activePassage) {
      setPWorkId(activePassage.workId);
      setPSectionRef(activePassage.sectionRef);
      setPTitle(activePassage.title);
      setPExcerpt(activePassage.excerpt);
      setPBody(activePassage.bodyText);
      setPMinutes(activePassage.estimatedReadMinutes);
      setPCategory(activePassage.category);
      setPSequenceOrder(activePassage.sequenceOrder ?? 1);
      setPIsDailyDiscourse(Boolean(activePassage.isDailyDiscourse));
    }
  }, [passageSel, activePassage, data.works]);

  // --- Philosopher Form ---
  const activeSage =
    sageSel === "new"
      ? null
      : data.philosophers.find((item) => item.id === sageSel) ?? data.philosophers[0] ?? null;
  const [sSlug, setSSlug] = useState("");
  const [sName, setSName] = useState("");
  const [sShort, setSShort] = useState("");
  const [sEpithet, setSEpithet] = useState("");
  const [sEra, setSEra] = useState("LATE_ROMAN");
  const [sEraLabel, setSEraLabel] = useState("LATE ROMAN");
  const [sLifespan, setSLifespan] = useState("");
  const [sOrigin, setSOrigin] = useState("");
  const [sSortYear, setSSortYear] = useState(100);
  const [sBio, setSBio] = useState("");
  const [sFocus, setSFocus] = useState("");
  const [sSpotlightQuote, setSSpotlightQuote] = useState("");
  const [sSpotlightQuoteRef, setSSpotlightQuoteRef] = useState("");
  const [sMasterpieceTitle, setSMasterpieceTitle] = useState("");
  const [sSpotlight, setSSpotlight] = useState(false);

  useEffect(() => {
    if (sageSel === "new") {
      setSSlug("");
      setSName("");
      setSShort("");
      setSEpithet("STOIC SAGE");
      setSEra("LATE_ROMAN");
      setSEraLabel("LATE ROMAN");
      setSLifespan("");
      setSOrigin("");
      setSSortYear(100);
      setSBio("");
      setSFocus("");
      setSSpotlightQuote("");
      setSSpotlightQuoteRef("");
      setSMasterpieceTitle("");
      setSSpotlight(false);
    } else if (activeSage) {
      setSSlug(activeSage.slug);
      setSName(activeSage.name);
      setSShort(activeSage.shortName);
      setSEpithet(activeSage.roleEpithet);
      setSEra(activeSage.era);
      setSEraLabel(activeSage.eraLabel);
      setSLifespan(activeSage.lifespan);
      setSOrigin(activeSage.originCity ?? "");
      setSSortYear(activeSage.sortYear);
      setSBio(activeSage.bio);
      setSFocus(activeSage.coreFocus);
      setSSpotlightQuote(activeSage.spotlightQuote ?? "");
      setSSpotlightQuoteRef(activeSage.spotlightQuoteRef ?? "");
      setSMasterpieceTitle(activeSage.masterpieceTitle ?? "");
      setSSpotlight(activeSage.isSpotlight);
    }
  }, [sageSel, activeSage]);

  // --- Anthology Form ---
  const activeAnth =
    anthSel === "new"
      ? null
      : data.anthologies.find((item) => item.id === anthSel) ?? data.anthologies[0] ?? null;
  const [aSlug, setASlug] = useState("");
  const [aTitle, setATitle] = useState("");
  const [aSubtitle, setASubtitle] = useState("");
  const [aDesc, setADesc] = useState("");
  const [aIcon, setAIcon] = useState("scroll");
  const [aCount, setACount] = useState(4);
  const [aSortOrder, setASortOrder] = useState(1);

  useEffect(() => {
    if (anthSel === "new") {
      setASlug("");
      setATitle("");
      setASubtitle("");
      setADesc("");
      setAIcon("scroll");
      setACount(4);
      setASortOrder(data.anthologies.length + 1);
    } else if (activeAnth) {
      setASlug(activeAnth.slug);
      setATitle(activeAnth.title);
      setASubtitle(activeAnth.subtitleMeta);
      setADesc(activeAnth.description ?? "");
      setAIcon(activeAnth.iconKey);
      setACount(activeAnth.curatedCount);
      setASortOrder(activeAnth.sortOrder ?? 1);
    }
  }, [anthSel, activeAnth, data.anthologies.length]);

  // --- New Tag Form ---
  const [newTagName, setNewTagName] = useState("");
  const [newTagCat, setNewTagCat] = useState("THEME");

  // --- Filtered datasets across ALL sections ---
  const filteredOverviewCurations = useMemo(() => {
    const items = data.curations.filter(
      (c) =>
        !q ||
        c.axiomText.toLowerCase().includes(q) ||
        c.discourseTitle.toLowerCase().includes(q) ||
        c.philosopherName.toLowerCase().includes(q) ||
        c.sourceCitation.toLowerCase().includes(q)
    );
    return items.slice(0, 12);
  }, [data.curations, q]);

  const filteredQuotes = useMemo(
    () =>
      data.quotes.filter((item) => {
        if (quotesPhilFilter !== "ALL" && String(item.philosopherId) !== quotesPhilFilter) {
          return false;
        }
        if (quotesVirtueFilter !== "ALL" && item.virtue !== quotesVirtueFilter) {
          return false;
        }
        if (!q) return true;
        return (
          item.body.toLowerCase().includes(q) ||
          item.philosopherName.toLowerCase().includes(q) ||
          item.citation.toLowerCase().includes(q)
        );
      }),
    [data.quotes, q, quotesPhilFilter, quotesVirtueFilter]
  );

  const filteredWorks = useMemo(
    () =>
      data.works.filter((w) => {
        if (worksPhilFilter !== "ALL" && String(w.philosopherId) !== worksPhilFilter) {
          return false;
        }
        if (!q) return true;
        return (
          w.title.toLowerCase().includes(q) ||
          w.philosopherName.toLowerCase().includes(q) ||
          w.category.toLowerCase().includes(q) ||
          w.synopsis.toLowerCase().includes(q)
        );
      }),
    [data.works, q, worksPhilFilter]
  );

  const filteredPassages = useMemo(
    () =>
      data.passages.filter((item) => {
        if (passagesWorkFilter !== "ALL" && String(item.workId) !== passagesWorkFilter) {
          return false;
        }
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.workTitle.toLowerCase().includes(q) ||
          item.philosopherName.toLowerCase().includes(q) ||
          item.sectionRef.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }),
    [data.passages, q, passagesWorkFilter]
  );

  const filteredPhilosophers = useMemo(
    () =>
      data.philosophers.filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.roleEpithet.toLowerCase().includes(q) ||
          p.eraLabel.toLowerCase().includes(q) ||
          p.coreFocus.toLowerCase().includes(q)
      ),
    [data.philosophers, q]
  );

  const filteredAnthologies = useMemo(
    () =>
      data.anthologies.filter(
        (a) =>
          !q ||
          a.title.toLowerCase().includes(q) ||
          a.subtitleMeta.toLowerCase().includes(q) ||
          (a.description ?? "").toLowerCase().includes(q)
      ),
    [data.anthologies, q]
  );

  const filteredTags = useMemo(
    () =>
      data.tags.filter(
        (t) =>
          !q ||
          t.name.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
      ),
    [data.tags, q]
  );

  const renderPagination = (
    page: number,
    totalItems: number,
    onChangePage: (next: number) => void
  ) => {
    const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
    if (totalItems <= PAGE_SIZE) return null;
    return (
      <div className="flex items-center justify-between border-t border-stone-border px-4 py-2.5 text-xs text-ink-muted">
        <span>
          Page {page} of {totalPages} ({totalItems} records)
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onChangePage(page - 1)}
            aria-label="Previous page"
            className="rounded-lg border border-stone-border bg-parchment p-1.5 text-ink disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onChangePage(page + 1)}
            aria-label="Next page"
            className="rounded-lg border border-stone-border bg-parchment p-1.5 text-ink disabled:opacity-40"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  };

  if (section === "overview") {
    return (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-stone-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-medium text-ink">
              Upcoming Curation Schedule
            </h2>
            <button
              type="button"
              onClick={() => onJumpSection("curations")}
              className="text-xs font-semibold text-bronze hover:underline"
            >
              Open Full Schedule →
            </button>
          </div>
          <div className="mt-4 space-y-2.5">
            {filteredOverviewCurations.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onJumpSection("curations", c.id)}
                className="flex w-full items-center justify-between rounded-xl border border-stone-border bg-parchment/70 p-3 text-left transition hover:border-bronze"
              >
                <div>
                  <div className="text-xs font-semibold text-ink">
                    Day {c.dayNumber} · {c.publishDate} · {c.philosopherName}
                  </div>
                  <div className="mt-0.5 font-serif text-sm italic text-ink-secondary">
                    “{c.axiomText}”
                  </div>
                </div>
                <span
                  className={`ml-3 shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusPillClass(
                    c.status
                  )}`}
                >
                  {formatTitleCase(c.status)}
                </span>
              </button>
            ))}
            {filteredOverviewCurations.length === 0 && (
              <div className="rounded-xl border border-stone-border bg-parchment/50 p-6 text-center text-xs text-ink-muted">
                No scheduled curations match your search.
              </div>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-stone-border bg-surface p-5">
          <h2 className="font-serif text-xl font-medium text-ink">Canon Inventory</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Direct overview of records persisted in MySQL{" "}
            <code className="rounded bg-parchment px-1.5 py-0.5 text-[11px] text-ink">
              stoa_db
            </code>
            .
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {[
              { label: "Stoic Sages", value: data.metrics.totalPhilosophers, target: "philosophers" as const },
              { label: "Canonical Works", value: data.metrics.totalWorks, target: "passages" as const },
              { label: "Passages", value: data.metrics.totalPassages, target: "passages" as const },
              { label: "Quotes Compendium", value: data.metrics.totalQuotes, target: "quotes" as const },
              { label: "Anthologies", value: data.metrics.activeAnthologies, target: "anthologies" as const },
              { label: "Virtue & Theme Tags", value: data.metrics.totalTags, target: "tags" as const },
            ].map((card) => (
              <button
                key={card.label}
                type="button"
                onClick={() => onJumpSection(card.target)}
                className="rounded-xl border border-stone-border bg-parchment p-4 text-left transition hover:border-bronze"
              >
                <div className="text-[11px] font-medium text-ink-muted">{card.label}</div>
                <div className="mt-1 font-serif text-3xl font-medium text-ink">
                  {card.value}
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (section === "quotes") {
    const pagedQuotes = filteredQuotes.slice(
      (quotesPage - 1) * PAGE_SIZE,
      quotesPage * PAGE_SIZE
    );

    return (
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <ConfirmDeleteModal
          target={deleteTarget}
          busy={deleting}
          onClose={() => setDeleteTarget(null)}
        />

        <section className="overflow-hidden rounded-2xl border border-stone-border bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-border px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter quotes by philosopher"
                value={quotesPhilFilter}
                onChange={(e) => setQuotesPhilFilter(e.target.value)}
                className="rounded-lg border border-stone-border bg-parchment px-2.5 py-1.5 text-xs text-ink"
              >
                <option value="ALL">Philosopher: All</option>
                {data.philosophers.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter quotes by virtue"
                value={quotesVirtueFilter}
                onChange={(e) => setQuotesVirtueFilter(e.target.value)}
                className="rounded-lg border border-stone-border bg-parchment px-2.5 py-1.5 text-xs text-ink"
              >
                <option value="ALL">Virtue: All</option>
                <option value="WISDOM">Wisdom</option>
                <option value="COURAGE">Courage</option>
                <option value="JUSTICE">Justice</option>
                <option value="TEMPERANCE">Temperance</option>
              </select>
            </div>
            <span className="text-xs text-ink-muted">
              Showing {filteredQuotes.length} of {data.quotes.length} quotes
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-stone-border bg-parchment/60 text-[10px] font-bold tracking-[0.09em] text-ink-muted uppercase">
                  <th className="px-4 py-3">Philosopher</th>
                  <th className="px-3 py-3">Quote</th>
                  <th className="px-3 py-3">Virtue</th>
                  <th className="px-4 py-3 text-right">Favorites</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-border/70 text-sm">
                {pagedQuotes.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setQuoteSel(item.id)}
                    className={`cursor-pointer transition ${
                      quoteSel !== "new" && activeQuote?.id === item.id
                        ? "bg-parchment"
                        : "hover:bg-parchment/50"
                    }`}
                  >
                    <td className="px-4 py-3">
                      <div className="text-xs font-semibold text-ink">{item.philosopherName}</div>
                      <div className="text-[11px] text-ink-muted">{item.citation}</div>
                    </td>
                    <td className="max-w-xs px-3 py-3 font-serif text-[13px] italic text-ink">
                      “{item.body}”
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${virtuePillClass(
                          item.virtue
                        )}`}
                      >
                        {formatTitleCase(item.virtue)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-semibold text-ink-secondary">
                      {item.favoritesCount}
                    </td>
                  </tr>
                ))}
                {pagedQuotes.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-sm text-ink-muted">
                      No quotes match the current search or filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {renderPagination(quotesPage, filteredQuotes.length, setQuotesPage)}
        </section>

        <aside className="rounded-2xl border border-stone-border bg-surface p-5 xl:sticky xl:top-6 xl:max-h-[calc(100vh-3rem)] xl:overflow-y-auto">
          <h2 className="font-serif text-xl font-medium text-ink">
            {quoteSel === "new" ? "New Quote" : "Edit Quote"}
          </h2>
          <form
            className="mt-4 space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!qCitation.trim() || !qBody.trim()) return;
              setSaving(true);
              try {
                const savedId = await onSaveQuote(
                  quoteSel === "new" ? "new" : (activeQuote?.id ?? "new"),
                  {
                    philosopherId: qPhilId,
                    workId: qWorkId,
                    citation: qCitation.trim(),
                    sourceSubtitle: qSubtitle.trim() || null,
                    body: qBody.trim(),
                    virtue: qVirtue,
                    virtueGreek: GREEK_FOR_VIRTUE[qVirtue] ?? "Phronesis",
                    isEditorsAxiom: qEditors,
                    tagIds: qTagIds,
                  }
                );
                setQuoteSel(savedId);
              } finally {
                setSaving(false);
              }
            }}
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="q-phil" className="block text-[11px] font-medium text-ink-muted">
                  Philosopher
                </label>
                <select
                  id="q-phil"
                  value={qPhilId}
                  onChange={(e) => {
                    const nextPhil = Number(e.target.value);
                    setQPhilId(nextPhil);
                    if (!data.works.some((w) => w.id === qWorkId && w.philosopherId === nextPhil)) {
                      setQWorkId(null);
                    }
                  }}
                  className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-2.5 py-2 text-xs text-ink"
                >
                  {data.philosophers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="q-virtue" className="block text-[11px] font-medium text-ink-muted">
                  Virtue
                </label>
                <select
                  id="q-virtue"
                  value={qVirtue}
                  onChange={(e) => setQVirtue(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-2.5 py-2 text-xs text-ink"
                >
                  <option value="TEMPERANCE">Temperance</option>
                  <option value="WISDOM">Wisdom</option>
                  <option value="COURAGE">Courage</option>
                  <option value="JUSTICE">Justice</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="q-work" className="block text-[11px] font-medium text-ink-muted">
                Linked Work (optional)
              </label>
              <select
                id="q-work"
                value={qWorkId ?? ""}
                onChange={(e) => setQWorkId(e.target.value ? Number(e.target.value) : null)}
                className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-2.5 py-2 text-xs text-ink"
              >
                <option value="">None / Fragments</option>
                {quoteWorksForPhilosopher.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="q-cit" className="block text-[11px] font-medium text-ink-muted">
                  Citation
                </label>
                <input
                  id="q-cit"
                  type="text"
                  required
                  maxLength={120}
                  value={qCitation}
                  onChange={(e) => setQCitation(e.target.value)}
                  placeholder="MEDITATIONS IV.3"
                  className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
                />
              </div>
              <div>
                <label htmlFor="q-sub" className="block text-[11px] font-medium text-ink-muted">
                  Subtitle
                </label>
                <input
                  id="q-sub"
                  type="text"
                  maxLength={120}
                  value={qSubtitle}
                  onChange={(e) => setQSubtitle(e.target.value)}
                  placeholder="Optional"
                  className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
                />
              </div>
            </div>

            <div>
              <label htmlFor="q-body" className="block text-[11px] font-medium text-ink-muted">
                Quote Text
              </label>
              <textarea
                id="q-body"
                rows={3}
                required
                maxLength={4000}
                value={qBody}
                onChange={(e) => setQBody(e.target.value)}
                placeholder="Quote body..."
                className="mt-1 w-full rounded-xl border border-stone-border bg-parchment p-3 font-serif text-sm italic text-ink"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-ink-secondary">
              <input
                type="checkbox"
                checked={qEditors}
                onChange={(e) => setQEditors(e.target.checked)}
              />
              Mark as Editor&apos;s Axiom
            </label>

            <div>
              <div className="mb-1.5 text-[11px] font-medium text-ink-muted">Tags</div>
              <div className="flex flex-wrap gap-1.5">
                {data.tags.map((tag) => {
                  const selected = qTagIds.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() =>
                        setQTagIds((prev) =>
                          selected ? prev.filter((x) => x !== tag.id) : [...prev, tag.id]
                        )
                      }
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        selected
                          ? "bg-bronze text-surface"
                          : "border border-stone-border bg-parchment text-ink-secondary"
                      }`}
                    >
                      #{tag.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={saving || deleting}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-bronze py-2.5 text-xs font-semibold text-surface hover:bg-bronze-hover disabled:opacity-60"
              >
                <CloudUpload className="h-4 w-4" />
                {saving ? "Saving..." : "Save Quote to MySQL"}
              </button>
              {quoteSel !== "new" && activeQuote && (
                <button
                  type="button"
                  disabled={saving || deleting}
                  aria-label="Delete quote"
                  onClick={() =>
                    setDeleteTarget({
                      entityLabel: "Quote",
                      name: `${activeQuote.philosopherName} — ${activeQuote.citation}`,
                      cascadeSummary:
                        "Deletes this quote along with all practitioner bookmarks and tag links referencing it.",
                      onConfirm: async () => {
                        setDeleting(true);
                        try {
                          await onDeleteQuote(activeQuote.id);
                          setQuoteSel(
                            data.quotes.find((item) => item.id !== activeQuote.id)?.id ?? "new"
                          );
                        } finally {
                          setDeleting(false);
                        }
                      },
                    })
                  }
                  className="rounded-xl border border-stone-border bg-parchment p-2.5 text-ink-muted hover:text-red-700 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </form>
        </aside>
      </div>
    );
  }

  if (section === "passages") {
    const pagedWorks = filteredWorks.slice((worksPage - 1) * PAGE_SIZE, worksPage * PAGE_SIZE);
    const pagedPassages = filteredPassages.slice(
      (passagesPage - 1) * PAGE_SIZE,
      passagesPage * PAGE_SIZE
    );

    return (
      <div className="space-y-4">
        <ConfirmDeleteModal
          target={deleteTarget}
          busy={deleting}
          onClose={() => setDeleteTarget(null)}
        />

        <div className="inline-flex rounded-xl border border-stone-border bg-surface p-1">
          <button
            type="button"
            onClick={() => setLibrarySubTab("works")}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
              librarySubTab === "works"
                ? "bg-bronze text-surface"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            Canonical Works ({data.works.length})
          </button>
          <button
            type="button"
            onClick={() => setLibrarySubTab("passages")}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition ${
              librarySubTab === "passages"
                ? "bg-bronze text-surface"
                : "text-ink-secondary hover:text-ink"
            }`}
          >
            Reading Passages ({data.passages.length})
          </button>
        </div>

        {librarySubTab === "works" ? (
          <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
            <section className="overflow-hidden rounded-2xl border border-stone-border bg-surface">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-border px-4 py-3">
                <select
                  aria-label="Filter works by philosopher"
                  value={worksPhilFilter}
                  onChange={(e) => setWorksPhilFilter(e.target.value)}
                  className="rounded-lg border border-stone-border bg-parchment px-2.5 py-1.5 text-xs text-ink"
                >
                  <option value="ALL">Philosopher: All</option>
                  {data.philosophers.map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <span className="text-xs text-ink-muted">
                  Showing {filteredWorks.length} of {data.works.length} works
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-stone-border bg-parchment/60 text-[10px] font-bold tracking-[0.09em] text-ink-muted uppercase">
                      <th className="px-4 py-3">Work &amp; Philosopher</th>
                      <th className="px-3 py-3">Category</th>
                      <th className="px-3 py-3">Format</th>
                      <th className="px-4 py-3 text-right">Passages</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-border/70 text-sm">
                    {pagedWorks.map((w) => (
                      <tr
                        key={w.id}
                        onClick={() => setWorkSel(w.id)}
                        className={`cursor-pointer transition ${
                          workSel !== "new" && activeWork?.id === w.id
                            ? "bg-parchment"
                            : "hover:bg-parchment/50"
                        }`}
                      >
                        <td className="px-4 py-3">
                          <div className="font-serif text-base font-medium text-ink">{w.title}</div>
                          <div className="text-[11px] text-ink-muted">{w.philosopherName}</div>
                        </td>
                        <td className="px-3 py-3 text-[11px] font-semibold text-bronze">
                          {w.category}
                        </td>
                        <td className="px-3 py-3 text-xs text-ink-secondary">{w.workTypeBadge}</td>
                        <td className="px-4 py-3 text-right text-xs font-semibold text-ink-muted">
                          {w.totalPassages}
                        </td>
                      </tr>
                    ))}
                    {pagedWorks.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-4 py-10 text-center text-sm text-ink-muted">
                          No works match the current search or filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {renderPagination(worksPage, filteredWorks.length, setWorksPage)}
            </section>

            <aside className="rounded-2xl border border-stone-border bg-surface p-5 xl:sticky xl:top-6 xl:max-h-[calc(100vh-3rem)] xl:overflow-y-auto">
              <h2 className="font-serif text-xl font-medium text-ink">
                {workSel === "new" ? "New Canonical Work" : `Edit "${wTitle}"`}
              </h2>
              <form
                className="mt-4 space-y-3"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!wTitle.trim() || !wBadge.trim() || !wSynopsis.trim()) return;
                  setSaving(true);
                  try {
                    const savedId = await onSaveWork(
                      workSel === "new" ? "new" : (activeWork?.id ?? "new"),
                      {
                        philosopherId: wPhilId,
                        slug: wSlug.trim(),
                        title: wTitle.trim(),
                        workTypeBadge: wBadge.trim(),
                        synopsis: wSynopsis.trim(),
                        category: wCategory,
                        coverTheme: wCoverTheme,
                        isCanonical: wCanonical,
                      }
                    );
                    setWorkSel(savedId);
                  } finally {
                    setSaving(false);
                  }
                }}
              >
                <div>
                  <label htmlFor="w-phil" className="block text-[11px] font-medium text-ink-muted">
                    Philosopher
                  </label>
                  <select
                    id="w-phil"
                    value={wPhilId}
                    onChange={(e) => setWPhilId(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-2.5 py-2 text-xs text-ink"
                  >
                    {data.philosophers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="w-title" className="block text-[11px] font-medium text-ink-muted">
                    Title
                  </label>
                  <input
                    id="w-title"
                    type="text"
                    required
                    maxLength={180}
                    value={wTitle}
                    onChange={(e) => setWTitle(e.target.value)}
                    placeholder="On Anger (De Ira)"
                    className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="w-slug" className="block text-[11px] font-medium text-ink-muted">
                      Slug (auto if blank)
                    </label>
                    <input
                      id="w-slug"
                      type="text"
                      maxLength={100}
                      value={wSlug}
                      onChange={(e) => setWSlug(e.target.value)}
                      placeholder="on-anger"
                      className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
                    />
                  </div>
                  <div>
                    <label htmlFor="w-badge" className="block text-[11px] font-medium text-ink-muted">
                      Format Badge
                    </label>
                    <input
                      id="w-badge"
                      type="text"
                      required
                      maxLength={48}
                      value={wBadge}
                      onChange={(e) => setWBadge(e.target.value)}
                      placeholder="3 BOOKS"
                      className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="w-cat" className="block text-[11px] font-medium text-ink-muted">
                      Category
                    </label>
                    <select
                      id="w-cat"
                      value={wCategory}
                      onChange={(e) => setWCategory(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-2.5 py-2 text-xs text-ink"
                    >
                      {WORK_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="w-cover" className="block text-[11px] font-medium text-ink-muted">
                      Cover Illustration
                    </label>
                    <select
                      id="w-cover"
                      value={wCoverTheme}
                      onChange={(e) => setWCoverTheme(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-2.5 py-2 text-xs text-ink"
                    >
                      {COVER_THEMES.map((theme) => (
                        <option key={theme} value={theme}>
                          {theme}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="w-syn" className="block text-[11px] font-medium text-ink-muted">
                    Synopsis
                  </label>
                  <textarea
                    id="w-syn"
                    rows={3}
                    required
                    maxLength={4000}
                    value={wSynopsis}
                    onChange={(e) => setWSynopsis(e.target.value)}
                    placeholder="Concise summary shown on Library cards..."
                    className="mt-1 w-full rounded-xl border border-stone-border bg-parchment p-2.5 text-xs text-ink"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-ink-secondary">
                  <input
                    type="checkbox"
                    checked={wCanonical}
                    onChange={(e) => setWCanonical(e.target.checked)}
                  />
                  Show in Library Canonical Works grid
                </label>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={saving || deleting}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-bronze py-2.5 text-xs font-semibold text-surface hover:bg-bronze-hover disabled:opacity-60"
                  >
                    <CloudUpload className="h-4 w-4" />
                    {saving ? "Saving..." : "Save Work to MySQL"}
                  </button>
                  {workSel !== "new" && activeWork && (
                    <button
                      type="button"
                      disabled={saving || deleting}
                      aria-label="Delete canonical work"
                      onClick={() => {
                        const childPassages = data.passages.filter(
                          (pa) => pa.workId === activeWork.id
                        ).length;
                        setDeleteTarget({
                          entityLabel: "Canonical Work",
                          name: activeWork.title,
                          requireTypedName: true,
                          cascadeSummary: `Cascade impact: permanently deletes ${childPassages} reading passage(s) and practitioner reading progress attached to this work.`,
                          onConfirm: async () => {
                            setDeleting(true);
                            try {
                              await onDeleteWork(activeWork.id);
                              setWorkSel(
                                data.works.find((w) => w.id !== activeWork.id)?.id ?? "new"
                              );
                            } finally {
                              setDeleting(false);
                            }
                          },
                        });
                      }}
                      className="rounded-xl border border-stone-border bg-parchment p-2.5 text-ink-muted hover:text-red-700 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </form>
            </aside>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
            <section className="overflow-hidden rounded-2xl border border-stone-border bg-surface">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-border px-4 py-3">
                <select
                  aria-label="Filter passages by work"
                  value={passagesWorkFilter}
                  onChange={(e) => setPassagesWorkFilter(e.target.value)}
                  className="max-w-xs rounded-lg border border-stone-border bg-parchment px-2.5 py-1.5 text-xs text-ink"
                >
                  <option value="ALL">Work: All</option>
                  {data.works.map((w) => (
                    <option key={w.id} value={String(w.id)}>
                      {w.title}
                    </option>
                  ))}
                </select>
                <span className="text-xs text-ink-muted">
                  Showing {filteredPassages.length} of {data.passages.length} passages
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-stone-border bg-parchment/60 text-[10px] font-bold tracking-[0.09em] text-ink-muted uppercase">
                      <th className="px-4 py-3">Work &amp; Ref</th>
                      <th className="px-3 py-3">Passage Title</th>
                      <th className="px-3 py-3">Category</th>
                      <th className="px-4 py-3 text-right">Read</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-border/70 text-sm">
                    {pagedPassages.map((item) => (
                      <tr
                        key={item.id}
                        onClick={() => setPassageSel(item.id)}
                        className={`cursor-pointer transition ${
                          passageSel !== "new" && activePassage?.id === item.id
                            ? "bg-parchment"
                            : "hover:bg-parchment/50"
                        }`}
                      >
                        <td className="px-4 py-3">
                          <div className="text-xs font-semibold text-ink">{item.workTitle}</div>
                          <div className="text-[11px] text-ink-muted">
                            #{item.sequenceOrder} · {item.sectionRef}
                          </div>
                        </td>
                        <td className="px-3 py-3 font-serif text-sm font-medium text-ink">
                          {item.title}
                        </td>
                        <td className="px-3 py-3 text-[11px] font-semibold text-bronze">
                          {item.category}
                        </td>
                        <td className="px-4 py-3 text-right text-xs text-ink-muted">
                          {item.estimatedReadMinutes} min
                        </td>
                      </tr>
                    ))}
                    {pagedPassages.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-4 py-10 text-center text-sm text-ink-muted">
                          No passages match the current search or filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {renderPagination(passagesPage, filteredPassages.length, setPassagesPage)}
            </section>

            <aside className="rounded-2xl border border-stone-border bg-surface p-5 xl:sticky xl:top-6 xl:max-h-[calc(100vh-3rem)] xl:overflow-y-auto">
              <h2 className="font-serif text-xl font-medium text-ink">
                {passageSel === "new" ? "New Passage" : "Edit Passage"}
              </h2>
              <form
                className="mt-4 space-y-3"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!pSectionRef.trim() || !pTitle.trim() || !pExcerpt.trim() || !pBody.trim()) {
                    return;
                  }
                  setSaving(true);
                  try {
                    const savedId = await onSavePassage(
                      passageSel === "new" ? "new" : (activePassage?.id ?? "new"),
                      {
                        workId: pWorkId,
                        sectionRef: pSectionRef.trim(),
                        title: pTitle.trim(),
                        excerpt: pExcerpt.trim(),
                        bodyText: pBody.trim(),
                        estimatedReadMinutes: pMinutes,
                        category: pCategory,
                        sequenceOrder: pSequenceOrder,
                        isDailyDiscourse: pIsDailyDiscourse,
                      }
                    );
                    setPassageSel(savedId);
                  } finally {
                    setSaving(false);
                  }
                }}
              >
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="p-work" className="block text-[11px] font-medium text-ink-muted">
                      Canonical Work
                    </label>
                    <select
                      id="p-work"
                      value={pWorkId}
                      onChange={(e) => setPWorkId(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-2.5 py-2 text-xs text-ink"
                    >
                      {data.works.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="p-cat" className="block text-[11px] font-medium text-ink-muted">
                      Category
                    </label>
                    <select
                      id="p-cat"
                      value={pCategory}
                      onChange={(e) => setPCategory(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-2.5 py-2 text-xs text-ink"
                    >
                      {WORK_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label htmlFor="p-ref" className="block text-[11px] font-medium text-ink-muted">
                      Section Ref
                    </label>
                    <input
                      id="p-ref"
                      type="text"
                      required
                      maxLength={120}
                      value={pSectionRef}
                      onChange={(e) => setPSectionRef(e.target.value)}
                      placeholder="Book IV.3"
                      className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
                    />
                  </div>
                  <div>
                    <label htmlFor="p-seq" className="block text-[11px] font-medium text-ink-muted">
                      Order #
                    </label>
                    <input
                      id="p-seq"
                      type="number"
                      min={1}
                      max={9999}
                      required
                      value={pSequenceOrder}
                      onChange={(e) => setPSequenceOrder(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-[1fr_90px] gap-3">
                  <div>
                    <label htmlFor="p-title" className="block text-[11px] font-medium text-ink-muted">
                      Passage Title
                    </label>
                    <input
                      id="p-title"
                      type="text"
                      required
                      maxLength={200}
                      value={pTitle}
                      onChange={(e) => setPTitle(e.target.value)}
                      placeholder="Passage title"
                      className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
                    />
                  </div>
                  <div>
                    <label htmlFor="p-min" className="block text-[11px] font-medium text-ink-muted">
                      Minutes
                    </label>
                    <input
                      id="p-min"
                      type="number"
                      min={1}
                      max={240}
                      required
                      value={pMinutes}
                      onChange={(e) => setPMinutes(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="p-excerpt" className="block text-[11px] font-medium text-ink-muted">
                    Excerpt
                  </label>
                  <textarea
                    id="p-excerpt"
                    rows={2}
                    required
                    maxLength={4000}
                    value={pExcerpt}
                    onChange={(e) => setPExcerpt(e.target.value)}
                    placeholder="Short excerpt..."
                    className="mt-1 w-full rounded-xl border border-stone-border bg-parchment p-2.5 font-serif text-xs italic text-ink"
                  />
                </div>

                <div>
                  <label htmlFor="p-body" className="block text-[11px] font-medium text-ink-muted">
                    Body Text
                  </label>
                  <textarea
                    id="p-body"
                    rows={5}
                    required
                    value={pBody}
                    onChange={(e) => setPBody(e.target.value)}
                    placeholder="Full passage body..."
                    className="mt-1 w-full rounded-xl border border-stone-border bg-parchment p-2.5 text-xs text-ink"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-ink-secondary">
                  <input
                    type="checkbox"
                    checked={pIsDailyDiscourse}
                    onChange={(e) => setPIsDailyDiscourse(e.target.checked)}
                  />
                  Fallback Daily Discourse
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={saving || deleting}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-bronze py-2.5 text-xs font-semibold text-surface hover:bg-bronze-hover disabled:opacity-60"
                  >
                    <CloudUpload className="h-4 w-4" />
                    {saving ? "Saving..." : "Save Passage to MySQL"}
                  </button>
                  {passageSel !== "new" && activePassage && (
                    <button
                      type="button"
                      disabled={saving || deleting}
                      aria-label="Delete passage"
                      onClick={() =>
                        setDeleteTarget({
                          entityLabel: "Passage",
                          name: activePassage.title,
                          cascadeSummary:
                            "Deletes this passage from its canonical work, removes anthology links, and clears practitioner reading progress pointing to it.",
                          onConfirm: async () => {
                            setDeleting(true);
                            try {
                              await onDeletePassage(activePassage.id);
                              setPassageSel(
                                data.passages.find((pa) => pa.id !== activePassage.id)?.id ?? "new"
                              );
                            } finally {
                              setDeleting(false);
                            }
                          },
                        })
                      }
                      className="rounded-xl border border-stone-border bg-parchment p-2.5 text-ink-muted hover:text-red-700 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </form>
            </aside>
          </div>
        )}
      </div>
    );
  }

  if (section === "philosophers") {
    return (
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <ConfirmDeleteModal
          target={deleteTarget}
          busy={deleting}
          onClose={() => setDeleteTarget(null)}
        />

        <section className="overflow-hidden rounded-2xl border border-stone-border bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-stone-border bg-parchment/60 text-[10px] font-bold tracking-[0.09em] text-ink-muted uppercase">
                  <th className="px-4 py-3">Sage</th>
                  <th className="px-3 py-3">Era</th>
                  <th className="px-3 py-3">Lifespan</th>
                  <th className="px-4 py-3 text-right">Spotlight</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-border/70 text-sm">
                {filteredPhilosophers.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => setSageSel(p.id)}
                    className={`cursor-pointer transition ${
                      sageSel !== "new" && activeSage?.id === p.id
                        ? "bg-parchment"
                        : "hover:bg-parchment/50"
                    }`}
                  >
                    <td className="px-4 py-3">
                      <div className="font-serif text-base font-medium text-ink">{p.name}</div>
                      <div className="text-[11px] text-ink-muted">{p.roleEpithet}</div>
                    </td>
                    <td className="px-3 py-3 text-xs text-ink-secondary">{p.eraLabel}</td>
                    <td className="px-3 py-3 text-xs text-ink-muted">{p.lifespan}</td>
                    <td className="px-4 py-3 text-right text-xs font-semibold text-bronze">
                      {p.isSpotlight ? "Spotlight" : "—"}
                    </td>
                  </tr>
                ))}
                {filteredPhilosophers.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-sm text-ink-muted">
                      No philosophers match the current search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="rounded-2xl border border-stone-border bg-surface p-5 xl:sticky xl:top-6 xl:max-h-[calc(100vh-3rem)] xl:overflow-y-auto">
          <h2 className="font-serif text-xl font-medium text-ink">
            {sageSel === "new" ? "New Stoic Sage" : `Edit ${sName}`}
          </h2>
          <form
            className="mt-4 space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!sName.trim() || !sEpithet.trim() || !sLifespan.trim() || !sBio.trim() || !sFocus.trim()) {
                return;
              }
              setSaving(true);
              try {
                const savedId = await onSavePhilosopher(
                  sageSel === "new" ? "new" : (activeSage?.id ?? "new"),
                  {
                    slug: sSlug.trim(),
                    name: sName.trim(),
                    shortName: sShort.trim() || sName.trim(),
                    roleEpithet: sEpithet.trim(),
                    era: sEra,
                    eraLabel: sEraLabel.trim() || (ERA_DEFAULT_LABELS[sEra] ?? "LATE ROMAN"),
                    originCity: sOrigin.trim() || null,
                    lifespan: sLifespan.trim(),
                    sortYear: Number(sSortYear) || 0,
                    bio: sBio.trim(),
                    coreFocus: sFocus.trim(),
                    spotlightQuote: sSpotlightQuote.trim() || null,
                    spotlightQuoteRef: sSpotlightQuoteRef.trim() || null,
                    masterpieceLabel: activeSage?.masterpieceLabel ?? "MASTERPIECE",
                    masterpieceTitle: sMasterpieceTitle.trim() || null,
                    masterpieceMeta: activeSage?.masterpieceMeta ?? null,
                    isSpotlight: sSpotlight,
                  }
                );
                setSageSel(savedId);
              } finally {
                setSaving(false);
              }
            }}
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="s-name" className="block text-[11px] font-medium text-ink-muted">
                  Full Name
                </label>
                <input
                  id="s-name"
                  type="text"
                  required
                  maxLength={120}
                  value={sName}
                  onChange={(e) => setSName(e.target.value)}
                  placeholder="Marcus Aurelius"
                  className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
                />
              </div>
              <div>
                <label htmlFor="s-short" className="block text-[11px] font-medium text-ink-muted">
                  Short Name
                </label>
                <input
                  id="s-short"
                  type="text"
                  maxLength={64}
                  value={sShort}
                  onChange={(e) => setSShort(e.target.value)}
                  placeholder="Marcus"
                  className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="s-epithet" className="block text-[11px] font-medium text-ink-muted">
                  Epithet
                </label>
                <input
                  id="s-epithet"
                  type="text"
                  required
                  maxLength={100}
                  value={sEpithet}
                  onChange={(e) => setSEpithet(e.target.value)}
                  placeholder="THE EMPEROR"
                  className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
                />
              </div>
              <div>
                <label htmlFor="s-slug" className="block text-[11px] font-medium text-ink-muted">
                  Slug (auto if blank)
                </label>
                <input
                  id="s-slug"
                  type="text"
                  maxLength={64}
                  value={sSlug}
                  onChange={(e) => setSSlug(e.target.value)}
                  placeholder="marcus-aurelius"
                  className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="s-era" className="block text-[11px] font-medium text-ink-muted">
                  Era
                </label>
                <select
                  id="s-era"
                  value={sEra}
                  onChange={(e) => {
                    const nextEra = e.target.value;
                    setSEra(nextEra);
                    setSEraLabel(ERA_DEFAULT_LABELS[nextEra] ?? "LATE ROMAN");
                  }}
                  className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-2.5 py-2 text-xs text-ink"
                >
                  <option value="EARLY_STOA">EARLY_STOA</option>
                  <option value="MIDDLE_STOA">MIDDLE_STOA</option>
                  <option value="LATE_ROMAN">LATE_ROMAN</option>
                </select>
              </div>
              <div>
                <label htmlFor="s-eralabel" className="block text-[11px] font-medium text-ink-muted">
                  Era Display Label
                </label>
                <input
                  id="s-eralabel"
                  type="text"
                  required
                  maxLength={64}
                  value={sEraLabel}
                  onChange={(e) => setSEraLabel(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="s-life" className="block text-[11px] font-medium text-ink-muted">
                  Lifespan
                </label>
                <input
                  id="s-life"
                  type="text"
                  required
                  maxLength={64}
                  value={sLifespan}
                  onChange={(e) => setSLifespan(e.target.value)}
                  placeholder="121 - 180 AD"
                  className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
                />
              </div>
              <div>
                <label htmlFor="s-city" className="block text-[11px] font-medium text-ink-muted">
                  Origin City
                </label>
                <input
                  id="s-city"
                  type="text"
                  maxLength={100}
                  value={sOrigin}
                  onChange={(e) => setSOrigin(e.target.value)}
                  placeholder="Rome"
                  className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
                />
              </div>
              <div>
                <label htmlFor="s-year" className="block text-[11px] font-medium text-ink-muted">
                  Sort Year
                </label>
                <input
                  id="s-year"
                  type="number"
                  value={sSortYear}
                  onChange={(e) => setSSortYear(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
                />
              </div>
            </div>

            <div>
              <label htmlFor="s-master" className="block text-[11px] font-medium text-ink-muted">
                Masterpiece Title
              </label>
              <input
                id="s-master"
                type="text"
                maxLength={160}
                value={sMasterpieceTitle}
                onChange={(e) => setSMasterpieceTitle(e.target.value)}
                placeholder="Meditations"
                className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
              />
            </div>

            <div>
              <label htmlFor="s-quote" className="block text-[11px] font-medium text-ink-muted">
                Guiding Maxim (Spotlight Quote)
              </label>
              <input
                id="s-quote"
                type="text"
                maxLength={2000}
                value={sSpotlightQuote}
                onChange={(e) => setSSpotlightQuote(e.target.value)}
                placeholder="Guiding quote..."
                className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
              />
            </div>

            <div>
              <label htmlFor="s-bio" className="block text-[11px] font-medium text-ink-muted">
                Biography
              </label>
              <textarea
                id="s-bio"
                rows={2}
                required
                maxLength={8000}
                value={sBio}
                onChange={(e) => setSBio(e.target.value)}
                placeholder="Biography..."
                className="mt-1 w-full rounded-xl border border-stone-border bg-parchment p-2.5 text-xs text-ink"
              />
            </div>

            <div>
              <label htmlFor="s-focus" className="block text-[11px] font-medium text-ink-muted">
                Core Philosophical Focus
              </label>
              <textarea
                id="s-focus"
                rows={2}
                required
                maxLength={4000}
                value={sFocus}
                onChange={(e) => setSFocus(e.target.value)}
                placeholder="Core philosophical focus..."
                className="mt-1 w-full rounded-xl border border-stone-border bg-parchment p-2.5 text-xs text-ink"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-ink-secondary">
              <input
                type="checkbox"
                checked={sSpotlight}
                onChange={(e) => setSSpotlight(e.target.checked)}
              />
              Set as Spotlight Sage
            </label>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={saving || deleting}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-bronze py-2.5 text-xs font-semibold text-surface hover:bg-bronze-hover disabled:opacity-60"
              >
                <CloudUpload className="h-4 w-4" />
                {saving ? "Saving..." : "Save Sage to MySQL"}
              </button>
              {sageSel !== "new" && activeSage && (
                <button
                  type="button"
                  disabled={saving || deleting}
                  aria-label="Delete philosopher"
                  onClick={() => {
                    const worksCount = data.works.filter(
                      (w) => w.philosopherId === activeSage.id
                    ).length;
                    const quotesCount = data.quotes.filter(
                      (qu) => qu.philosopherId === activeSage.id
                    ).length;
                    const curationsCount = data.curations.filter(
                      (cu) => cu.philosopherId === activeSage.id
                    ).length;
                    setDeleteTarget({
                      entityLabel: "Stoic Philosopher",
                      name: activeSage.name,
                      requireTypedName: true,
                      cascadeSummary: `Severe cascade impact: permanently deletes ${worksCount} work(s), all associated passages, ${quotesCount} quote(s), ${curationsCount} curation(s), and linked practitioner progress.`,
                      onConfirm: async () => {
                        setDeleting(true);
                        try {
                          await onDeletePhilosopher(activeSage.id);
                          setSageSel(
                            data.philosophers.find((p) => p.id !== activeSage.id)?.id ?? "new"
                          );
                        } finally {
                          setDeleting(false);
                        }
                      },
                    });
                  }}
                  className="rounded-xl border border-stone-border bg-parchment p-2.5 text-ink-muted hover:text-red-700 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </form>
        </aside>
      </div>
    );
  }

  if (section === "anthologies") {
    return (
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <ConfirmDeleteModal
          target={deleteTarget}
          busy={deleting}
          onClose={() => setDeleteTarget(null)}
        />

        <section className="space-y-3">
          {filteredAnthologies.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setAnthSel(item.id)}
              className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${
                anthSel !== "new" && activeAnth?.id === item.id
                  ? "border-bronze bg-surface"
                  : "border-stone-border bg-surface/80 hover:border-bronze/50"
              }`}
            >
              <div>
                <div className="font-serif text-lg font-medium text-ink">{item.title}</div>
                <div className="text-xs text-ink-muted">{item.subtitleMeta}</div>
              </div>
              <span className="rounded-full bg-terracotta-wash px-2.5 py-0.5 text-xs font-semibold text-bronze">
                {item.curatedCount} passages
              </span>
            </button>
          ))}
          {filteredAnthologies.length === 0 && (
            <div className="rounded-2xl border border-stone-border bg-surface p-8 text-center text-sm text-ink-muted">
              No anthologies match the current search.
            </div>
          )}
        </section>

        <aside className="rounded-2xl border border-stone-border bg-surface p-5 xl:sticky xl:top-6 xl:max-h-[calc(100vh-3rem)] xl:overflow-y-auto">
          <h2 className="font-serif text-xl font-medium text-ink">
            {anthSel === "new" ? "New Anthology" : "Edit Anthology"}
          </h2>
          <form
            className="mt-4 space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!aTitle.trim() || !aSubtitle.trim()) return;
              setSaving(true);
              try {
                const savedId = await onSaveAnthology(
                  anthSel === "new" ? "new" : (activeAnth?.id ?? "new"),
                  {
                    slug: aSlug.trim(),
                    title: aTitle.trim(),
                    subtitleMeta: aSubtitle.trim(),
                    description: aDesc.trim() || null,
                    iconKey: aIcon,
                    curatedCount: aCount,
                    sortOrder: aSortOrder,
                  }
                );
                setAnthSel(savedId);
              } finally {
                setSaving(false);
              }
            }}
          >
            <div>
              <label htmlFor="a-title" className="block text-[11px] font-medium text-ink-muted">
                Title
              </label>
              <input
                id="a-title"
                type="text"
                required
                maxLength={160}
                value={aTitle}
                onChange={(e) => setATitle(e.target.value)}
                placeholder="Anthology title"
                className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
              />
            </div>

            <div>
              <label htmlFor="a-slug" className="block text-[11px] font-medium text-ink-muted">
                Slug (auto if blank)
              </label>
              <input
                id="a-slug"
                type="text"
                maxLength={100}
                value={aSlug}
                onChange={(e) => setASlug(e.target.value)}
                placeholder="the-art-of-inner-freedom"
                className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
              />
            </div>

            <div>
              <label htmlFor="a-sub" className="block text-[11px] font-medium text-ink-muted">
                Subtitle Metadata
              </label>
              <input
                id="a-sub"
                type="text"
                required
                maxLength={180}
                value={aSubtitle}
                onChange={(e) => setASubtitle(e.target.value)}
                placeholder="5 curated passages • Seneca"
                className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="a-icon" className="block text-[11px] font-medium text-ink-muted">
                  Icon
                </label>
                <select
                  id="a-icon"
                  value={aIcon}
                  onChange={(e) => setAIcon(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-2 py-2 text-xs text-ink"
                >
                  <option value="heart-hand">Heart &amp; Hand</option>
                  <option value="sun">Sun</option>
                  <option value="scale">Scale</option>
                  <option value="scroll">Scroll</option>
                </select>
              </div>
              <div>
                <label htmlFor="a-count" className="block text-[11px] font-medium text-ink-muted">
                  Passages
                </label>
                <input
                  id="a-count"
                  type="number"
                  min={1}
                  max={65535}
                  required
                  value={aCount}
                  onChange={(e) => setACount(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
                />
              </div>
              <div>
                <label htmlFor="a-order" className="block text-[11px] font-medium text-ink-muted">
                  Sort Order
                </label>
                <input
                  id="a-order"
                  type="number"
                  min={1}
                  max={65535}
                  required
                  value={aSortOrder}
                  onChange={(e) => setASortOrder(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
                />
              </div>
            </div>

            <div>
              <label htmlFor="a-desc" className="block text-[11px] font-medium text-ink-muted">
                Description
              </label>
              <textarea
                id="a-desc"
                rows={3}
                maxLength={4000}
                value={aDesc}
                onChange={(e) => setADesc(e.target.value)}
                placeholder="Description..."
                className="mt-1 w-full rounded-xl border border-stone-border bg-parchment p-2.5 text-xs text-ink"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={saving || deleting}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-bronze py-2.5 text-xs font-semibold text-surface hover:bg-bronze-hover disabled:opacity-60"
              >
                <CloudUpload className="h-4 w-4" />
                {saving ? "Saving..." : "Save Anthology to MySQL"}
              </button>
              {anthSel !== "new" && activeAnth && (
                <button
                  type="button"
                  disabled={saving || deleting}
                  aria-label="Delete anthology"
                  onClick={() =>
                    setDeleteTarget({
                      entityLabel: "Anthology",
                      name: activeAnth.title,
                      cascadeSummary:
                        "Deletes this thematic anthology curation from anthologies. The underlying passages remain intact.",
                      onConfirm: async () => {
                        setDeleting(true);
                        try {
                          await onDeleteAnthology(activeAnth.id);
                          setAnthSel(
                            data.anthologies.find((a) => a.id !== activeAnth.id)?.id ?? "new"
                          );
                        } finally {
                          setDeleting(false);
                        }
                      },
                    })
                  }
                  className="rounded-xl border border-stone-border bg-parchment p-2.5 text-ink-muted hover:text-red-700 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </form>
        </aside>
      </div>
    );
  }

  // Tags section
  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      <ConfirmDeleteModal
        target={deleteTarget}
        busy={deleting}
        onClose={() => setDeleteTarget(null)}
      />

      <section className="rounded-2xl border border-stone-border bg-surface p-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {filteredTags.map((tag) => (
            <div
              key={tag.id}
              className="flex items-center justify-between rounded-xl border border-stone-border bg-parchment px-3.5 py-2.5"
            >
              <div>
                <div className="text-sm font-semibold text-ink">#{tag.name}</div>
                <div className="text-[11px] text-ink-muted">
                  {tag.category} • {tag.usageCount} quotes
                </div>
              </div>
              <button
                type="button"
                disabled={saving || deleting}
                onClick={() =>
                  setDeleteTarget({
                    entityLabel: "Tag",
                    name: `#${tag.name}`,
                    cascadeSummary: `Removes #${tag.name} from ${tag.usageCount} linked quote(s). Quotes themselves remain intact.`,
                    onConfirm: async () => {
                      setDeleting(true);
                      try {
                        await onDeleteTag(tag.id);
                      } finally {
                        setDeleting(false);
                      }
                    },
                  })
                }
                aria-label={`Delete ${tag.name}`}
                className="rounded-lg p-1.5 text-ink-muted hover:text-red-700 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {filteredTags.length === 0 && (
            <div className="col-span-full py-8 text-center text-sm text-ink-muted">
              No tags match the current search.
            </div>
          )}
        </div>
      </section>

      <aside className="rounded-2xl border border-stone-border bg-surface p-5 xl:sticky xl:top-6">
        <h2 className="font-serif text-xl font-medium text-ink">Create Tag</h2>
        <form
          className="mt-4 space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newTagName.trim()) return;
            setSaving(true);
            try {
              await onCreateTag({ name: newTagName.trim(), category: newTagCat });
              setNewTagName("");
            } finally {
              setSaving(false);
            }
          }}
        >
          <div>
            <label htmlFor="t-name" className="block text-[11px] font-medium text-ink-muted">
              Tag Name
            </label>
            <input
              ref={tagInputRef}
              id="t-name"
              type="text"
              required
              maxLength={64}
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              placeholder="e.g. Equanimity"
              className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
            />
          </div>
          <div>
            <label htmlFor="t-cat" className="block text-[11px] font-medium text-ink-muted">
              Category
            </label>
            <select
              id="t-cat"
              value={newTagCat}
              onChange={(e) => setNewTagCat(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-2.5 py-2 text-xs text-ink"
            >
              <option value="THEME">THEME</option>
              <option value="VIRTUE">VIRTUE</option>
              <option value="DISCIPLINE">DISCIPLINE</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={saving || deleting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-bronze py-2.5 text-xs font-semibold text-surface hover:bg-bronze-hover disabled:opacity-60"
          >
            <CloudUpload className="h-4 w-4" />
            {saving ? "Creating..." : "Create Tag in MySQL"}
          </button>
        </form>
      </aside>
    </div>
  );
};
