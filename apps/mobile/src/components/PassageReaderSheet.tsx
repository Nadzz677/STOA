import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, BookOpen, CheckCircle2, Type } from "lucide-react";
import type { PassageDetailDto, ReaderSession } from "../types/api";

interface PassageReaderSheetProps {
  session: ReaderSession | null;
  previewMode?: boolean;
  onClose: () => void;
  onMarkComplete?: (
    workId: number,
    lastPassage: PassageDetailDto,
    total: number
  ) => Promise<void>;
}

const FONT_SIZES = ["text-[15px]", "text-[17px]", "text-[19px]"] as const;

export const PassageReaderSheet: React.FC<PassageReaderSheetProps> = ({
  session,
  previewMode = false,
  onClose,
  onMarkComplete,
}) => {
  const [fontScale, setFontScale] = useState(1);
  const [markingComplete, setMarkingComplete] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [markError, setMarkError] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setCompleted(Boolean(session?.isCompleted));
    setMarkError(null);
    if (session && scrollContainerRef.current && session.isLoading !== true) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [session]);

  useEffect(() => {
    if (!session) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [session, onClose]);

  if (!session || (session.passages.length === 0 && !session.isLoading)) return null;

  const total = session.passages.length;
  const lastPassage = total > 0 ? session.passages[total - 1] ?? session.passages[0] : null;
  const targetWorkId = session.workId ?? lastPassage?.workId;
  const showSkeleton = Boolean(session.isLoading && total === 0);

  const handleMarkComplete = async () => {
    if (!targetWorkId || !lastPassage || !onMarkComplete || markingComplete) return;
    setMarkingComplete(true);
    setMarkError(null);
    try {
      await onMarkComplete(targetWorkId, lastPassage, total);
      setCompleted(true);
    } catch (err) {
      setMarkError(err instanceof Error ? err.message : "Could not record completion");
    } finally {
      setMarkingComplete(false);
    }
  };

  return (
    <div
      ref={scrollContainerRef}
      className={`fixed right-0 bottom-0 left-0 z-50 overflow-y-auto overscroll-contain bg-parchment text-ink ${
        previewMode ? "top-12" : "top-0"
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="reader-title"
    >
      {/* Full-Screen Sticky Header */}
      <header
        className={`sticky top-0 z-20 border-b border-stone-border bg-parchment/95 px-4 pb-3 backdrop-blur-sm ${
          previewMode ? "pt-3" : "pt-[max(env(safe-area-inset-top),2.25rem)] sm:pt-3"
        }`}
      >
        <div className="mx-auto flex max-w-md items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-stone-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink-secondary transition hover:border-bronze hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>

          <span className="truncate font-serif text-base font-medium text-ink">
            {session.collectionTitle}
          </span>

          <button
            type="button"
            onClick={() => setFontScale((prev) => (prev + 1) % FONT_SIZES.length)}
            aria-label="Toggle reading text size"
            title="Adjust text size"
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-stone-border bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-ink-secondary transition hover:border-bronze hover:text-ink"
          >
            <Type className="h-3.5 w-3.5" />
            {fontScale === 0 ? "S" : fontScale === 1 ? "M" : "L"}
          </button>
        </div>
      </header>

      {/* Full-Page Continuous Work Body */}
      <main className="mx-auto max-w-md px-5 pt-6 pb-16">
        {/* Work Hero Header */}
        <div className="border-b border-stone-border pb-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
              {session.subtitle || lastPassage?.philosopherName || "STOIC CANON"}
            </span>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-stone-recessed px-2.5 py-0.5 text-[10px] font-semibold text-ink-secondary">
                <BookOpen className="h-3 w-3 text-bronze" />
                {showSkeleton
                  ? "Loading Scroll"
                  : total === 1
                    ? "Canonical Passage"
                    : `${total} Passages`}
              </span>
              {completed && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 uppercase">
                  <CheckCircle2 className="h-3 w-3" />
                  Completed
                </span>
              )}
            </div>
          </div>

          <h1 id="reader-title" className="mt-2 font-serif text-[28px] leading-tight font-medium text-ink">
            {session.collectionTitle}
          </h1>
        </div>

        {/* Continuous Whole-Work Passages or Instant Skeleton */}
        {showSkeleton ? (
          <div className="mt-6 space-y-6 animate-pulse" aria-label="Loading work passages">
            <div className="space-y-3">
              <div className="h-3 w-32 rounded-full bg-stone-recessed" />
              <div className="h-6 w-3/4 rounded-lg bg-stone-recessed" />
              <div className="h-4 w-full rounded bg-stone-recessed/80" />
              <div className="h-4 w-11/12 rounded bg-stone-recessed/80" />
              <div className="h-4 w-5/6 rounded bg-stone-recessed/80" />
            </div>
            <div className="space-y-3 border-t border-stone-border/75 pt-6">
              <div className="h-3 w-28 rounded-full bg-stone-recessed" />
              <div className="h-6 w-2/3 rounded-lg bg-stone-recessed" />
              <div className="h-4 w-full rounded bg-stone-recessed/80" />
              <div className="h-4 w-10/12 rounded bg-stone-recessed/80" />
              <div className="h-4 w-4/5 rounded bg-stone-recessed/80" />
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-8">
            {session.passages.map((passage, idx) => (
              <article
                key={passage.id}
                className={idx > 0 ? "border-t border-stone-border/75 pt-7" : ""}
              >
                <div className="text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
                  {passage.sectionRef}
                </div>
                <h2 className="mt-1 font-serif text-xl leading-snug font-medium text-ink">
                  {passage.title}
                </h2>

                <div
                  className={`mt-3.5 space-y-4 font-serif leading-relaxed text-ink ${FONT_SIZES[fontScale]}`}
                >
                  {passage.bodyText.split(/\r?\n\r?\n/).map((para, pIdx) => (
                    <p key={pIdx}>{para}</p>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Completion Action */}
        {!showSkeleton && (
          <section className="mt-10 rounded-2xl border border-stone-border bg-surface p-5 shadow-[0_2px_10px_rgba(35,31,27,0.03)]">
          {completed ? (
            <div className="space-y-3 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-serif text-xl font-medium text-ink">Reading Completed</h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  Recorded in your completed works and daily Stoic practice streak.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-xl border border-stone-border bg-parchment py-3 text-sm font-semibold text-ink transition hover:border-bronze"
              >
                Back to Library
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <div className="text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
                  COMPLETE THIS READING
                </div>
                <h3 className="mt-1 font-serif text-xl font-medium text-ink">
                  Finished reflecting on {session.collectionTitle}?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  Mark this work complete to log it in your archive and advance your daily streak.
                </p>
              </div>

              {markError && (
                <div className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {markError}
                </div>
              )}

              <button
                type="button"
                disabled={markingComplete || !targetWorkId}
                onClick={handleMarkComplete}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-ink py-3.5 text-sm font-semibold text-surface transition hover:bg-ink/90 disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                {markingComplete ? "Recording Completion..." : "Mark Reading Complete"}
              </button>
            </div>
          )}
        </section>
        )}
      </main>
    </div>
  );
};
