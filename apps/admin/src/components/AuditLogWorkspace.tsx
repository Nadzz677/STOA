import { useMemo, useState } from "react";
import { RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import type { AuditLogEntryDto } from "../types/admin";

interface AuditLogWorkspaceProps {
  logs: AuditLogEntryDto[];
  searchQuery: string;
  onRefresh: () => void;
}

type CategoryFilter = "ALL" | "SECURITY" | "CONTENT" | "PUBLISHING";

function actionBadgeClass(action: string): string {
  switch (action) {
    case "AUTH_LOGIN_FAILED":
      return "border-red-200 bg-red-50 text-red-700";
    case "AUTH_LOGIN_SUCCESS":
    case "PUBLISH_STAGED":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "AUTH_LOGOUT":
      return "border-stone-border bg-stone-recessed text-ink-secondary";
    case "STAGE_CHANGE":
      return "border-amber-200 bg-amber-50 text-amber-800";
    case "DISCARD_STAGED":
    case "DELETE":
      return "border-orange-200 bg-orange-50 text-orange-800";
    default:
      return "border-terracotta-border bg-terracotta-wash text-bronze";
  }
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function AuditLogWorkspace({ logs, searchQuery, onRefresh }: AuditLogWorkspaceProps) {
  const [category, setCategory] = useState<CategoryFilter>("ALL");

  const stats = useMemo(() => {
    const failedAuth = logs.filter((l) => l.action === "AUTH_LOGIN_FAILED").length;
    const contentEdits = logs.filter((l) => l.category === "CONTENT").length;
    const livePublishes = logs.filter((l) => l.action === "PUBLISH_STAGED").length;
    return {
      total: logs.length,
      failedAuth,
      contentEdits,
      livePublishes,
    };
  }, [logs]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((entry) => {
      if (category !== "ALL" && entry.category !== category) return false;
      if (!q) return true;
      return (
        entry.actorLabel.toLowerCase().includes(q) ||
        entry.action.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        (entry.details ?? "").toLowerCase().includes(q) ||
        (entry.entityType ?? "").toLowerCase().includes(q)
      );
    });
  }, [logs, category, searchQuery]);

  return (
    <div className="space-y-4">
      {/* Audit KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-stone-border bg-surface p-4">
          <div className="text-[11px] font-medium text-ink-muted">Recorded Events</div>
          <div className="mt-1.5 font-serif text-2xl font-medium text-ink">{stats.total}</div>
        </div>
        <div className="rounded-2xl border border-stone-border bg-surface p-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-ink-muted">
            <span>Failed Auth Attempts</span>
            {stats.failedAuth > 0 ? (
              <ShieldAlert className="h-3.5 w-3.5 text-red-600" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            )}
          </div>
          <div
            className={`mt-1.5 font-serif text-2xl font-medium ${
              stats.failedAuth > 0 ? "text-red-700" : "text-ink"
            }`}
          >
            {stats.failedAuth}
          </div>
        </div>
        <div className="rounded-2xl border border-stone-border bg-surface p-4">
          <div className="text-[11px] font-medium text-ink-muted">Content Mutations</div>
          <div className="mt-1.5 font-serif text-2xl font-medium text-ink">
            {stats.contentEdits}
          </div>
        </div>
        <div className="rounded-2xl border border-stone-border bg-surface p-4">
          <div className="text-[11px] font-medium text-ink-muted">Live Publishes</div>
          <div className="mt-1.5 font-serif text-2xl font-medium text-ink">
            {stats.livePublishes}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-stone-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-border px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {(["ALL", "SECURITY", "PUBLISHING", "CONTENT"] as CategoryFilter[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  category === cat
                    ? "bg-bronze text-surface"
                    : "border border-stone-border bg-parchment text-ink-secondary hover:border-bronze hover:text-ink"
                }`}
              >
                {cat === "ALL"
                  ? "All Events"
                  : cat === "SECURITY"
                    ? "Security & Auth"
                    : cat === "PUBLISHING"
                      ? "Staging & Publish"
                      : "Content Edits"}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-border bg-parchment px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-bronze"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Logs
          </button>
        </div>

        {/* Audit Table */}
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-ink-muted">
            No audit events match the current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-border bg-parchment/70 text-[10px] font-semibold tracking-[0.08em] text-ink-muted uppercase">
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Target</th>
                  <th className="px-4 py-3">Summary & Context</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-border/70">
                {filtered.map((entry) => (
                  <tr key={entry.id} className="hover:bg-parchment/50">
                    <td className="px-4 py-3 whitespace-nowrap text-[11px] text-ink-muted">
                      {formatTimestamp(entry.createdAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${actionBadgeClass(
                          entry.action
                        )}`}
                      >
                        {entry.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-medium text-ink">
                      {entry.actorLabel}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-[11px] text-ink-secondary">
                      {entry.entityType
                        ? entry.entityId
                          ? `${entry.entityType} #${entry.entityId}`
                          : entry.entityType
                        : "SYSTEM"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-ink">{entry.summary}</div>
                      {entry.details && (
                        <div className="mt-0.5 text-[11px] text-ink-muted">{entry.details}</div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
