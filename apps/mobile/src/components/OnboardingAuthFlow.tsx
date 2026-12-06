import React, { useState } from "react";
import { ArrowLeft, ArrowRight, Compass, LogIn, Sparkles, UserPlus } from "lucide-react";
import { stoaApi } from "../lib/api";
import type { AuthResponseDto } from "../types/api";
import tourSanctuaryImg from "../assets/welcome/tour-sanctuary.jpg";
import tourLibraryImg from "../assets/welcome/tour-library.jpg";
import tourExaminationImg from "../assets/welcome/tour-examination.jpg";

export const WELCOME_TOUR_STORAGE_KEY = "stoa_welcome_tour_seen";

interface OnboardingAuthFlowProps {
  initialStage: "tour" | "auth";
  previewMode?: boolean;
  onAuthSuccess: (auth: AuthResponseDto) => void;
  onExitPreviewTour?: () => void;
}

interface TourSlide {
  eyebrow: string;
  title: string;
  description: string;
  highlight: string;
  image: string;
  imageAlt: string;
}

const TOUR_SLIDES: TourSlide[] = [
  {
    eyebrow: "DAILY SANCTUARY",
    title: "Begin Every Day with Virtue",
    description:
      "Receive a curated Cardinal Virtue, a timeless Axiom of the Day, and a focused daily reading to anchor your composure before the day begins.",
    highlight: "Morning Wisdom & Focus",
    image: tourSanctuaryImg,
    imageAlt: "Sunlit classical Greek Stoa marble colonnade at golden dawn",
  },
  {
    eyebrow: "THE CLASSICAL CANON",
    title: "Read 50 Works & 18 Stoic Sages",
    description:
      "Immerse yourself in continuous full-page writings from Marcus Aurelius, Seneca, Epictetus, and the Early & Middle Stoa — distraction-free.",
    highlight: "Complete Uninterrupted Scrolls",
    image: tourLibraryImg,
    imageAlt: "Classical Roman study table with scrolls and an alabaster Stoic bust",
  },
  {
    eyebrow: "LIVING PRACTICE",
    title: "Build Streaks & Rise in Rank",
    description:
      "Complete your Evening Examination and finish canonical readings to grow your daily streak from Novice through Eudaimonia.",
    highlight: "Streaks, Journal & Wisdom Cards",
    image: tourExaminationImg,
    imageAlt: "Quiet starlit Athenian marble courtyard with lantern and reflection journal",
  },
];

function StoaColumnMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="STOA emblem"
    >
      <rect width="64" height="64" rx="16" fill="#202945" />
      <rect x="17" y="13" width="30" height="4.5" rx="1.5" fill="#F3ECDC" />
      <rect x="20" y="18.5" width="24" height="2.5" rx="1" fill="#F3ECDC" opacity="0.88" />
      <rect x="22" y="22" width="4" height="21" rx="1" fill="#F3ECDC" />
      <rect x="30" y="22" width="4" height="21" rx="1" fill="#F3ECDC" />
      <rect x="38" y="22" width="4" height="21" rx="1" fill="#F3ECDC" />
      <rect x="19" y="44" width="26" height="3.2" rx="1.2" fill="#F3ECDC" opacity="0.92" />
      <rect x="15" y="48.2" width="34" height="4.5" rx="1.5" fill="#F3ECDC" />
    </svg>
  );
}

function markTourSeen(): void {
  try {
    window.localStorage.setItem(WELCOME_TOUR_STORAGE_KEY, "1");
  } catch {
    // Ignore storage restrictions
  }
}

