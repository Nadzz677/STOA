import React, { useEffect, useMemo, useState } from "react";
import { BookOpen, CloudUpload, Trash2 } from "lucide-react";
import type {
  DailyCurationDto,
  PhilosopherProfileDto,
  UpsertCurationRequest,
  WorkCardDto,
} from "../types/admin";
import { ConfirmDeleteModal, type DeleteConfirmTarget } from "./ConfirmDeleteModal";

interface CurationWorkspaceProps {
  curations: DailyCurationDto[];
  philosophers: PhilosopherProfileDto[];
  works: WorkCardDto[];
  searchQuery: string;
  selectedId: number | "new" | null;
  onSelect: (id: number | "new") => void;
  onSave: (id: number | "new", payload: UpsertCurationRequest) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

const VIRTUE_OPTIONS = [
  { value: "TEMPERANCE", greek: "Sophrosyne", label: "Temperance (Sophrosyne)" },
  { value: "WISDOM", greek: "Phronesis", label: "Wisdom (Phronesis)" },
  { value: "COURAGE", greek: "Andreia", label: "Courage (Andreia)" },
  { value: "JUSTICE", greek: "Dikaiosyne", label: "Justice (Dikaiosyne)" },
] as const;

export function virtuePillClass(virtue: string): string {
  switch (virtue.toUpperCase()) {
    case "TEMPERANCE":
      return "bg-sky-50 text-sky-700 border-sky-200";
    case "WISDOM":
      return "bg-violet-50 text-violet-700 border-violet-200";
    case "COURAGE":
      return "bg-rose-50 text-rose-700 border-rose-200";
    case "JUSTICE":
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
    default:
      return "bg-stone-recessed text-ink-secondary border-stone-border";
  }
}

export function statusPillClass(status: string): string {
  switch (status.toUpperCase()) {
    case "PUBLISHED":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "SCHEDULED":
      return "bg-amber-50 text-amber-800 border-amber-200";
    default:
      return "bg-stone-recessed text-ink-muted border-stone-border";
  }
}

function formatShortDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

export function formatTitleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

export const CurationWorkspace: React.FC<CurationWorkspaceProps> = ({
  curations,
  philosophers,
  works,
  searchQuery,
  selectedId,
  onSelect,
  onSave,
  onDelete,
}) => {
  const [virtueFilter, setVirtueFilter] = useState("ALL");
  const [philosopherFilter, setPhilosopherFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return curations.filter((item) => {
      if (virtueFilter !== "ALL" && item.virtue !== virtueFilter) return false;
      if (philosopherFilter !== "ALL" && String(item.philosopherId) !== philosopherFilter) {
        return false;
      }
      if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.axiomText.toLowerCase().includes(q) ||
        item.discourseTitle.toLowerCase().includes(q) ||
        item.philosopherName.toLowerCase().includes(q) ||
        item.sourceCitation.toLowerCase().includes(q)
      );
    });
  }, [curations, virtueFilter, philosopherFilter, statusFilter, searchQuery]);

  const activeRecord =
    selectedId === "new"
      ? null
      : curations.find((c) => c.id === selectedId) ?? (selectedId === null ? curations[0] ?? null : null);

  const [dayNumber, setDayNumber] = useState(1);
  const [publishDate, setPublishDate] = useState(new Date().toISOString().slice(0, 10));
  const [virtue, setVirtue] = useState("TEMPERANCE");
  const [philosopherId, setPhilosopherId] = useState<number>(1);
  const [workId, setWorkId] = useState<number | null>(null);
  const [sourceCitation, setSourceCitation] = useState("");
  const [axiomText, setAxiomText] = useState("");
  const [discourseTitle, setDiscourseTitle] = useState("");
  const [discourseBody, setDiscourseBody] = useState("");
  const [status, setStatus] = useState("SCHEDULED");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteConfirmTarget | null>(null);

  const availableWorks = useMemo(
    () => works.filter((w) => w.philosopherId === philosopherId),
    [works, philosopherId]
  );

  useEffect(() => {
    if (selectedId === "new") {
      const maxDay = curations.reduce((m, c) => Math.max(m, c.dayNumber), 0);
      const latestDate =
        curations.length > 0
          ? curations[curations.length - 1].publishDate
          : new Date().toISOString().slice(0, 10);
      const next = new Date(`${latestDate}T00:00:00Z`);
      next.setUTCDate(next.getUTCDate() + 1);
      const defaultPhil = philosophers[0]?.id ?? 1;
      const defaultWork = works.find((w) => w.philosopherId === defaultPhil)?.id ?? null;

      setDayNumber(maxDay + 1);
      setPublishDate(next.toISOString().slice(0, 10));
      setVirtue("TEMPERANCE");
      setPhilosopherId(defaultPhil);
      setWorkId(defaultWork);
      setSourceCitation("");
      setAxiomText("");
      setDiscourseTitle("");
      setDiscourseBody("");
      setStatus("SCHEDULED");
      return;
    }

    if (activeRecord) {
      setDayNumber(activeRecord.dayNumber);
      setPublishDate(activeRecord.publishDate);
      setVirtue(activeRecord.virtue);
      setPhilosopherId(activeRecord.philosopherId);
      setWorkId(activeRecord.workId);
      setSourceCitation(activeRecord.sourceCitation);
      setAxiomText(activeRecord.axiomText);
      setDiscourseTitle(activeRecord.discourseTitle);
      setDiscourseBody(activeRecord.discourseBody);
      setStatus(activeRecord.status);
    }
  }, [selectedId, activeRecord, curations, philosophers, works]);

  const computedReadMinutes = useMemo(() => {
    const words = discourseBody.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 160));
  }, [discourseBody]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceCitation.trim() || !axiomText.trim() || !discourseTitle.trim() || !discourseBody.trim()) {
      return;
    }
    setSaving(true);
    try {
      const greek = VIRTUE_OPTIONS.find((v) => v.value === virtue)?.greek ?? "Sophrosyne";
      await onSave(selectedId === "new" ? "new" : (activeRecord?.id ?? "new"), {
        dayNumber: Number(dayNumber) || 1,
        publishDate,
        virtue,
        virtueGreek: greek,
        philosopherId,
        workId,
        sourceCitation: sourceCitation.trim(),
        axiomText: axiomText.trim(),
        discourseTitle: discourseTitle.trim(),
        discourseBody: discourseBody.trim(),
        estimatedReadMinutes: computedReadMinutes,
        status,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
      <ConfirmDeleteModal
        target={deleteTarget}
        busy={deleting}
        onClose={() => setDeleteTarget(null)}
      />

      {/* Left Table Panel */}
      <section className="overflow-hidden rounded-2xl border border-stone-border bg-surface shadow-[0_2px_10px_rgba(35,31,27,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-border px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by virtue"
              value={virtueFilter}
              onChange={(e) => setVirtueFilter(e.target.value)}
              className="rounded-lg border border-stone-border bg-parchment px-2.5 py-1.5 text-xs font-medium text-ink focus:border-bronze focus:outline-none"
            >
              <option value="ALL">Virtue: All</option>
              {VIRTUE_OPTIONS.map((v) => (
                <option key={v.value} value={v.value}>
                  {formatTitleCase(v.value)}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by philosopher"
              value={philosopherFilter}
              onChange={(e) => setPhilosopherFilter(e.target.value)}
              className="rounded-lg border border-stone-border bg-parchment px-2.5 py-1.5 text-xs font-medium text-ink focus:border-bronze focus:outline-none"
            >
              <option value="ALL">Philosopher: All</option>
              {philosophers.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-stone-border bg-parchment px-2.5 py-1.5 text-xs font-medium text-ink focus:border-bronze focus:outline-none"
            >
              <option value="ALL">Status: All</option>
              <option value="PUBLISHED">Published</option>
              <option value="SCHEDULED">Scheduled</option>
              <option value="DRAFT">Draft</option>
            </select>
          </div>

          <span className="text-xs text-ink-muted">
            Showing {filtered.length} of {curations.length} entries
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-stone-border bg-parchment/60 text-[10px] font-bold tracking-[0.09em] text-ink-muted uppercase">
                <th className="px-4 py-3">Date / Day #</th>
                <th className="px-3 py-3">Virtue</th>
                <th className="px-3 py-3">Axiom Preview</th>
                <th className="px-3 py-3">Philosopher &amp; Source</th>
                <th className="px-3 py-3">Read Time</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-border/70 text-sm">
              {filtered.map((item) => {
                const isSelected = selectedId !== "new" && activeRecord?.id === item.id;
                return (
                  <tr
                    key={item.id}
                    tabIndex={0}
                    onClick={() => onSelect(item.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelect(item.id);
                      }
                    }}
                    className={`cursor-pointer transition focus:outline-none focus:ring-1 focus:ring-bronze ${
                      isSelected ? "bg-parchment" : "hover:bg-parchment/50"
                    }`}
                  >
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="text-xs font-semibold text-ink">Day {item.dayNumber}</div>
                      <div className="text-[11px] text-ink-muted">
                        {formatShortDate(item.publishDate)}
                      </div>
                    </td>

                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${virtuePillClass(
                          item.virtue
                        )}`}
                      >
                        {formatTitleCase(item.virtue)}
                      </span>
                    </td>

                    <td className="max-w-[210px] px-3 py-3.5">
                      <p className="line-clamp-2 font-serif text-[13px] leading-snug italic text-ink">
                        “{item.axiomText}”
                      </p>
                    </td>

                    <td className="px-3 py-3.5">
                      <div className="text-xs font-semibold text-ink">
                        {item.philosopherName}
                      </div>
                      <div className="text-[11px] text-ink-muted">{item.sourceCitation}</div>
                    </td>

                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 rounded-full border border-stone-border bg-parchment px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
                        <BookOpen className="h-3 w-3 text-bronze" />
                        {item.estimatedReadMinutes} min read
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusPillClass(
                          item.status
                        )}`}
                      >
                        {formatTitleCase(item.status)}
                      </span>
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-ink-muted">
                    No curations match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Sticky Right Inspector Panel */}
      <aside className="rounded-2xl border border-stone-border bg-surface p-5 shadow-[0_2px_10px_rgba(35,31,27,0.03)] xl:sticky xl:top-6 xl:max-h-[calc(100vh-3rem)] xl:overflow-y-auto">
        <div className="flex items-center justify-between border-b border-stone-border/70 pb-3.5">
          <h2 className="font-serif text-xl font-medium text-ink">
            {selectedId === "new" ? "New Daily Entry" : `Edit Day ${dayNumber} Entry`}
          </h2>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusPillClass(
              status
            )}`}
          >
            {formatTitleCase(status)}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="cur-date" className="block text-[11px] font-medium text-ink-muted">
                Publish Date
              </label>
              <input
                id="cur-date"
                type="date"
                required
                value={publishDate}
                onChange={(e) => setPublishDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs font-medium text-ink focus:border-bronze focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cur-virtue" className="block text-[11px] font-medium text-ink-muted">
                Virtue of the Day
              </label>
              <select
                id="cur-virtue"
                value={virtue}
                onChange={(e) => setVirtue(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-2.5 py-2 text-xs font-medium text-ink focus:border-bronze focus:outline-none"
              >
                {VIRTUE_OPTIONS.map((v) => (
                  <option key={v.value} value={v.value}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="cur-phil" className="block text-[11px] font-medium text-ink-muted">
                Philosopher
              </label>
              <select
                id="cur-phil"
                value={philosopherId}
                onChange={(e) => {
                  const nextPhil = Number(e.target.value);
                  setPhilosopherId(nextPhil);
                  const stillValid = works.some(
                    (w) => w.id === workId && w.philosopherId === nextPhil
                  );
                  if (!stillValid) {
                    setWorkId(works.find((w) => w.philosopherId === nextPhil)?.id ?? null);
                  }
                }}
                className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-2.5 py-2 text-xs font-medium text-ink focus:border-bronze focus:outline-none"
              >
                {philosophers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cur-work" className="block text-[11px] font-medium text-ink-muted">
                Canonical Work
              </label>
              <select
                id="cur-work"
                value={workId ?? ""}
                onChange={(e) => setWorkId(e.target.value ? Number(e.target.value) : null)}
                className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-2.5 py-2 text-xs font-medium text-ink focus:border-bronze focus:outline-none"
              >
                <option value="">None (standalone)</option>
                {availableWorks.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="cur-day" className="block text-[11px] font-medium text-ink-muted">
                Day #
              </label>
              <input
                id="cur-day"
                type="number"
                min={1}
                max={99999}
                required
                value={dayNumber}
                onChange={(e) => setDayNumber(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs font-medium text-ink focus:border-bronze focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cur-status" className="block text-[11px] font-medium text-ink-muted">
                Status
              </label>
              <select
                id="cur-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-2.5 py-2 text-xs font-medium text-ink focus:border-bronze focus:outline-none"
              >
                <option value="PUBLISHED">Published</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="DRAFT">Draft</option>
              </select>
            </div>
            <div>
              <label htmlFor="cur-cit" className="block text-[11px] font-medium text-ink-muted">
                Source Citation
              </label>
              <input
                id="cur-cit"
                type="text"
                required
                maxLength={160}
                value={sourceCitation}
                onChange={(e) => setSourceCitation(e.target.value)}
                placeholder="Book IV"
                className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs font-medium text-ink focus:border-bronze focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cur-axiom" className="block text-[11px] font-medium text-ink-muted">
              Axiom Quote Text
            </label>
            <textarea
              id="cur-axiom"
              rows={3}
              required
              maxLength={4000}
              value={axiomText}
              onChange={(e) => setAxiomText(e.target.value)}
              placeholder="Enter the daily Stoic axiom..."
              className="mt-1 w-full rounded-xl border border-stone-border bg-parchment p-3 font-serif text-sm italic text-ink focus:border-bronze focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="cur-title" className="block text-[11px] font-medium text-ink-muted">
              Daily Discourse Title
            </label>
            <input
              id="cur-title"
              type="text"
              required
              maxLength={200}
              value={discourseTitle}
              onChange={(e) => setDiscourseTitle(e.target.value)}
              placeholder="Morning Meditation: ..."
              className="mt-1 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs font-medium text-ink focus:border-bronze focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="cur-body" className="block text-[11px] font-medium text-ink-muted">
                Discourse Body
              </label>
              <span className="rounded-full border border-stone-border bg-parchment px-2 py-0.5 text-[10px] font-semibold text-bronze">
                {computedReadMinutes} min read
              </span>
            </div>
            <textarea
              id="cur-body"
              rows={5}
              required
              value={discourseBody}
              onChange={(e) => setDiscourseBody(e.target.value)}
              placeholder="Write the full contemplation discourse..."
              className="mt-1 w-full rounded-xl border border-stone-border bg-parchment p-3 text-xs leading-relaxed text-ink focus:border-bronze focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={saving || deleting}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-bronze py-2.5 text-xs font-semibold text-surface transition hover:bg-bronze-hover disabled:opacity-60"
            >
              <CloudUpload className="h-4 w-4" />
              {saving ? "Saving to MySQL..." : "Save & Publish to MySQL"}
            </button>

            {selectedId !== "new" && activeRecord && (
              <button
                type="button"
                disabled={saving || deleting}
                onClick={() =>
                  setDeleteTarget({
                    entityLabel: "Daily Curation",
                    name: `Day ${activeRecord.dayNumber} (${activeRecord.publishDate})`,
                    cascadeSummary:
                      "Removes this scheduled daily curation row from daily_curations. Canonical quotes and works remain intact.",
                    onConfirm: async () => {
                      setDeleting(true);
                      try {
                        await onDelete(activeRecord.id);
                      } finally {
                        setDeleting(false);
                      }
                    },
                  })
                }
                title="Delete entry"
                aria-label="Delete entry"
                className="rounded-xl border border-stone-border bg-parchment p-2.5 text-ink-muted transition hover:border-red-300 hover:text-red-700 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </form>
      </aside>
    </div>
  );
};
