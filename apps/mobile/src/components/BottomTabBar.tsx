import React from "react";
import { BookOpen, Quote, Sun, UserSquare2 } from "lucide-react";
import type { TabKey } from "../types/api";

interface BottomTabBarProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
}

const TABS: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "today", label: "TODAY", icon: Sun },
  { key: "library", label: "LIBRARY", icon: BookOpen },
  { key: "quotes", label: "QUOTES", icon: Quote },
  { key: "figures", label: "FIGURES", icon: UserSquare2 },
];

export const BottomTabBar: React.FC<BottomTabBarProps> = ({ activeTab, onSelectTab }) => {
  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed right-0 bottom-0 left-0 z-30 border-t border-stone-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
    >
      <div className="mx-auto grid max-w-md grid-cols-4">
        {TABS.map(({ key, label, icon: Icon }) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectTab(key)}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 transition-colors ${
                isActive ? "text-bronze" : "text-ink-muted hover:text-ink"
              }`}
            >
              <Icon className="h-4.5 w-4.5" />
              <span className="text-[10px] font-semibold tracking-[0.08em]">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
