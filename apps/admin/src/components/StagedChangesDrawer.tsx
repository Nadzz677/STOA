import { useEffect } from "react";
import { Rocket, Smartphone, Trash2, X } from "lucide-react";
import type { StagedChangeDto } from "../types/admin";

interface StagedChangesDrawerProps {
  open: boolean;
  items: StagedChangeDto[];
  busy: boolean;
  onClose: () => void;
  onDiscardOne: (id: number) => void;
  onDiscardAll: () => void;
  onPreviewLiveApp: () => void;
  onPublishAll: () => void;
}

function actionStyle(action: string): string {
  if (action === "DELETE") return "border-red-200 bg-red-50 text-red-700";
  if (action === "CREATE") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  return "border-amber-200 bg-amber-50 text-amber-800";
}

export function StagedChangesDrawer({
  open,
  items,
  busy,
  onClose,
  onDiscardOne,
  onDiscardAll,
  onPreviewLiveApp,
  onPublishAll,
}: StagedChangesDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Staged Changes Queue"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-stone-border bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-border bg-sidebar px-5 py-4">
          <div>
            <h2 className="font-serif text-lg font-medium text-ink">
              Staged Changes ({items.length})
            </h2>
            <p className="text-[11px] text-ink-muted">
              Preview changes in the live app before pushing to the production database.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close staged changes drawer"
            className="rounded-lg border border-stone-border bg-surface p-1.5 text-ink-muted hover:border-bronze hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto bg-parchment p-4">
          {items.length === 0 ? (
            <div className="rounded-2xl border border-stone-border bg-surface p-8 text-center text-xs text-ink-muted">
              No pending staged changes. Edits or new entries you save will wait here until you
              click <strong>Push Live Data</strong>.
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-stone-border bg-surface p-3.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${actionStyle(
                        item.action
                      )}`}
                    >
                      {item.action}
                    </span>
                    <span className="rounded-full border border-stone-border bg-parchment px-2 py-0.5 text-[10px] font-semibold text-ink-secondary">
                      {item.entityType}
                      {item.targetId ? ` #${item.targetId}` : ""}
                    </span>
                  </div>
                  <div className="mt-1.5 text-xs font-medium text-ink">{item.summary}</div>
                  <div className="mt-1 text-[10px] text-ink-muted">
                    Staged by {item.actorLabel} ·{" "}
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onDiscardOne(item.id)}
                  title="Discard staged change"
                  aria-label="Discard staged change"
                  className="rounded-lg border border-stone-border bg-parchment p-1.5 text-ink-muted transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="space-y-2 border-t border-stone-border bg-surface p-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                onClose();
                onPreviewLiveApp();
              }}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs font-semibold text-ink transition hover:border-bronze disabled:opacity-50"
            >
              <Smartphone className="h-3.5 w-3.5 text-bronze" />
              Preview Live App
            </button>

            {items.length > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={onDiscardAll}
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
              >
                Discard All
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={busy || items.length === 0}
            onClick={onPublishAll}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
          >
            <Rocket className="h-3.5 w-3.5" />
            {busy ? "Pushing Live..." : `Push Live Data (${items.length})`}
          </button>
        </div>
      </div>
    </div>
  );
}
