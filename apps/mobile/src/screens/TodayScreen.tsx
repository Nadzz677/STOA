import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  CloudSun,
  FilePenLine,
  History,
  Moon,
  Scale,
  Share2,
  Sun,
} from "lucide-react";
import { stoaApi } from "../lib/api";
import type {
  EveningExaminationDto,
  PassageDetailDto,
  SaveExaminationRequest,
  SaveExaminationResponseDto,
  TodayResponseDto,
} from "../types/api";
import { ColonnadeIllustration } from "../components/ClassicalArtwork";

interface TodayScreenProps {
  data: TodayResponseDto;
  onOpenPassage: (passage: PassageDetailDto) => void;
  onToggleBookmark: (quoteId: number) => Promise<void>;
  onSaveExamination: (
    payload: SaveExaminationRequest
  ) => Promise<SaveExaminationResponseDto>;
}

export const TodayScreen: React.FC<TodayScreenProps> = ({
  data,
  onOpenPassage,
  onToggleBookmark,
  onSaveExamination,
}) => {
  const [copiedAxiom, setCopiedAxiom] = useState(false);

  const [reactions, setReactions] = useState(data.eveningExamination.controlledReactions);
  const [efforts, setEfforts] = useState(data.eveningExamination.controlledEfforts);
  const [intentions, setIntentions] = useState(data.eveningExamination.controlledIntentions);
  const [reflectionOpen, setReflectionOpen] = useState(false);
  const [reflectionNote, setReflectionNote] = useState(
    data.eveningExamination.generalReflection ?? ""
  );
  const [savingJournal, setSavingJournal] = useState(false);
  const [journalStatus, setJournalStatus] = useState<string | null>(null);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyEntries, setHistoryEntries] = useState<EveningExaminationDto[]>([]);

  useEffect(() => {
    setReactions(data.eveningExamination.controlledReactions);
    setEfforts(data.eveningExamination.controlledEfforts);
    setIntentions(data.eveningExamination.controlledIntentions);
    setReflectionNote(data.eveningExamination.generalReflection ?? "");
  }, [data.eveningExamination]);

  useEffect(() => {
    setHistoryEntries([]);
    setHistoryOpen(false);
    setJournalStatus(null);
  }, [data.user.id]);

  const handleCopyAxiom = async () => {
    const text = `“${data.axiomOfTheDay.body}” — ${data.axiomOfTheDay.philosopherName} (${data.axiomOfTheDay.citation})`;
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand("copy");
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setCopiedAxiom(true);
      window.setTimeout(() => setCopiedAxiom(false), 1800);
    }
  };

  const handleSaveJournal = async () => {
    setSavingJournal(true);
    try {
      const result = await onSaveExamination({
        routineType: "EVENING",
        controlledReactions: reactions,
        controlledIntentions: intentions,
        controlledEfforts: efforts,
        generalReflection: reflectionNote.trim() || null,
      });
      setReflectionOpen(false);
      setJournalStatus(
        result.streakIncremented
          ? `Logged • Streak advanced to Day ${result.user.currentStreakDays}`
          : "Evening Examination saved to journal"
      );
      if (historyOpen) {
        const hist = await stoaApi.getJournalHistory();
        setHistoryEntries(hist.data.entries);
      }
      window.setTimeout(() => setJournalStatus(null), 3200);
    } catch {
      setJournalStatus("Sign in inside Profile to sync examinations");
      window.setTimeout(() => setJournalStatus(null), 3200);
    } finally {
      setSavingJournal(false);
    }
  };

  const handleToggleHistory = async () => {
    const next = !historyOpen;
    setHistoryOpen(next);
    if (next) {
      setHistoryLoading(true);
      try {
        const res = await stoaApi.getJournalHistory();
        setHistoryEntries(res.data.entries);
      } finally {
        setHistoryLoading(false);
      }
    }
  };

  return (
    <div className="space-y-5">
      {/* Date & Morning Heading */}
      <section>
        <div className="flex items-center justify-between text-[11px] font-semibold tracking-[0.09em] text-bronze uppercase">
          <span>{data.dateLabel}</span>
          <span className="inline-flex items-center gap-1.5 text-ink-muted normal-case tracking-normal">
            <CloudSun className="h-3.5 w-3.5" />
            {data.routineLabel}
          </span>
        </div>

        <h1 className="mt-1 font-serif text-[32px] leading-tight font-medium text-ink">
          Morning Reflection
        </h1>

        <div className="mt-2.5 inline-flex items-center gap-2 rounded-full border border-terracotta-border bg-terracotta-wash px-3 py-1 text-[11px] font-bold tracking-[0.06em] text-bronze uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-bronze" />
          VIRTUE OF THE DAY: {data.dailyVirtue.name} ({data.dailyVirtue.greekTerm.toUpperCase()})
        </div>
      </section>

      {/* Axiom of the Day Card */}
      <section className="relative overflow-hidden rounded-2xl border border-stone-border bg-surface p-5 shadow-[0_2px_10px_rgba(35,31,27,0.03)]">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
            <Sun className="h-3.5 w-3.5" />
            AXIOM OF THE DAY
          </span>
          <span className="rounded-full border border-stone-border bg-stone-recessed px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary">
            {data.axiomOfTheDay.virtueGreek}
          </span>
        </div>

        <blockquote className="mt-4 font-serif text-[23px] leading-[1.35] text-ink">
          “{data.axiomOfTheDay.body}”
        </blockquote>

        <div className="mt-5 flex items-end justify-between">
          <div>
            <div className="text-sm font-semibold text-ink">
              {data.axiomOfTheDay.philosopherName}
            </div>
            <div className="font-serif text-xs italic text-ink-muted">
              {data.axiomOfTheDay.citation}
            </div>
          </div>

          <div className="flex items-center gap-2 text-ink-secondary">
            <button
              type="button"
              onClick={() => onToggleBookmark(data.axiomOfTheDay.id)}
              aria-label="Bookmark daily axiom"
              className={`rounded-lg p-1.5 transition ${
                data.axiomOfTheDay.isBookmarked
                  ? "bg-terracotta-wash text-bronze"
                  : "hover:bg-stone-recessed"
              }`}
            >
              <Bookmark
                className={`h-4 w-4 ${data.axiomOfTheDay.isBookmarked ? "fill-current" : ""}`}
              />
            </button>
            <button
              type="button"
              onClick={handleCopyAxiom}
              aria-label="Share daily axiom"
              className="rounded-lg p-1.5 transition hover:bg-stone-recessed"
            >
              {copiedAxiom ? (
                <Check className="h-4 w-4 text-emerald-700" />
              ) : (
                <Share2 className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Daily Discourse Card */}
      <section className="overflow-hidden rounded-2xl border border-stone-border bg-surface shadow-[0_2px_10px_rgba(35,31,27,0.03)]">
        <div className="relative">
          <ColonnadeIllustration className="h-44 w-full" />
          <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between">
            <span className="rounded-md bg-ink/75 px-2.5 py-1 text-[10px] font-bold tracking-[0.1em] text-surface uppercase backdrop-blur-xs">
              DAILY DISCOURSE
            </span>
            <span className="rounded-md bg-ink/75 px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] text-surface uppercase backdrop-blur-xs">
              {data.dailyDiscourse.category}
            </span>
          </div>
        </div>

        <div className="p-5">
          <h2 className="font-serif text-[23px] leading-snug font-medium text-ink">
            {data.dailyDiscourse.title}
          </h2>
          <p className="mt-2.5 text-[14px] leading-relaxed text-ink-secondary">
            {data.dailyDiscourse.excerpt}
          </p>

          <button
            type="button"
            onClick={() => onOpenPassage(data.dailyDiscourse)}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-ink py-3 text-sm font-semibold text-surface transition hover:bg-ink/90"
          >
            Read Full Passage
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Evening Examination / Dichotomy of Control */}
      <section className="rounded-2xl border border-stone-border bg-surface p-5 shadow-[0_2px_10px_rgba(35,31,27,0.03)]">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-terracotta-wash text-bronze">
              <Moon className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-medium text-ink">Evening Examination</h2>
              <p className="text-xs text-ink-muted">Dichotomy of Control</p>
            </div>
          </div>
          <span className="text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
            PREP
          </span>
        </div>

        <div className="mt-4 rounded-xl bg-stone-recessed/70 p-4">
          <p className="font-serif text-[16px] italic text-ink">
            “{data.eveningExamination.promptText}”
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {[
              { label: "MY REACTIONS", active: reactions, toggle: () => setReactions((v) => !v) },
              { label: "MY EFFORTS", active: efforts, toggle: () => setEfforts((v) => !v) },
              {
                label: "MY INTENTIONS",
                active: intentions,
                toggle: () => setIntentions((v) => !v),
              },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.toggle}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10px] font-bold tracking-[0.08em] uppercase transition ${
                  item.active
                    ? "border-bronze/40 bg-surface text-ink shadow-2xs"
                    : "border-stone-border bg-transparent text-ink-muted"
                }`}
              >
                <Check
                  className={`h-3 w-3 ${item.active ? "text-bronze" : "text-ink-muted/40"}`}
                />
                {item.label}
              </button>
            ))}
          </div>

          {reflectionOpen && (
            <div className="mt-3">
              <textarea
                rows={3}
                value={reflectionNote}
                onChange={(e) => setReflectionNote(e.target.value)}
                placeholder="Note where you kept inner composure, and what belonged to fate..."
                className="w-full rounded-xl border border-stone-border bg-surface p-3 text-sm text-ink placeholder:text-ink-muted focus:border-bronze focus:outline-none"
              />
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={savingJournal}
          onClick={() => (reflectionOpen ? handleSaveJournal() : setReflectionOpen(true))}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-bronze py-3 text-sm font-semibold text-surface transition hover:bg-bronze-hover disabled:opacity-60"
        >
          <FilePenLine className="h-4 w-4" />
          {savingJournal
            ? "Saving Examination..."
            : journalStatus
              ? journalStatus
              : reflectionOpen
                ? "Save Evening Reflection"
                : "Log Evening Journal"}
        </button>

        {/* Expandable Past Examinations History */}
        <div className="mt-3 border-t border-stone-border/70 pt-3">
          <button
            type="button"
            onClick={handleToggleHistory}
            className="flex w-full items-center justify-between text-xs font-semibold text-ink-secondary hover:text-ink"
          >
            <span className="inline-flex items-center gap-1.5">
              <History className="h-3.5 w-3.5 text-bronze" />
              Past Examinations
            </span>
            {historyOpen ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          {historyOpen && (
            <div className="mt-3 space-y-2.5">
              {historyLoading ? (
                <p className="text-xs text-ink-muted">Loading journal history...</p>
              ) : historyEntries.length === 0 ? (
                <p className="text-xs text-ink-muted">No logged examinations yet.</p>
              ) : (
                historyEntries.map((entry, idx) => (
                  <div
                    key={`${entry.entryDate}-${entry.routineType}-${idx}`}
                    className="rounded-xl border border-stone-border bg-parchment/80 p-3"
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold tracking-[0.08em] text-bronze uppercase">
                      <span>{entry.entryDate}</span>
                      <span>{entry.routineType}</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5 text-[10px] font-semibold text-ink-secondary">
                      {entry.controlledReactions && (
                        <span className="rounded-full bg-stone-recessed px-2 py-0.5">
                          Reactions
                        </span>
                      )}
                      {entry.controlledEfforts && (
                        <span className="rounded-full bg-stone-recessed px-2 py-0.5">
                          Efforts
                        </span>
                      )}
                      {entry.controlledIntentions && (
                        <span className="rounded-full bg-stone-recessed px-2 py-0.5">
                          Intentions
                        </span>
                      )}
                    </div>
                    {entry.generalReflection && (
                      <p className="mt-1.5 font-serif text-xs italic text-ink-secondary">
                        “{entry.generalReflection}”
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </section>

      {/* Memento Mori Footer Banner */}
      <section className="flex items-center gap-3.5 rounded-2xl border border-stone-border bg-stone-recessed/70 p-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-terracotta-wash text-bronze">
          <Scale className="h-5 w-5" />
        </div>
        <div>
          <div className="text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
            {data.mementoMori.eyebrow}
          </div>
          <p className="mt-0.5 text-sm leading-snug text-ink-secondary">
            {data.mementoMori.message}
          </p>
        </div>
      </section>
    </div>
  );
};
