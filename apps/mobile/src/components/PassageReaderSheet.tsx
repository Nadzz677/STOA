import React, { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Check, Clock, Type, X } from "lucide-react";
import type { PassageDetailDto, ReaderSession } from "../types/api";

interface PassageReaderSheetProps {
  session: ReaderSession | null;
  onClose: () => void;
  onProgressChange?: (
    workId: number,
    passage: PassageDetailDto,
    index: number,
    total: number,
    completed: boolean
  ) => void;
}

const FONT_SIZES = ["text-[15px]", "text-[17px]", "text-[19px]"] as const;

export const PassageReaderSheet: React.FC<PassageReaderSheetProps> = ({
  session,
  onClose,
  onProgressChange,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [fontScale, setFontScale] = useState(1);
  const bodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (session) {
      setCurrentIndex(
        Math.min(Math.max(session.initialIndex, 0), Math.max(session.passages.length - 1, 0))
      );
    }
  }, [session]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [currentIndex, session]);

  useEffect(() => {
    if (!session) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [session, onClose]);

  if (!session || session.passages.length === 0) return null;

  const total = session.passages.length;
  const passage = session.passages[currentIndex] ?? session.passages[0];
  const progressPct = Math.round(((currentIndex + 1) / total) * 100);
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === total - 1;

  const goToIndex = (nextIdx: number) => {
    const clamped = Math.min(Math.max(nextIdx, 0), total - 1);
    setCurrentIndex(clamped);
    const targetPassage = session.passages[clamped];
    if (session.workId && targetPassage && onProgressChange) {
      onProgressChange(session.workId, targetPassage, clamped, total, false);
    }
  };

  const handleFinish = () => {
    if (session.workId && onProgressChange) {
      onProgressChange(session.workId, passage, currentIndex, total, isLast);
    }
    onClose();
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reader-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-stone-border bg-parchment shadow-2xl sm:rounded-3xl">
        {/* Top Bar */}
        <div className="border-b border-stone-border bg-parchment px-6 pt-5 pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
                {session.collectionTitle}
                {session.subtitle ? ` • ${session.subtitle}` : ""}
              </div>
              <h2 id="reader-title" className="mt-1 font-serif text-2xl leading-snug text-ink">
                {passage.title}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFontScale((prev) => (prev + 1) % FONT_SIZES.length)}
                aria-label="Toggle reading text size"
                title="Adjust text size"
                className="inline-flex items-center gap-1 rounded-full border border-stone-border bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-ink-secondary hover:text-ink"
              >
                <Type className="h-3.5 w-3.5" />
                {fontScale === 0 ? "S" : fontScale === 1 ? "M" : "L"}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close passage reader"
                className="rounded-full border border-stone-border bg-surface p-2 text-ink-secondary hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-stone-recessed px-2.5 py-1 font-medium">
                <BookOpen className="h-3.5 w-3.5 text-bronze" />
                {passage.sectionRef}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-stone-recessed px-2.5 py-1 font-medium">
                <Clock className="h-3.5 w-3.5 text-bronze" />
                {passage.estimatedReadMinutes} min
              </span>
            </div>

            {total > 1 && (
              <span className="text-[11px] font-semibold text-bronze">
                Passage {currentIndex + 1} of {total}
              </span>
            )}
          </div>

          {total > 1 && (
            <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-stone-recessed">
              <div
                className="h-full rounded-full bg-bronze transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          )}
        </div>

        {/* Scrollable Passage Body */}
        <div ref={bodyRef} className="flex-1 overflow-y-auto overscroll-contain px-6 py-5">
          <div className={`space-y-4 font-serif leading-relaxed text-ink ${FONT_SIZES[fontScale]}`}>
            {passage.bodyText.split(/\r?\n\r?\n/).map((para, index) => (
              <p key={index}>{para}</p>
            ))}
          </div>
        </div>

        {/* Bottom Navigation */}
        <div className="border-t border-stone-border bg-surface px-6 py-4">
          {total > 1 ? (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={isFirst}
                onClick={() => goToIndex(currentIndex - 1)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-border bg-parchment px-4 py-3 text-xs font-semibold text-ink transition hover:border-bronze disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Previous
              </button>

              {isLast ? (
                <button
                  type="button"
                  onClick={handleFinish}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-bronze py-3 text-sm font-semibold text-surface transition hover:bg-bronze-hover"
                >
                  <Check className="h-4 w-4" />
                  Complete Reading
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => goToIndex(currentIndex + 1)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-ink py-3 text-sm font-semibold text-surface transition hover:bg-ink/90"
                >
                  Next Passage
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="w-full rounded-xl bg-ink py-3 text-sm font-semibold text-surface transition hover:bg-ink/90"
            >
              Finish Contemplation
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
