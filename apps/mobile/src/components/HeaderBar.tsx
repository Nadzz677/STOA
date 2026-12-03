import React from "react";
import type { DataSource, UserHeaderDto } from "../types/api";
import { ClassicalBustAvatar } from "./ClassicalArtwork";

interface HeaderBarProps {
  user: UserHeaderDto;
  source: DataSource;
  onOpenProfile: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({ user, source, onOpenProfile }) => {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-border bg-parchment/95 px-4 py-3 backdrop-blur-sm">
      <div className="mx-auto flex max-w-md items-center justify-between">
        <div className="w-24">
          <span
            className="inline-flex items-center gap-1 rounded-full border border-stone-border bg-stone-recessed/80 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-ink-muted uppercase"
            title={
              source === "live"
                ? "Connected to STOA Rust API"
                : "Using local canonical Stoic seed"
            }
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                source === "live" ? "bg-emerald-600" : "bg-bronze"
              }`}
            />
            {source === "live" ? "LIVE" : "CANON"}
          </span>
        </div>

        <div className="text-center font-serif text-[22px] font-medium tracking-[0.14em] text-ink">
          STOA
        </div>

        <div className="flex w-28 justify-end">
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Open practitioner profile and settings"
            className="flex items-center gap-2 rounded-xl px-1.5 py-0.5 text-right transition hover:bg-stone-recessed/80"
          >
            <div className="leading-tight">
              <div className="text-[10px] font-bold tracking-[0.09em] text-bronze uppercase">
                DAY {user.currentStreakDays}
              </div>
              <div className="text-[11px] font-medium text-ink-muted">
                {user.stoicStateBadge}
              </div>
            </div>
            <ClassicalBustAvatar className="h-9 w-9 shrink-0 rounded-full ring-1 ring-stone-border" />
          </button>
        </div>
      </div>
    </header>
  );
};