export const OnboardingAuthFlow: React.FC<OnboardingAuthFlowProps> = ({
  initialStage,
  previewMode = false,
  onAuthSuccess,
  onExitPreviewTour,
}) => {
  const [stage, setStage] = useState<"tour" | "auth">(initialStage);
  const [slideIndex, setSlideIndex] = useState(0);
  const [authMode, setAuthMode] = useState<"register" | "login">("register");

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const containerTopPadding = previewMode
    ? "pt-5"
    : "pt-[max(env(safe-area-inset-top),2.25rem)] sm:pt-6";

  const goToAuth = (mode: "register" | "login") => {
    markTourSeen();
    setAuthMode(mode);
    setAuthError(null);
    setStage("auth");
  };

  const handleSubmitAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewMode) {
      setAuthError(
        "Live Preview is in curator preview mode. Sign up/in runs against the live backend inside the mobile app."
      );
      return;
    }
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res =
        authMode === "login"
          ? await stoaApi.login({
              identifier,
              password,
              deviceLabel: "STOA Mobile App",
            })
          : await stoaApi.register({
              username,
              email,
              displayName,
              password,
              deviceLabel: "STOA Mobile App",
            });
      setPassword("");
      markTourSeen();
      onAuthSuccess(res);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setAuthBusy(false);
    }
  };

  if (stage === "tour") {
    const slide = TOUR_SLIDES[slideIndex] ?? TOUR_SLIDES[0];
    const isFirst = slideIndex === 0;
    const isLast = slideIndex === TOUR_SLIDES.length - 1;

    return (
      <div
        className={`min-h-screen bg-parchment px-4 pb-8 text-ink ${containerTopPadding} ${
          previewMode ? "min-h-[calc(100vh-3rem)]" : ""
        }`}
      >
        <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-md flex-col justify-between">
          {/* Top Brand Bar */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <StoaColumnMark className="h-9 w-9 shadow-xs" />
              <div>
                <div className="font-serif text-lg leading-none font-medium tracking-[0.14em] text-ink">
                  STOA
                </div>
                <div className="mt-0.5 text-[9px] font-bold tracking-[0.12em] text-bronze uppercase">
                  STOIC PHILOSOPHY
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {previewMode && onExitPreviewTour && (
                <button
                  type="button"
                  onClick={onExitPreviewTour}
                  className="rounded-full border border-stone-border bg-surface px-3 py-1.5 text-[11px] font-semibold text-ink-secondary transition hover:border-bronze hover:text-ink"
                >
                  Close Tour
                </button>
              )}
              <button
                type="button"
                onClick={() => goToAuth("register")}
                className="rounded-full px-3 py-1.5 text-xs font-semibold text-ink-muted transition hover:bg-stone-recessed hover:text-ink"
              >
                Skip
              </button>
            </div>
          </div>

          {/* Center Artwork & Story */}
          <div className="my-6 space-y-5">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-stone-border bg-surface shadow-[0_12px_32px_rgba(35,31,27,0.08)]">
              <img
                src={slide.image}
                alt={slide.imageAlt}
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#202945]/70 via-transparent to-transparent" />
              <div className="absolute right-4 bottom-4 left-4 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#202945]/85 px-3 py-1 text-[10px] font-bold tracking-[0.12em] text-[#F3ECDC] uppercase backdrop-blur-xs">
                  <Sparkles className="h-3 w-3 text-amber-300" />
                  {slide.eyebrow}
                </span>
                <span className="rounded-full bg-[#F3ECDC]/90 px-2.5 py-0.5 text-[10px] font-bold text-[#202945]">
                  {slideIndex + 1} / {TOUR_SLIDES.length}
                </span>
              </div>
            </div>

            <div className="px-1 text-center">
              <div className="text-[11px] font-bold tracking-[0.12em] text-bronze uppercase">
                {slide.highlight}
              </div>
              <h1 className="mt-1.5 font-serif text-[30px] leading-tight font-medium text-ink">
                {slide.title}
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
                {slide.description}
              </p>
            </div>
          </div>

          {/* Bottom Controls */}
          <div className="space-y-4">
            {/* Step Dots */}
            <div className="flex items-center justify-center gap-2">
              {TOUR_SLIDES.map((s, idx) => (
                <button
                  key={s.eyebrow}
                  type="button"
                  aria-label={`View tour slide ${idx + 1}: ${s.title}`}
                  onClick={() => setSlideIndex(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === slideIndex
                      ? "w-7 bg-ink"
                      : "w-2 bg-stone-border hover:bg-bronze/50"
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2.5">
              {!isFirst && (
                <button
                  type="button"
                  onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-border bg-surface px-4 py-3.5 text-sm font-semibold text-ink transition hover:border-bronze"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
              )}

              {!isLast ? (
                <button
                  type="button"
                  onClick={() => setSlideIndex((i) => Math.min(TOUR_SLIDES.length - 1, i + 1))}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-ink py-3.5 text-sm font-semibold text-surface transition hover:bg-ink/90"
                >
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => goToAuth("register")}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-ink py-3.5 text-sm font-semibold text-surface transition hover:bg-ink/90"
                >
                  <UserPlus className="h-4 w-4" />
                  Create Your Account
                </button>
              )}
            </div>

            {isLast && (
              <button
                type="button"
                onClick={() => goToAuth("login")}
                className="w-full py-1 text-center text-xs font-semibold text-bronze transition hover:text-bronze-hover"
              >
                Already have an account? Sign In
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen bg-parchment px-4 pb-10 text-ink ${containerTopPadding} ${
        previewMode ? "min-h-[calc(100vh-3rem)]" : ""
      }`}
    >
      <div className="mx-auto max-w-md space-y-5">
        {/* Header */}
        <div className="flex flex-col items-center pt-2 text-center">
          <StoaColumnMark className="h-14 w-14 shadow-md" />
          <div className="mt-3 font-serif text-xl font-medium tracking-[0.16em] text-ink">
            STOA
          </div>
          <h1 className="mt-2 font-serif text-3xl leading-tight font-medium text-ink">
            {authMode === "register" ? "Begin Your Practice" : "Welcome Back"}
          </h1>
          <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-ink-secondary">
            Sign in or register so your daily streak, reading completions, saved quotes, and
            examinations stay recorded from Day 0 onward.
          </p>
        </div>

        {/* Auth Card */}
        <div className="rounded-3xl border border-stone-border bg-surface p-5 shadow-[0_6px_24px_rgba(35,31,27,0.05)]">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setAuthMode("register");
                setPassword("");
                setAuthError(null);
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition ${
                authMode === "register"
                  ? "border-ink bg-ink text-surface"
                  : "border-stone-border bg-parchment text-ink-secondary hover:border-bronze/50"
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("login");
                setPassword("");
                setAuthError(null);
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition ${
                authMode === "login"
                  ? "border-ink bg-ink text-surface"
                  : "border-stone-border bg-parchment text-ink-secondary hover:border-bronze/50"
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign In
            </button>
          </div>

          <form onSubmit={handleSubmitAuth} className="mt-4 space-y-3.5">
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
                  className="mt-1.5 w-full rounded-xl border border-stone-border bg-parchment px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-bronze focus:outline-none"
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
                    maxLength={120}
                    autoComplete="name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Marcus Reader"
                    className="mt-1.5 w-full rounded-xl border border-stone-border bg-parchment px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-bronze focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[10px] font-bold tracking-[0.12em] text-ink-muted uppercase">
                      Username
                    </label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      maxLength={48}
                      pattern="[A-Za-z0-9_]+"
                      title="3-48 letters, numbers, or underscores"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="marcus_stoa"
                      className="mt-1.5 w-full rounded-xl border border-stone-border bg-parchment px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-bronze focus:outline-none"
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
                      className="mt-1.5 w-full rounded-xl border border-stone-border bg-parchment px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-bronze focus:outline-none"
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
                className="mt-1.5 w-full rounded-xl border border-stone-border bg-parchment px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-bronze focus:outline-none"
              />
            </div>

            {authError && (
              <div className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full rounded-xl bg-ink py-3.5 text-sm font-semibold text-surface transition hover:bg-ink/90 disabled:opacity-60"
            >
              {authBusy
                ? "Connecting to STOA..."
                : authMode === "login"
                  ? "Sign In to STOA"
                  : "Create Account & Enter Stoa"}
            </button>
          </form>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
          <button
            type="button"
            onClick={() => {
              setSlideIndex(0);
              setAuthError(null);
              setStage("tour");
            }}
            className="inline-flex items-center gap-1.5 font-semibold text-ink-secondary transition hover:text-ink"
          >
            <Compass className="h-3.5 w-3.5 text-bronze" />
            Replay Welcome Tour
          </button>

          {previewMode && onExitPreviewTour && (
            <button
              type="button"
              onClick={onExitPreviewTour}
              className="inline-flex items-center gap-1.5 font-semibold text-bronze transition hover:text-bronze-hover"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Return to Live App Preview
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
