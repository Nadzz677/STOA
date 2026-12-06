import React from "react";
import type { UserHeaderDto } from "../types/api";
import { ClassicalBustAvatar } from "./ClassicalArtwork";

interface HeaderBarProps {
  user: UserHeaderDto;
  onOpenProfile: () => void;
  previewMode?: boolean;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  user,
  onOpenProfile,
  previewMode = false,
}) => {
  return (
    <header
      className={`sticky z-30 border-b border-stone-border bg-parchment/95 px-4 pb-3 backdrop-blur-sm ${
        previewMode ? "top-12 pt-3" : "top-0 pt-[max(env(safe-area-inset-top),2.25rem)] sm:pt-3"
      }`}
    >
      <div className="mx-auto flex max-w-md items-center justify-between">
        <div className="w-28" aria-hidden="true" />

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
