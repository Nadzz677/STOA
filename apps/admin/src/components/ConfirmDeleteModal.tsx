import React, { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";

export interface DeleteConfirmTarget {
  entityLabel: string;
  name: string;
  cascadeSummary: string;
  requireTypedName?: boolean;
  onConfirm: () => Promise<void>;
}

interface ConfirmDeleteModalProps {
  target: DeleteConfirmTarget | null;
  busy: boolean;
  onClose: () => void;
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  target,
  busy,
  onClose,
}) => {
  const [typedName, setTypedName] = useState("");

  useEffect(() => {
    setTypedName("");
  }, [target]);

  if (!target) return null;

  const canConfirm =
    !busy &&
    (!target.requireTypedName || typedName.trim() === target.name.trim());

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-stone-border bg-surface p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 text-red-700">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <h3 id="delete-modal-title" className="font-serif text-xl font-medium text-ink">
              Delete {target.entityLabel}?
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Cancel deletion"
            className="rounded-lg p-1 text-ink-muted hover:text-ink disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-sm text-ink-secondary">
          You are about to permanently remove{" "}
          <span className="font-semibold text-ink">{target.name}</span>.
        </p>

        <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs leading-relaxed text-red-800">
          {target.cascadeSummary}
        </div>

        {target.requireTypedName && (
          <div className="mt-4">
            <label
              htmlFor="confirm-delete-name"
              className="block text-[11px] font-medium text-ink-muted"
            >
              Type <span className="font-semibold text-ink">{target.name}</span> to confirm:
            </label>
            <input
              id="confirm-delete-name"
              type="text"
              value={typedName}
              onChange={(e) => setTypedName(e.target.value)}
              placeholder={target.name}
              className="mt-1.5 w-full rounded-xl border border-stone-border bg-parchment px-3 py-2 text-xs text-ink focus:border-red-400 focus:outline-none"
            />
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-xl border border-stone-border bg-parchment px-4 py-2 text-xs font-semibold text-ink hover:border-bronze disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={async () => {
              await target.onConfirm();
              onClose();
            }}
            className="rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-800 disabled:opacity-45"
          >
            {busy ? "Deleting..." : "Confirm Delete"}
          </button>
        </div>
      </div>
    </div>
  );
};
