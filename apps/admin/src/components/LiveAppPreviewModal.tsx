import { useEffect, useState } from "react";
import { ExternalLink, RefreshCw, Smartphone, X } from "lucide-react";

interface LiveAppPreviewModalProps {
  open: boolean;
  appUrl: string;
  onClose: () => void;
}

export function LiveAppPreviewModal({ open, appUrl, onClose }: LiveAppPreviewModalProps) {
  const [reloadNonce, setReloadNonce] = useState(0);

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Live App Preview"
      onClick={onClose}
    >
      <div
        className="flex max-h-[94vh] w-full max-w-[460px] flex-col overflow-hidden rounded-3xl border border-stone-border bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-stone-border bg-sidebar px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-stone-border bg-surface text-bronze">
              <Smartphone className="h-4 w-4" />
            </div>
            <div className="min-w-0 leading-tight">
              <h2 className="font-serif text-sm font-semibold text-ink">STOA Live App Preview</h2>
              <p className="truncate text-[11px] text-ink-muted">{appUrl}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              title="Reload live app preview"
              className="inline-flex items-center gap-1 rounded-lg border border-stone-border bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-ink transition hover:border-bronze"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reload
            </button>
            <a
              href={appUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open live app in new tab"
              className="inline-flex items-center gap-1 rounded-lg border border-stone-border bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-ink transition hover:border-bronze"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close live preview"
              className="rounded-lg border border-stone-border bg-surface p-1.5 text-ink-muted transition hover:border-bronze hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center overflow-auto bg-parchment p-4">
          <div className="relative h-[740px] max-h-[78vh] w-[390px] max-w-full overflow-hidden rounded-[2.25rem] border-[6px] border-[#202945] bg-parchment shadow-xl">
            <iframe
              key={`${appUrl}-${reloadNonce}`}
              src={appUrl}
              title="STOA Live App Preview"
              className="h-full w-full border-0 bg-parchment"
              allow="clipboard-write"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
