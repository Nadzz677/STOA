import React, { useEffect, useMemo, useState } from "react";
import { CloudUpload, Plus, Trash2 } from "lucide-react";
import type {
  AdminDashboardResponseDto,
  AdminSection,
  CreateTagRequest,
  UpsertAnthologyRequest,
  UpsertPassageRequest,
  UpsertPhilosopherRequest,
  UpsertQuoteRequest,
} from "../types/admin";
import { statusPillClass, virtuePillClass } from "./CurationWorkspace";

interface CatalogWorkspacesProps {
  section: Exclude<AdminSection, "curations">;
  data: AdminDashboardResponseDto;
  searchQuery: string;
  createNonce: number;
  onJumpSection: (section: AdminSection, curationId?: number) => void;
  onSaveQuote: (id: number | "new", payload: UpsertQuoteRequest) => Promise<void>;
  onDeleteQuote: (id: number) => Promise<void>;
  onSavePassage: (id: number | "new", payload: UpsertPassageRequest) => Promise<void>;
  onDeletePassage: (id: number) => Promise<void>;
  onSavePhilosopher: (id: number | "new", payload: UpsertPhilosopherRequest) => Promise<void>;
  onDeletePhilosopher: (id: number) => Promise<void>;
  onSaveAnthology: (id: number | "new", payload: UpsertAnthologyRequest) => Promise<void>;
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

export const CatalogWorkspaces: React.FC<CatalogWorkspacesProps> = ({
  section,
  data,
  searchQuery,
  createNonce,
  onJumpSection,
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

  // Selected IDs per tab
  const [quoteSel, setQuoteSel] = useState<number | "new">(data.quotes[0]?.id ?? "new");
  const [passageSel, setPassageSel] = useState<number | "new">(data.passages[0]?.id ?? "new");
  const [sageSel, setSageSel] = useState<number | "new">(data.philosophers[0]?.id ?? "new");
  const [anthSel, setAnthSel] = useState<number | "new">(data.anthologies[0]?.id ?? "new");

  useEffect(() => {
    if (createNonce === 0) return;
    if (section === "quotes") setQuoteSel("new");
    if (section === "passages") setPassageSel("new");
    if (section === "philosophers") setSageSel("new");
    if (section === "anthologies") setAnthSel("new");
  }, [createNonce, section]);

  // Quote Form
  const activeQuote =
    quoteSel === "new" ? null : data.quotes.find((item) => item.id === quoteSel) ?? data.quotes[0] ?? null;
  const [qPhilId, setQPhilId] = useState(1);
  const [qCitation, setQCitation] = useState("");
  const [qSubtitle, setQSubtitle] = useState("");
  const [qBody, setQBody] = useState("");
  const [qVirtue, setQVirtue] = useState("WISDOM");
  const [qEditors, setQEditors] = useState(false);
  const [qTagIds, setQTagIds] = useState<number[]>([]);

  useEffect(() => {
    if (quoteSel === "new") {
      setQPhilId(data.philosophers[0]?.id ?? 1);
      setQCitation("");
      setQSubtitle("");
      setQBody("");
      setQVirtue("WISDOM");
      setQEditors(false);
      setQTagIds([]);
    } else if (activeQuote) {
      setQPhilId(activeQuote.philosopherId);
      setQCitation(activeQuote.citation);
      setQSubtitle(activeQuote.sourceSubtitle ?? "");
      setQBody(activeQuote.body);
      setQVirtue(activeQuote.virtue);
      setQEditors(activeQuote.isEditorsAxiom);
      setQTagIds(activeQuote.tags.map((t) => t.id));
    }
  }, [quoteSel, activeQuote, data.philosophers]);

  // Passage Form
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

  useEffect(() => {
    if (passageSel === "new") {
      setPWorkId(data.works[0]?.id ?? 1);
      setPSectionRef("");
      setPTitle("");
      setPExcerpt("");
      setPBody("");
      setPMinutes(3);
      setPCategory("RESILIENCE");
    } else if (activePassage) {
      setPWorkId(activePassage.workId);
      setPSectionRef(activePassage.sectionRef);
      setPTitle(activePassage.title);
      setPExcerpt(activePassage.excerpt);
      setPBody(activePassage.bodyText);
      setPMinutes(activePassage.estimatedReadMinutes);
      setPCategory(activePassage.category);
    }
  }, [passageSel, activePassage, data.works]);

  // Philosopher Form
  const activeSage =
    sageSel === "new"
      ? null
      : data.philosophers.find((item) => item.id === sageSel) ?? data.philosophers[0] ?? null;
  const [sName, setSName] = useState("");
  const [sShort, setSShort] = useState("");
  const [sEpithet, setSEpithet] = useState("");
  const [sEra, setSEra] = useState("LATE_ROMAN");
  const [sEraLabel, setSEraLabel] = useState("Late Roman");
  const [sLifespan, setSLifespan] = useState("");
  const [sOrigin, setSOrigin] = useState("");
  const [sBio, setSBio] = useState("");
  const [sFocus, setSFocus] = useState("");
  const [sSpotlight, setSSpotlight] = useState(false);

  useEffect(() => {
    if (sageSel === "new") {
      setSName("");
      setSShort("");
      setSEpithet("STOIC SAGE");
      setSEra("LATE_ROMAN");
      setSEraLabel("LATE ROMAN");
      setSLifespan("");
      setSOrigin("");
      setSBio("");
      setSFocus("");
      setSSpotlight(false);
    } else if (activeSage) {
      setSName(activeSage.name);
      setSShort(activeSage.shortName);
      setSEpithet(activeSage.roleEpithet);
      setSEra(activeSage.era);
      setSEraLabel(activeSage.eraLabel);
      setSLifespan(activeSage.lifespan);
      setSOrigin(activeSage.originCity ?? "");
      setSBio(activeSage.bio);
      setSFocus(activeSage.coreFocus);
      setSSpotlight(activeSage.isSpotlight);
    }
  }, [sageSel, activeSage]);

  // Anthology Form
  const activeAnth =
    anthSel === "new"
      ? null
      : data.anthologies.find((item) => item.id === anthSel) ?? data.anthologies[0] ?? null;
  const [aTitle, setATitle] = useState("");
  const [aSubtitle, setASubtitle] = useState("");
  const [aDesc, setADesc] = useState("");
  const [aIcon, setAIcon] = useState("scroll");
  const [aCount, setACount] = useState(4);

  useEffect(() => {
    if (anthSel === "new") {
      setATitle("");
      setASubtitle("");
      setADesc("");
      setAIcon("sun");
      setACount(4);
    } else if (activeAnth) {
      setATitle(activeAnth.title);
      setASubtitle(activeAnth.subtitleMeta);
      setADesc(activeAnth.description ?? "");
      setAIcon(activeAnth.iconKey);
      setACount(activeAnth.curatedCount);
    }
  }, [anthSel, activeAnth]);

  // New Tag Form
  const [newTagName, setNewTagName] = useState("");
  const [newTagCat, setNewTagCat] = useState("THEME");

  const filteredQuotes = useMemo(
    () =>
      data.quotes.filter(
        (item) =>
          !q ||
          item.body.toLowerCase().includes(q) ||
          item.philosopherName.toLowerCase().includes(q) ||
          item.citation.toLowerCase().includes(q)
      ),
    [data.quotes, q]
  );

  const filteredPassages = useMemo(
    () =>
      data.passages.filter(
        (item) =>
          !q ||
          item.title.toLowerCase().includes(q) ||
          item.workTitle.toLowerCase().includes(q) ||
          item.philosopherName.toLowerCase().includes(q)
      ),
    [data.passages, q]
  );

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
            {data.curations.map((c) => (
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
                  {c.status}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-stone-border bg-surface p-5">
          <h2 className="font-serif text-xl font-medium text-ink">Canon Inventory</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Direct overview of records persisted in MySQL `stoa_db`.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {[
              { label: "Stoic Sages", value: data.metrics.totalPhilosophers, target: "philosophers" as const },
              { label: "Canonical Passages", value: data.metrics.totalPassages, target: "passages" as const },
              { label: "Quotes Compendium", value: data.metrics.totalQuotes, target: "quotes" as const },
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
    return (
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_390px]">
        <section className="overflow-hidden rounded-2xl border border-stone-border bg-surface">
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
              {filteredQuotes.map((item) => (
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
                      {item.virtue}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-semibold text-ink-secondary">
                    {item.favoritesCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <aside className="rounded-2xl border border-stone-border bg-surface p-5">
          <h2 className="font-serif text-xl font-medium text-ink">
            {quoteSel === "new" ? "New Quote" : "Edit Quote"}
          </h2>
          <form
            className="mt-4 space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              setSaving(true);
              try {
                await onSaveQuote(quoteSel === "new" ? "new" : (activeQuote?.id ?? "new"), {
                  philosopherId: qPhilId,
                  workId: null,
                  citation: qCitation,
                  sourceSubtitle: qSubtitle.trim() || null,
                  body: qBody,
                  virtue: qVirtue,
                  virtueGreek: GREEK_FOR_VIRTUE[qVirtue] ?? "Phronesis",
                  isEditorsAxiom: qEditors,
                  tagIds: qTagIds,
                });
              } finally {
                setSaving(false);
              }
            }}
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-ink-muted">Philosopher</label>
                <select
                  value={qPhilId}
                  onChange={(e) => setQPhilId(Number(e.target.value))}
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
                <label className="block text-[11px] font-medium text-ink-muted">Virtue</label>
                <select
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

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={qCitation}
                onChange={(e) => setQCitation(e.target.value)}
                placeholder="MEDITATIONS IV.3"
                className="rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
              />
              <input
                type="text"
                value={qSubtitle}
                onChange={(e) => setQSubtitle(e.target.value)}
                placeholder="Subtitle (optional)"
                className="rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
              />
            </div>

            <textarea
              rows={3}
              required
              value={qBody}
              onChange={(e) => setQBody(e.target.value)}
              placeholder="Quote body..."
              className="w-full rounded-xl border border-stone-border bg-parchment p-3 font-serif text-sm italic text-ink"
            />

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
                disabled={saving}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-bronze py-2.5 text-xs font-semibold text-surface hover:bg-bronze-hover disabled:opacity-60"
              >
                <CloudUpload className="h-4 w-4" />
                {saving ? "Saving..." : "Save Quote to MySQL"}
              </button>
              {quoteSel !== "new" && activeQuote && (
                <button
                  type="button"
                  onClick={() => onDeleteQuote(activeQuote.id)}
                  className="rounded-xl border border-stone-border bg-parchment p-2.5 text-ink-muted hover:text-red-700"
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
    return (
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_390px]">
        <section className="overflow-hidden rounded-2xl border border-stone-border bg-surface">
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
              {filteredPassages.map((item) => (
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
                    <div className="text-[11px] text-ink-muted">{item.sectionRef}</div>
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
            </tbody>
          </table>
        </section>

        <aside className="rounded-2xl border border-stone-border bg-surface p-5">
          <h2 className="font-serif text-xl font-medium text-ink">
            {passageSel === "new" ? "New Passage" : "Edit Passage"}
          </h2>
          <form
            className="mt-4 space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              setSaving(true);
              try {
                await onSavePassage(
                  passageSel === "new" ? "new" : (activePassage?.id ?? "new"),
                  {
                    workId: pWorkId,
                    sectionRef: pSectionRef,
                    title: pTitle,
                    excerpt: pExcerpt,
                    bodyText: pBody,
                    estimatedReadMinutes: pMinutes,
                    category: pCategory,
                    sequenceOrder: 1,
                    isDailyDiscourse: false,
                  }
                );
              } finally {
                setSaving(false);
              }
            }}
          >
            <div className="grid grid-cols-2 gap-3">
              <select
                value={pWorkId}
                onChange={(e) => setPWorkId(Number(e.target.value))}
                className="rounded-xl border border-stone-border bg-parchment px-2.5 py-2 text-xs text-ink"
              >
                {data.works.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.title}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={pCategory}
                onChange={(e) => setPCategory(e.target.value)}
                placeholder="RESILIENCE"
                className="rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
              />
            </div>
            <div className="grid grid-cols-[1fr_90px] gap-3">
              <input
                type="text"
                required
                value={pSectionRef}
                onChange={(e) => setPSectionRef(e.target.value)}
                placeholder="Book IV.3"
                className="rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
              />
              <input
                type="number"
                min={1}
                value={pMinutes}
                onChange={(e) => setPMinutes(Number(e.target.value))}
                className="rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
              />
            </div>
            <input
              type="text"
              required
              value={pTitle}
              onChange={(e) => setPTitle(e.target.value)}
              placeholder="Passage title"
              className="w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
            />
            <textarea
              rows={2}
              required
              value={pExcerpt}
              onChange={(e) => setPExcerpt(e.target.value)}
              placeholder="Short excerpt..."
              className="w-full rounded-xl border border-stone-border bg-parchment p-2.5 font-serif text-xs italic text-ink"
            />
            <textarea
              rows={5}
              required
              value={pBody}
              onChange={(e) => setPBody(e.target.value)}
              placeholder="Full passage body..."
              className="w-full rounded-xl border border-stone-border bg-parchment p-2.5 text-xs text-ink"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={saving}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-bronze py-2.5 text-xs font-semibold text-surface hover:bg-bronze-hover disabled:opacity-60"
              >
                <CloudUpload className="h-4 w-4" />
                {saving ? "Saving..." : "Save Passage to MySQL"}
              </button>
              {passageSel !== "new" && activePassage && (
                <button
                  type="button"
                  onClick={() => onDeletePassage(activePassage.id)}
                  className="rounded-xl border border-stone-border bg-parchment p-2.5 text-ink-muted hover:text-red-700"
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

  if (section === "philosophers") {
    return (
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_390px]">
        <section className="overflow-hidden rounded-2xl border border-stone-border bg-surface">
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
              {data.philosophers.map((p) => (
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
            </tbody>
          </table>
        </section>

        <aside className="rounded-2xl border border-stone-border bg-surface p-5">
          <h2 className="font-serif text-xl font-medium text-ink">
            {sageSel === "new" ? "New Stoic Sage" : `Edit ${sName}`}
          </h2>
          <form
            className="mt-4 space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              setSaving(true);
              try {
                await onSavePhilosopher(sageSel === "new" ? "new" : (activeSage?.id ?? "new"), {
                  slug: activeSage?.slug ?? "",
                  name: sName,
                  shortName: sShort || sName,
                  roleEpithet: sEpithet,
                  era: sEra,
                  eraLabel: sEraLabel,
                  originCity: sOrigin.trim() || null,
                  lifespan: sLifespan,
                  sortYear: activeSage?.sortYear ?? 100,
                  bio: sBio,
                  coreFocus: sFocus,
                  spotlightQuote: activeSage?.spotlightQuote ?? null,
                  spotlightQuoteRef: activeSage?.spotlightQuoteRef ?? null,
                  masterpieceLabel: activeSage?.masterpieceLabel ?? null,
                  masterpieceTitle: activeSage?.masterpieceTitle ?? null,
                  masterpieceMeta: activeSage?.masterpieceMeta ?? null,
                  isSpotlight: sSpotlight,
                });
              } finally {
                setSaving(false);
              }
            }}
          >
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={sName}
                onChange={(e) => setSName(e.target.value)}
                placeholder="Full name"
                className="rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
              />
              <input
                type="text"
                required
                value={sEpithet}
                onChange={(e) => setSEpithet(e.target.value)}
                placeholder="Epithet"
                className="rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={sEra}
                onChange={(e) => setSEra(e.target.value)}
                className="rounded-xl border border-stone-border bg-parchment px-2.5 py-2 text-xs text-ink"
              >
                <option value="EARLY_STOA">EARLY_STOA</option>
                <option value="MIDDLE_STOA">MIDDLE_STOA</option>
                <option value="LATE_ROMAN">LATE_ROMAN</option>
              </select>
              <input
                type="text"
                required
                value={sLifespan}
                onChange={(e) => setSLifespan(e.target.value)}
                placeholder="121 - 180 AD"
                className="rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
              />
            </div>
            <textarea
              rows={2}
              required
              value={sBio}
              onChange={(e) => setSBio(e.target.value)}
              placeholder="Biography..."
              className="w-full rounded-xl border border-stone-border bg-parchment p-2.5 text-xs text-ink"
            />
            <textarea
              rows={2}
              required
              value={sFocus}
              onChange={(e) => setSFocus(e.target.value)}
              placeholder="Core philosophical focus..."
              className="w-full rounded-xl border border-stone-border bg-parchment p-2.5 text-xs text-ink"
            />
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
                disabled={saving}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-bronze py-2.5 text-xs font-semibold text-surface hover:bg-bronze-hover disabled:opacity-60"
              >
                <CloudUpload className="h-4 w-4" />
                {saving ? "Saving..." : "Save Sage to MySQL"}
              </button>
              {sageSel !== "new" && activeSage && (
                <button
                  type="button"
                  onClick={() => onDeletePhilosopher(activeSage.id)}
                  className="rounded-xl border border-stone-border bg-parchment p-2.5 text-ink-muted hover:text-red-700"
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
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_390px]">
        <section className="space-y-3">
          {data.anthologies.map((item) => (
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
        </section>

        <aside className="rounded-2xl border border-stone-border bg-surface p-5">
          <h2 className="font-serif text-xl font-medium text-ink">
            {anthSel === "new" ? "New Anthology" : "Edit Anthology"}
          </h2>
          <form
            className="mt-4 space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              setSaving(true);
              try {
                await onSaveAnthology(anthSel === "new" ? "new" : (activeAnth?.id ?? "new"), {
                  slug: activeAnth?.slug ?? "",
                  title: aTitle,
                  subtitleMeta: aSubtitle,
                  description: aDesc.trim() || null,
                  iconKey: aIcon,
                  curatedCount: aCount,
                  sortOrder: 1,
                });
              } finally {
                setSaving(false);
              }
            }}
          >
            <input
              type="text"
              required
              value={aTitle}
              onChange={(e) => setATitle(e.target.value)}
              placeholder="Anthology title"
              className="w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
            />
            <input
              type="text"
              required
              value={aSubtitle}
              onChange={(e) => setASubtitle(e.target.value)}
              placeholder="5 curated passages • Seneca"
              className="w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={aIcon}
                onChange={(e) => setAIcon(e.target.value)}
                className="rounded-xl border border-stone-border bg-parchment px-2.5 py-2 text-xs text-ink"
              >
                <option value="heart-hand">Heart &amp; Hand</option>
                <option value="sun">Sun</option>
                <option value="scale">Scale</option>
                <option value="scroll">Scroll</option>
              </select>
              <input
                type="number"
                min={1}
                value={aCount}
                onChange={(e) => setACount(Number(e.target.value))}
                className="rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
              />
            </div>
            <textarea
              rows={3}
              value={aDesc}
              onChange={(e) => setADesc(e.target.value)}
              placeholder="Description..."
              className="w-full rounded-xl border border-stone-border bg-parchment p-2.5 text-xs text-ink"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={saving}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-bronze py-2.5 text-xs font-semibold text-surface hover:bg-bronze-hover disabled:opacity-60"
              >
                <CloudUpload className="h-4 w-4" />
                {saving ? "Saving..." : "Save Anthology to MySQL"}
              </button>
              {anthSel !== "new" && activeAnth && (
                <button
                  type="button"
                  onClick={() => onDeleteAnthology(activeAnth.id)}
                  className="rounded-xl border border-stone-border bg-parchment p-2.5 text-ink-muted hover:text-red-700"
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
      <section className="rounded-2xl border border-stone-border bg-surface p-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {data.tags.map((tag) => (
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
                onClick={() => onDeleteTag(tag.id)}
                aria-label={`Delete ${tag.name}`}
                className="rounded-lg p-1.5 text-ink-muted hover:text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      <aside className="rounded-2xl border border-stone-border bg-surface p-5">
        <h2 className="font-serif text-xl font-medium text-ink">Create Tag</h2>
        <form
          className="mt-4 space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newTagName.trim()) return;
            setSaving(true);
            try {
              await onCreateTag({ name: newTagName, category: newTagCat });
              setNewTagName("");
            } finally {
              setSaving(false);
            }
          }}
        >
          <input
            type="text"
            required
            value={newTagName}
            onChange={(e) => setNewTagName(e.target.value)}
            placeholder="e.g. Equanimity"
            className="w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink"
          />
          <select
            value={newTagCat}
            onChange={(e) => setNewTagCat(e.target.value)}
            className="w-full rounded-xl border border-stone-border bg-parchment px-2.5 py-2 text-xs text-ink"
          >
            <option value="THEME">THEME</option>
            <option value="VIRTUE">VIRTUE</option>
            <option value="DISCIPLINE">DISCIPLINE</option>
          </select>
          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-bronze py-2.5 text-xs font-semibold text-surface hover:bg-bronze-hover disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {saving ? "Adding..." : "Add Tag to MySQL"}
          </button>
        </form>
      </aside>
    </div>
  );
};
