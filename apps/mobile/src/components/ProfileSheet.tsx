import React, { useEffect, useMemo, useState } from "react";
import {
  Award,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  Flame,
  LogIn,
  LogOut,
  Quote,
  Settings2,
  ShieldCheck,
  UserPlus,
  X,
} from "lucide-react";
import { stoaApi } from "../lib/api";
import { scheduleDailyReminders, sendRoutineReminderTest } from "../lib/notifications";
import type {
  AuthResponseDto,
  PractitionerProfileDto,
  UpdateProfileRequest,
} from "../types/api";
import { ClassicalBustAvatar } from "./ClassicalArtwork";

interface ProfileSheetProps {
  open: boolean;
  profile: PractitionerProfileDto | null;
  initialTab?: "overview" | "preferences" | "account";
  onClose: () => void;
  onUpdateProfile: (payload: UpdateProfileRequest) => Promise<PractitionerProfileDto>;
  onAuthSuccess: (auth: AuthResponseDto) => void;
  onLogout: () => Promise<void>;
}

const VIRTUES = ["WISDOM", "COURAGE", "JUSTICE", "TEMPERANCE"] as const;

function toLocalIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export const ProfileSheet: React.FC<ProfileSheetProps> = ({
  open,
  profile,
  initialTab = "overview",
  onClose,
  onUpdateProfile,
  onAuthSuccess,
  onLogout,
}) => {
  const [tab, setTab] = useState<"overview" | "preferences" | "account">(initialTab);

  // Preferences state
  const [displayName, setDisplayName] = useState("");
  const [morningTime, setMorningTime] = useState("07:00");
  const [eveningTime, setEveningTime] = useState("21:00");
  const [preferredVirtue, setPreferredVirtue] = useState("TEMPERANCE");
  const [prefSaving, setPrefSaving] = useState(false);
  const [prefStatus, setPrefStatus] = useState<string | null>(null);
  const [prefError, setPrefError] = useState<string | null>(null);
  const [reminderNotice, setReminderNotice] = useState<string | null>(null);

  // Auth state
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [identifier, setIdentifier] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [regDisplayName, setRegDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
    } else {
      setPassword("");
      setAuthError(null);
      setPrefError(null);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.user.displayName);
      setMorningTime(profile.user.morningReminderTime);
      setEveningTime(profile.user.eveningReminderTime);
      setPreferredVirtue(profile.user.preferredVirtue);
    }
  }, [profile]);

  const last14Days = useMemo(() => {
    const activeSet = new Set(profile?.recentActivityDates ?? []);
    const days: { date: string; label: string; active: boolean }[] = [];
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = toLocalIsoDate(d);
      days.push({
        date: iso,
        label: String(d.getDate()),
        active: activeSet.has(iso),
      });
    }
    return days;
  }, [profile?.recentActivityDates]);

  if (!open || !profile) return null;

  const { user, stats, rankProgress } = profile;

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    if (user.isGuest) {
      setPrefError("Sign in under the Account tab to save personalized preferences.");
      return;
    }
    const cleanName = displayName.trim();
    if (!cleanName) {
      setPrefError("Display name cannot be empty.");
      return;
    }
    setPrefSaving(true);
    setPrefError(null);
    setPrefStatus(null);
    try {
      await onUpdateProfile({
        displayName: cleanName,
        morningReminderTime: morningTime,
        eveningReminderTime: eveningTime,
        preferredVirtue,
      });
      await scheduleDailyReminders(morningTime, eveningTime, preferredVirtue);
      setPrefStatus("Preferences & routine reminders saved");
      window.setTimeout(() => setPrefStatus(null), 2400);
    } catch (err) {
      setPrefError(err instanceof Error ? err.message : "Failed to save preferences");
    } finally {
      setPrefSaving(false);
    }
  };

  const handleSubmitAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res =
        authMode === "login"
          ? await stoaApi.login({
              identifier,
              password,
              deviceLabel: "STOA Web/Mobile Client",
            })
          : await stoaApi.register({
              username,
              email,
              displayName: regDisplayName,
              password,
              deviceLabel: "STOA Web/Mobile Client",
            });
      setPassword("");
      onAuthSuccess(res);
      setTab("overview");
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setAuthBusy(false);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-sheet-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-stone-border bg-parchment shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="border-b border-stone-border bg-parchment px-6 pt-5 pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <ClassicalBustAvatar className="h-14 w-14 shrink-0 rounded-2xl border border-stone-border" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-terracotta-wash px-2.5 py-0.5 text-[9px] font-bold tracking-[0.08em] text-bronze uppercase">
                    {user.stoicStateBadge}
                  </span>
                  <span className="text-[10px] font-semibold tracking-[0.06em] text-ink-muted uppercase">
                    {user.isGuest ? "LOCAL PRACTITIONER" : "AUTHENTICATED"}
                  </span>
                </div>
                <h2
                  id="profile-sheet-title"
                  className="mt-1 font-serif text-2xl leading-tight font-medium text-ink"
                >
                  {user.displayName}
                </h2>
                <p className="text-xs text-ink-muted">@{user.username}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close practitioner profile"
              className="rounded-full border border-stone-border bg-surface p-2 text-ink-secondary hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Tabs */}
          <div className="mt-4 flex gap-1 rounded-xl border border-stone-border bg-surface p-1">
            {[
              { key: "overview" as const, label: "Overview", icon: Award },
              { key: "preferences" as const, label: "Preferences", icon: Settings2 },
              { key: "account" as const, label: "Account", icon: ShieldCheck },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
                  tab === key
                    ? "bg-stone-recessed text-ink"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-5">
          {tab === "overview" && (
            <div className="space-y-5">
              {/* Streaks */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-stone-border bg-surface p-4">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.1em] text-bronze uppercase">
                    <Flame className="h-3.5 w-3.5" />
                    CURRENT STREAK
                  </div>
                  <div className="mt-1 font-serif text-3xl font-medium text-ink">
                    Day {user.currentStreakDays}
                  </div>
                </div>
                <div className="rounded-2xl border border-stone-border bg-surface p-4">
                  <div className="text-[10px] font-bold tracking-[0.1em] text-ink-muted uppercase">
                    LONGEST STREAK
                  </div>
                  <div className="mt-1 font-serif text-3xl font-medium text-ink">
                    {user.longestStreakDays} days
                  </div>
                </div>
              </div>

              {/* Stoic Rank Roadmap */}
              <section className="rounded-2xl border border-stone-border bg-surface p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
                    STOIC RANK ROADMAP
                  </span>
                  <span className="text-[11px] font-semibold text-ink-muted">
                    {rankProgress.nextRank
                      ? `${rankProgress.daysToNextRank}d to ${rankProgress.nextRank}`
                      : "Highest Tier"}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-4 gap-1.5">
                  {rankProgress.milestones.map((m) => (
                    <div
                      key={m.name}
                      className={`rounded-xl border p-2 text-center ${
                        m.reached
                          ? "border-bronze/40 bg-terracotta-wash/70 text-ink"
                          : "border-stone-border bg-parchment text-ink-muted"
                      }`}
                    >
                      <div className="text-[10px] font-bold">{m.name}</div>
                      <div className="mt-0.5 text-[9px] font-medium">Day {m.minDays}+</div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Practice Stats */}
              <section className="grid grid-cols-2 gap-2.5">
                {[
                  { label: "Journal Entries", value: stats.totalJournalEntries, icon: CalendarDays },
                  { label: "Saved Quotes", value: stats.savedQuotesCount, icon: Quote },
                  { label: "Works In Progress", value: stats.worksInProgressCount, icon: BookOpen },
                  { label: "Completed Works", value: stats.completedWorksCount, icon: Check },
                ].map(({ label, value, icon: Icon }) => (
                  <div
                    key={label}
                    className="flex items-center gap-3 rounded-xl border border-stone-border bg-surface p-3"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-stone-recessed text-bronze">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="font-serif text-lg leading-none font-medium text-ink">
                        {value}
                      </div>
                      <div className="mt-0.5 text-[10px] font-medium text-ink-muted">
                        {label}
                      </div>
                    </div>
                  </div>
                ))}
              </section>

              {/* 14-Day Rhythm */}
              <section className="rounded-2xl border border-stone-border bg-surface p-4">
                <div className="text-[10px] font-bold tracking-[0.12em] text-ink-muted uppercase">
                  14-DAY EXAMINATION RHYTHM
                </div>
                <div className="mt-3 grid grid-cols-7 gap-2">
                  {last14Days.map((day) => (
                    <div
                      key={day.date}
                      title={day.date}
                      className={`flex h-8 items-center justify-center rounded-lg text-[11px] font-semibold ${
                        day.active
                          ? "bg-bronze text-surface"
                          : "border border-stone-border bg-parchment text-ink-muted"
                      }`}
                    >
                      {day.label}
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {tab === "preferences" && (
            <form onSubmit={handleSavePreferences} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold tracking-[0.12em] text-ink-muted uppercase">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-stone-border bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-bronze focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold tracking-[0.12em] text-ink-muted uppercase">
                    Sunrise Routine
                  </label>
                  <input
                    type="time"
                    value={morningTime}
                    onChange={(e) => setMorningTime(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-stone-border bg-surface px-3 py-2.5 text-sm text-ink focus:border-bronze focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold tracking-[0.12em] text-ink-muted uppercase">
                    Evening Examination
                  </label>
                  <input
                    type="time"
                    value={eveningTime}
                    onChange={(e) => setEveningTime(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-stone-border bg-surface px-3 py-2.5 text-sm text-ink focus:border-bronze focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="text-[10px] font-bold tracking-[0.12em] text-ink-muted uppercase">
                  Primary Focus Virtue
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {VIRTUES.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setPreferredVirtue(v)}
                      className={`rounded-xl border py-2 text-xs font-bold tracking-[0.08em] uppercase transition ${
                        preferredVirtue === v
                          ? "border-ink bg-ink text-surface"
                          : "border-stone-border bg-surface text-ink-secondary"
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              {prefError && (
                <div className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {prefError}
                </div>
              )}
              {prefStatus && (
                <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                  {prefStatus}
                </div>
              )}

              <button
                type="submit"
                disabled={prefSaving}
                className="w-full rounded-xl bg-bronze py-3 text-sm font-semibold text-surface transition hover:bg-bronze-hover disabled:opacity-60"
              >
                {prefSaving ? "Saving Preferences..." : "Save Routine Preferences"}
              </button>

              <button
                type="button"
                onClick={async () => {
                  const res = await sendRoutineReminderTest(
                    "STOA • Sunrise Routine",
                    `Morning contemplation at ${morningTime} (${preferredVirtue}).`
                  );
                  setReminderNotice(res.message);
                  window.setTimeout(() => setReminderNotice(null), 3000);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-border bg-surface py-2.5 text-xs font-semibold text-ink transition hover:border-bronze"
              >
                <Bell className="h-3.5 w-3.5 text-bronze" />
                Send Test Routine Reminder
              </button>

              {reminderNotice && (
                <div className="rounded-xl border border-stone-border bg-stone-recessed px-3 py-2 text-xs text-ink-secondary">
                  {reminderNotice}
                </div>
              )}
            </form>
          )}

          {tab === "account" && (
            <div className="space-y-4">
              {!user.isGuest ? (
                <div className="space-y-4 rounded-2xl border border-stone-border bg-surface p-5">
                  <div>
                    <div className="text-[10px] font-bold tracking-[0.12em] text-bronze uppercase">
                      ACTIVE SESSION
                    </div>
                    <div className="mt-1 font-serif text-xl font-medium text-ink">
                      {user.displayName}
                    </div>
                    <div className="text-xs text-ink-muted">
                      @{user.username}
                      {user.email ? ` • ${user.email}` : ""}
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-ink-secondary">
                    Your Evening Examinations, quote bookmarks, and reading progress are
                    isolated to this practitioner account.
                  </p>

                  <button
                    type="button"
                    disabled={logoutBusy}
                    onClick={async () => {
                      setLogoutBusy(true);
                      try {
                        await onLogout();
                      } finally {
                        setLogoutBusy(false);
                      }
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-border bg-parchment py-3 text-sm font-semibold text-ink transition hover:border-bronze disabled:opacity-60"
                  >
                    <LogOut className="h-4 w-4" />
                    {logoutBusy ? "Signing out..." : "Sign Out to Local Practitioner"}
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("login");
                        setPassword("");
                        setAuthError(null);
                      }}
                      className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold ${
                        authMode === "login"
                          ? "border-ink bg-ink text-surface"
                          : "border-stone-border bg-surface text-ink-secondary"
                      }`}
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("register");
                        setPassword("");
                        setAuthError(null);
                      }}
                      className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold ${
                        authMode === "register"
                          ? "border-ink bg-ink text-surface"
                          : "border-stone-border bg-surface text-ink-secondary"
                      }`}
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Create Account
                    </button>
                  </div>

                  <form onSubmit={handleSubmitAuth} className="space-y-3">
                    {authMode === "login" ? (
                      <div>
                        <label className="block text-[10px] font-bold tracking-[0.12em] text-ink-muted uppercase">
                          Username or Email
                        </label>
                        <input
                          type="text"
                          required
                          autoComplete="username"
                          value={identifier}
                          onChange={(e) => setIdentifier(e.target.value)}
                          placeholder="seneca or seneca@stoa.app"
                          className="mt-1 w-full rounded-xl border border-stone-border bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-bronze focus:outline-none"
                        />
                      </div>
                    ) : (
                      <>
                        <div>
                          <label className="block text-[10px] font-bold tracking-[0.12em] text-ink-muted uppercase">
                            Display Name
                          </label>
                          <input
                            type="text"
                            required
                            autoComplete="name"
                            value={regDisplayName}
                            onChange={(e) => setRegDisplayName(e.target.value)}
                            placeholder="Lucius Annaeus"
                            className="mt-1 w-full rounded-xl border border-stone-border bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-bronze focus:outline-none"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[10px] font-bold tracking-[0.12em] text-ink-muted uppercase">
                              Username
                            </label>
                            <input
                              type="text"
                              required
                              autoComplete="username"
                              value={username}
                              onChange={(e) => setUsername(e.target.value)}
                              placeholder="lucius_stoa"
                              className="mt-1 w-full rounded-xl border border-stone-border bg-surface px-3 py-2.5 text-sm text-ink focus:border-bronze focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold tracking-[0.12em] text-ink-muted uppercase">
                              Email
                            </label>
                            <input
                              type="email"
                              required
                              autoComplete="email"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="you@stoa.app"
                              className="mt-1 w-full rounded-xl border border-stone-border bg-surface px-3 py-2.5 text-sm text-ink focus:border-bronze focus:outline-none"
                            />
                          </div>
                        </div>
                      </>
                    )}

                    <div>
                      <label className="block text-[10px] font-bold tracking-[0.12em] text-ink-muted uppercase">
                        Password
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        maxLength={128}
                        autoComplete={authMode === "login" ? "current-password" : "new-password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 8 characters"
                        className="mt-1 w-full rounded-xl border border-stone-border bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-bronze focus:outline-none"
                      />
                    </div>

                    {authError && (
                      <div className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800">
                        {authError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={authBusy}
                      className="w-full rounded-xl bg-ink py-3 text-sm font-semibold text-surface transition hover:bg-ink/90 disabled:opacity-60"
                    >
                      {authBusy
                        ? "Authenticating..."
                        : authMode === "login"
                          ? "Sign In to STOA"
                          : "Begin Stoic Practice"}
                    </button>
                  </form>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
