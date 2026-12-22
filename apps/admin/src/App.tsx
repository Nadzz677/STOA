import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Clock,
  Compass,
  Landmark,
  Layers,
  Lock,
  LogOut,
  Plus,
  Quote,
  RefreshCw,
  Rocket,
  Search,
  ShieldCheck,
  Smartphone,
  Users,
  X,
} from "lucide-react";
import { setPreviewStagedChanges } from "@stoa-mobile-preview-overlay";
import { AdminAuthError, adminApi, getAdminToken, warmUpAdminApi } from "./lib/api";
import {
  ADMIN_CACHE_KEYS,
  clearAdminCache,
  getCachedAdminOverview,
  getCachedAdminStaged,
  getCachedAdminUser,
  writeAdminCache,
} from "./lib/cache";
import type {
  AdminAuthUser,
  AdminDashboardResponseDto,
  AdminSection,
  AuditLogEntryDto,
  StagedChangeDto,
  UpsertAnthologyRequest,
  UpsertCurationRequest,
  UpsertPassageRequest,
  UpsertPhilosopherRequest,
  UpsertQuoteRequest,
  UpsertWorkRequest,
} from "./types/admin";
import { CurationWorkspace } from "./components/CurationWorkspace";

const StoaLiveApp = lazy(() => import("@stoa-mobile-app"));
const CatalogWorkspaces = lazy(() =>
  import("./components/CatalogWorkspaces").then((m) => ({
    default: m.CatalogWorkspaces,
  }))
);
const AuditLogWorkspace = lazy(() =>
  import("./components/AuditLogWorkspace").then((m) => ({
    default: m.AuditLogWorkspace,
  }))
);
const StagedChangesDrawer = lazy(() =>
  import("./components/StagedChangesDrawer").then((m) => ({
    default: m.StagedChangesDrawer,
  }))
);

const SECTION_TITLES: Record<AdminSection, string> = {
  overview: "Overview & Schedule",
  curations: "Daily Axioms & Discourses",
  passages: "Canonical Works & Passages",
  quotes: "Quotes Compendium",
  philosophers: "Stoic Sages",
  anthologies: "Thematic Anthologies",
  audit: "Security & Audit Log",
};

type HealthStatus = "connecting" | "connected" | "offline";

export function App() {
  const [authUser, setAuthUser] = useState<AdminAuthUser | null>(() =>
    getAdminToken() ? getCachedAdminUser() : null
  );
  const [authChecking, setAuthChecking] = useState(() => {
    const token = getAdminToken();
    if (!token) return false;
    return !getCachedAdminUser();
  });
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginBusy, setLoginBusy] = useState(false);

  const [section, setSection] = useState<AdminSection>("curations");
  const [data, setData] = useState<AdminDashboardResponseDto | null>(() =>
    getAdminToken() ? getCachedAdminOverview() : null
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogEntryDto[]>([]);
  const [stagedChanges, setStagedChanges] = useState<StagedChangeDto[]>(
    () => (getAdminToken() ? getCachedAdminStaged() : null) ?? []
  );
  const [stagedDrawerOpen, setStagedDrawerOpen] = useState(false);
  const [publishBusy, setPublishBusy] = useState(false);
  const [healthStatus, setHealthStatus] = useState<HealthStatus>("connecting");
  const [apiVersion, setApiVersion] = useState("0.1.0");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCurationId, setSelectedCurationId] = useState<number | "new" | null>(null);
  const [createNonce, setCreateNonce] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState(
    () => window.location.pathname === "/preview"
  );
  const [previewReloadNonce, setPreviewReloadNonce] = useState(0);
  const [previewWelcomeTour, setPreviewWelcomeTour] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3000);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setPreviewMode(window.location.pathname === "/preview");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const handleOpenLivePreview = () => {
    setPreviewMode(true);
    if (window.location.pathname !== "/preview") {
      window.history.pushState({ stoaPreview: true }, "", "/preview");
    }
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  };

  const handleExitLivePreview = () => {
    setPreviewWelcomeTour(false);
    setPreviewMode(false);
    if (window.location.pathname === "/preview") {
      window.history.pushState({}, "", "/");
    }
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    void loadAll();
  };

  useEffect(() => {
    setPreviewStagedChanges(stagedChanges);
  }, [stagedChanges]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const loadAuditLogs = useCallback(async () => {
    try {
      const logs = await adminApi.getAuditLogs();
      setAuditLogs(logs);
    } catch {
      // Non-blocking background fetch
    }
  }, []);

  const loadAll = useCallback(async () => {
    setHealthStatus("connecting");
    try {
      const [overview, staged] = await Promise.all([
        adminApi.getOverview(),
        adminApi.getStagedChanges(),
      ]);
      setHealthStatus("connected");
      setData(overview);
      setStagedChanges(staged);
      writeAdminCache(ADMIN_CACHE_KEYS.overview, overview);
      writeAdminCache(ADMIN_CACHE_KEYS.staged, staged);
      setErrorBanner(null);
      setSelectedCurationId((prev) => {
        if (prev === "new") return "new";
        if (prev !== null && overview.curations.some((c) => c.id === prev)) return prev;
        return overview.curations[0]?.id ?? null;
      });
      // Non-blocking background refresh for audit logs & API version
      void loadAuditLogs();
      adminApi
        .checkHealth()
        .then((health) => {
          if (health.version) setApiVersion(health.version);
        })
        .catch(() => {
          // Overview already proved the API and database are online
        });
    } catch (err) {
      if (err instanceof AdminAuthError) {
        clearAdminCache();
        setAuthUser(null);
        setData(null);
        setStagedChanges([]);
        setAuditLogs([]);
        setLoginError(err.message);
        return;
      }
      setHealthStatus("offline");
      setErrorBanner(
        err instanceof Error ? err.message : "Could not connect to STOA Rust API"
      );
    }
  }, [loadAuditLogs]);

  // Wake API as soon as the Admin CMS loads (even while on sign-in screen)
  useEffect(() => {
    warmUpAdminApi();
  }, []);

  // Refresh audit logs when opening the Audit Log section
  useEffect(() => {
    if (authUser && section === "audit") {
      void loadAuditLogs();
    }
  }, [authUser, section, loadAuditLogs]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      const token = getAdminToken();
      if (!token) {
        if (active) setAuthChecking(false);
        return;
      }
      try {
        // Run session verification, overview, and staged queue in parallel (no waterfall!)
        const [me, overview, staged] = await Promise.all([
          adminApi.getMe(),
          adminApi.getOverview(),
          adminApi.getStagedChanges(),
        ]);
        if (!active) return;
        setAuthUser(me);
        setData(overview);
        setStagedChanges(staged);
        setHealthStatus("connected");
        setErrorBanner(null);
        writeAdminCache(ADMIN_CACHE_KEYS.authUser, me);
        writeAdminCache(ADMIN_CACHE_KEYS.overview, overview);
        writeAdminCache(ADMIN_CACHE_KEYS.staged, staged);
        setSelectedCurationId((prev) => {
          if (prev === "new") return "new";
          if (prev !== null && overview.curations.some((c) => c.id === prev)) return prev;
          return overview.curations[0]?.id ?? null;
        });
        void loadAuditLogs();
        adminApi
          .checkHealth()
          .then((health) => {
            if (active && health.version) setApiVersion(health.version);
          })
          .catch(() => {});
      } catch (err) {
        if (!active) return;
        if (err instanceof AdminAuthError) {
          clearAdminCache();
          setAuthUser(null);
          setData(null);
          setStagedChanges([]);
          setLoginError(err.message);
        } else if (!getCachedAdminUser()) {
          setAuthUser(null);
          if (err instanceof Error) {
            setLoginError(err.message);
          }
        } else {
          setHealthStatus("offline");
          setErrorBanner(
            err instanceof Error ? err.message : "Could not connect to STOA Rust API"
          );
        }
      } finally {
        if (active) setAuthChecking(false);
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [loadAuditLogs]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginIdentifier.trim() || !loginPassword) {
      setLoginError("Please enter your curator email/username and password.");
      return;
    }
    setLoginBusy(true);
    setLoginError(null);
    try {
      const user = await adminApi.login(loginIdentifier.trim(), loginPassword);
      setAuthUser(user);
      writeAdminCache(ADMIN_CACHE_KEYS.authUser, user);
      setLoginPassword("");
      await loadAll();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoginBusy(false);
    }
  };

  const handleAdminLogout = async () => {
    await adminApi.logout();
    setAuthUser(null);
    setData(null);
    setStagedChanges([]);
    setAuditLogs([]);
    setPreviewStagedChanges([]);
    setPreviewWelcomeTour(false);
    setPreviewMode(false);
    if (window.location.pathname === "/preview") {
      window.history.pushState({}, "", "/");
    }
    setErrorBanner(null);
    setLoginError(null);
  };

  async function runMutation<T>(fn: () => Promise<T>): Promise<T> {
    try {
      setErrorBanner(null);
      return await fn();
    } catch (err) {
      if (err instanceof AdminAuthError) {
        setAuthUser(null);
        setData(null);
        setLoginError(err.message);
      } else {
        setErrorBanner(err instanceof Error ? err.message : "Operation failed");
      }
      throw err;
    }
  }

  const handleNewEntry = () => {
    if (section === "curations" || section === "overview" || section === "audit") {
      setSection("curations");
      setSelectedCurationId("new");
      return;
    }
    setCreateNonce((n) => n + 1);
  };

  const handleSaveCuration = async (id: number | "new", payload: UpsertCurationRequest) => {
    const isNew = id === "new" || id < 0;
    await runMutation(() =>
      adminApi.stageChange({
        entityType: "CURATION",
        action: isNew ? "CREATE" : "UPDATE",
        targetId: isNew ? null : id,
        summary: `${isNew ? "New" : "Edit"} Day ${payload.dayNumber} curation (${payload.publishDate})`,
        payload,
      })
    );
    await loadAll();
    showToast(
      `Staged Day ${payload.dayNumber} curation — preview in Live App or click Push Live Data`
    );
  };

  const handleDeleteCuration = async (id: number) => {
    await runMutation(() =>
      adminApi.stageChange({
        entityType: "CURATION",
        action: "DELETE",
        targetId: id,
        summary: `Delete curation #${id}`,
        payload: null,
      })
    );
    await loadAll();
    showToast("Staged curation deletion — click Push Live Data to apply");
  };

  const handleSaveWork = async (id: number | "new", payload: UpsertWorkRequest): Promise<number> => {
    const isNew = id === "new" || id < 0;
    const staged = await runMutation(() =>
      adminApi.stageChange({
        entityType: "WORK",
        action: isNew ? "CREATE" : "UPDATE",
        targetId: isNew ? null : id,
        summary: `${isNew ? "New" : "Edit"} work "${payload.title}"`,
        payload,
      })
    );
    await loadAll();
    showToast(`Staged work "${payload.title}" — preview or Push Live Data`);
    return isNew ? -staged.id : id;
  };

  const handleDeleteWork = async (id: number) => {
    await runMutation(() =>
      adminApi.stageChange({
        entityType: "WORK",
        action: "DELETE",
        targetId: id,
        summary: `Delete work #${id}`,
        payload: null,
      })
    );
    await loadAll();
    showToast("Staged work deletion — click Push Live Data to apply");
  };

  const handleSaveQuote = async (id: number | "new", payload: UpsertQuoteRequest): Promise<number> => {
    const isNew = id === "new" || id < 0;
    const staged = await runMutation(() =>
      adminApi.stageChange({
        entityType: "QUOTE",
        action: isNew ? "CREATE" : "UPDATE",
        targetId: isNew ? null : id,
        summary: `${isNew ? "New" : "Edit"} quote (${payload.citation})`,
        payload,
      })
    );
    await loadAll();
    showToast(`Staged quote (${payload.citation}) — preview or Push Live Data`);
    return isNew ? -staged.id : id;
  };

  const handleDeleteQuote = async (id: number) => {
    await runMutation(() =>
      adminApi.stageChange({
        entityType: "QUOTE",
        action: "DELETE",
        targetId: id,
        summary: `Delete quote #${id}`,
        payload: null,
      })
    );
    await loadAll();
    showToast("Staged quote deletion — click Push Live Data to apply");
  };

  const handleSavePassage = async (
    id: number | "new",
    payload: UpsertPassageRequest
  ): Promise<number> => {
    const isNew = id === "new" || id < 0;
    const staged = await runMutation(() =>
      adminApi.stageChange({
        entityType: "PASSAGE",
        action: isNew ? "CREATE" : "UPDATE",
        targetId: isNew ? null : id,
        summary: `${isNew ? "New" : "Edit"} passage "${payload.title}"`,
        payload,
      })
    );
    await loadAll();
    showToast(`Staged passage "${payload.title}" — preview or Push Live Data`);
    return isNew ? -staged.id : id;
  };

  const handleDeletePassage = async (id: number) => {
    await runMutation(() =>
      adminApi.stageChange({
        entityType: "PASSAGE",
        action: "DELETE",
        targetId: id,
        summary: `Delete passage #${id}`,
        payload: null,
      })
    );
    await loadAll();
    showToast("Staged passage deletion — click Push Live Data to apply");
  };

  const handleSavePhilosopher = async (
    id: number | "new",
    payload: UpsertPhilosopherRequest
  ): Promise<number> => {
    const isNew = id === "new" || id < 0;
    const staged = await runMutation(() =>
      adminApi.stageChange({
        entityType: "PHILOSOPHER",
        action: isNew ? "CREATE" : "UPDATE",
        targetId: isNew ? null : id,
        summary: `${isNew ? "New" : "Edit"} sage "${payload.name}"`,
        payload,
      })
    );
    await loadAll();
    showToast(`Staged sage "${payload.name}" — preview or Push Live Data`);
    return isNew ? -staged.id : id;
  };

  const handleDeletePhilosopher = async (id: number) => {
    await runMutation(() =>
      adminApi.stageChange({
        entityType: "PHILOSOPHER",
        action: "DELETE",
        targetId: id,
        summary: `Delete sage #${id}`,
        payload: null,
      })
    );
    await loadAll();
    showToast("Staged sage deletion — click Push Live Data to apply");
  };

  const handleSaveAnthology = async (
    id: number | "new",
    payload: UpsertAnthologyRequest
  ): Promise<number> => {
    const isNew = id === "new" || id < 0;
    const staged = await runMutation(() =>
      adminApi.stageChange({
        entityType: "ANTHOLOGY",
        action: isNew ? "CREATE" : "UPDATE",
        targetId: isNew ? null : id,
        summary: `${isNew ? "New" : "Edit"} anthology "${payload.title}"`,
        payload,
      })
    );
    await loadAll();
    showToast(`Staged anthology "${payload.title}" — preview or Push Live Data`);
    return isNew ? -staged.id : id;
  };

  const handleDeleteAnthology = async (id: number) => {
    await runMutation(() =>
      adminApi.stageChange({
        entityType: "ANTHOLOGY",
        action: "DELETE",
        targetId: id,
        summary: `Delete anthology #${id}`,
        payload: null,
      })
    );
    await loadAll();
    showToast("Staged anthology deletion — click Push Live Data to apply");
  };

  const handleDiscardStaged = async (id: number) => {
    await runMutation(() => adminApi.discardStagedChange(id));
    await loadAll();
    setPreviewReloadNonce((n) => n + 1);
    showToast("Discarded staged change");
  };

  const handleDiscardAllStaged = async () => {
    await runMutation(() => adminApi.discardAllStaged());
    await loadAll();
    setPreviewReloadNonce((n) => n + 1);
    showToast("Cleared all pending staged changes");
  };

  const handlePublishStaged = async () => {
    if (stagedChanges.length === 0 || publishBusy) return;
    setPublishBusy(true);
    try {
      const res = await runMutation(() => adminApi.publishStagedChanges());
      await loadAll();
      setStagedDrawerOpen(false);
      setPreviewReloadNonce((n) => n + 1);
      showToast(`Pushed ${res.publishedCount} staged change(s) live to MySQL!`);
    } finally {
      setPublishBusy(false);
    }
  };

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-parchment p-6 text-sm text-ink-muted">
        Verifying curator session...
      </div>
    );
  }

  if (!authUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-parchment p-6 text-ink">
        <div className="w-full max-w-md rounded-3xl border border-stone-border bg-surface p-8 shadow-[0_12px_36px_rgba(35,31,27,0.06)]">
          <div className="flex items-center gap-2.5 text-bronze">
            <Landmark className="h-5 w-5" />
            <span className="font-serif text-sm font-semibold tracking-[0.14em] text-ink uppercase">
              STOA · CURATOR
            </span>
          </div>

          <h1 className="mt-4 font-serif text-3xl font-medium text-ink">Curator Sign In</h1>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
            Administrator authentication is required to manage daily curations, canonical texts,
            and classical Stoic records.
          </p>

          {loginError && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
              {loginError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="admin-login-id"
                className="block text-[11px] font-semibold tracking-[0.06em] text-ink-muted uppercase"
              >
                Curator Email or Username
              </label>
              <input
                id="admin-login-id"
                type="text"
                required
                autoComplete="username"
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                placeholder="curator@stoa.app"
                className="mt-1.5 w-full rounded-xl border border-stone-border bg-parchment px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-bronze focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-login-password"
                className="block text-[11px] font-semibold tracking-[0.06em] text-ink-muted uppercase"
              >
                Password
              </label>
              <input
                id="admin-login-password"
                type="password"
                required
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-xl border border-stone-border bg-parchment px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-bronze focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loginBusy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-bronze py-3 text-xs font-semibold tracking-[0.06em] text-surface uppercase transition hover:bg-bronze-hover disabled:opacity-60"
            >
              <Lock className="h-3.5 w-3.5" />
              {loginBusy ? "Authenticating..." : "Sign In to STOA Curator"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (previewMode) {
    return (
      <div className="min-h-screen bg-parchment text-ink">
        <div className="sticky top-0 z-40 flex h-12 items-center justify-between gap-3 border-b border-white/10 bg-[#202945] px-4 text-[#F3ECDC] shadow-sm">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-emerald-400" />
            <span className="truncate text-[11px] font-semibold tracking-[0.14em] uppercase">
              STOA APP LIVE PREVIEW
            </span>
            {stagedChanges.length > 0 && (
              <span className="hidden rounded-full border border-amber-300/40 bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-semibold text-amber-200 sm:inline-flex">
                {stagedChanges.length} Staged Previewed
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {stagedChanges.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setStagedDrawerOpen(true)}
                  className="hidden items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-[#F3ECDC] transition hover:bg-white/20 sm:inline-flex"
                >
                  <Clock className="h-3 w-3" />
                  Staged ({stagedChanges.length})
                </button>
                <button
                  type="button"
                  disabled={publishBusy}
                  onClick={handlePublishStaged}
                  className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1 text-[11px] font-semibold text-[#1b1507] transition hover:bg-amber-300 disabled:opacity-60"
                >
                  <Rocket className="h-3 w-3" />
                  {publishBusy ? "Pushing..." : "Push Live Data"}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setPreviewWelcomeTour((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                previewWelcomeTour
                  ? "border-amber-300 bg-amber-300 text-[#1b1507]"
                  : "border-white/15 bg-white/10 text-[#F3ECDC] hover:bg-white/20"
              }`}
            >
              <Compass className="h-3 w-3" />
              {previewWelcomeTour ? "Exit Tour" : "Welcome Tour"}
            </button>

            <button
              type="button"
              onClick={() => setPreviewReloadNonce((n) => n + 1)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#F3ECDC] transition hover:bg-white/20"
            >
              <RefreshCw className="h-3 w-3" />
              Refresh
            </button>

            <button
              type="button"
              onClick={handleExitLivePreview}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400 px-3.5 py-1 text-[11px] font-semibold text-[#0c1f17] transition hover:bg-emerald-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Return to Curator Console
            </button>
          </div>
        </div>

        <Suspense
          fallback={
            <div className="flex min-h-[calc(100vh-3rem)] items-center justify-center bg-parchment text-xs text-ink-muted">
              Loading STOA Live App Preview...
            </div>
          }
        >
          <StoaLiveApp
            key={previewReloadNonce}
            previewMode
            showWelcomePreview={previewWelcomeTour}
            onCloseWelcomePreview={() => setPreviewWelcomeTour(false)}
          />
        </Suspense>

        <Suspense fallback={null}>
          <StagedChangesDrawer
            open={stagedDrawerOpen}
            items={stagedChanges}
            busy={publishBusy}
            onClose={() => setStagedDrawerOpen(false)}
            onDiscardOne={handleDiscardStaged}
            onDiscardAll={handleDiscardAllStaged}
            onPreviewLiveApp={() => {}}
            onPublishAll={handlePublishStaged}
          />
        </Suspense>
      </div>
    );
  }

  const navItems: {
    key: AdminSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { key: "overview", label: "Overview & Schedule", icon: CalendarDays },
    { key: "curations", label: "Daily Axioms & Discourses", icon: Compass },
    {
      key: "passages",
      label: "Canonical Works & Passages",
      icon: BookOpen,
      badge: data?.metrics.totalWorks,
    },
    {
      key: "quotes",
      label: "Quotes Compendium",
      icon: Quote,
      badge: data?.metrics.totalQuotes,
    },
    {
      key: "philosophers",
      label: "Stoic Sages",
      icon: Users,
      badge: data?.metrics.totalPhilosophers,
    },
    { key: "anthologies", label: "Thematic Anthologies", icon: Layers },
    {
      key: "audit",
      label: "Audit Log",
      icon: ShieldCheck,
      badge: auditLogs.length > 0 ? auditLogs.length : undefined,
    },
  ];

  const initials = authUser.displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "SC";

  return (
    <div className="flex min-h-screen bg-parchment text-ink">
      {/* Sticky Left Navigation Sidebar */}
      <aside className="sticky top-0 flex h-screen w-[248px] shrink-0 flex-col justify-between overflow-y-auto border-r border-stone-border bg-sidebar">
        <div>
          <div className="flex items-center gap-2.5 border-b border-stone-border px-5 py-4.5">
            <Landmark className="h-4.5 w-4.5 text-bronze" />
            <span className="font-serif text-[15px] font-semibold tracking-[0.12em] text-ink uppercase">
              STOA · CURATOR
            </span>
          </div>

          <nav className="space-y-1 p-3" aria-label="CMS Sections">
            {navItems.map(({ key, label, icon: Icon, badge }) => {
              const active = section === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSection(key)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition ${
                    active
                      ? "border border-stone-border bg-surface text-ink shadow-2xs"
                      : "border border-transparent text-ink-secondary hover:bg-parchment/70 hover:text-ink"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`h-4 w-4 ${active ? "text-bronze" : "text-ink-muted"}`} />
                    <span>{label}</span>
                  </span>
                  {badge !== undefined && (
                    <span className="rounded-full border border-stone-border bg-parchment px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
                      {badge.toLocaleString()}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-stone-border p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-stone-border bg-surface font-serif text-xs font-semibold text-bronze">
                {initials}
              </div>
              <div className="min-w-0 leading-tight">
                <div className="truncate text-xs font-semibold text-ink">
                  {authUser.displayName}
                </div>
                <div className="truncate text-[11px] text-ink-muted">
                  Stoa Archive · v{apiVersion}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleAdminLogout}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-lg border border-stone-border bg-surface p-1.5 text-ink-muted transition hover:border-bronze hover:text-ink"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-border bg-surface px-7 py-4">
          <h1 className="font-serif text-[26px] leading-none font-medium text-ink">
            {SECTION_TITLES[section]}
          </h1>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                aria-label="Search archive records"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search passages, works, quotes, or sages"
                className="w-72 rounded-xl border border-stone-border bg-parchment py-2 pr-3 pl-9 text-xs text-ink placeholder:text-ink-muted focus:border-bronze focus:outline-none"
              />
            </div>

            {healthStatus === "offline" ? (
              <button
                type="button"
                onClick={loadAll}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <RefreshCw className="h-3 w-3" />
                Offline · Retry
              </button>
            ) : (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  healthStatus === "connected"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    healthStatus === "connected" ? "bg-emerald-600" : "bg-amber-500"
                  }`}
                />
                {healthStatus === "connected" ? "Connected · MySQL" : "Connecting..."}
              </span>
            )}

            <button
              type="button"
              onClick={() => setStagedDrawerOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                stagedChanges.length > 0
                  ? "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                  : "border-stone-border bg-parchment text-ink-secondary hover:border-bronze"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Staged ({stagedChanges.length})
            </button>

            {stagedChanges.length > 0 && (
              <button
                type="button"
                disabled={publishBusy}
                onClick={handlePublishStaged}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
              >
                <Rocket className="h-3.5 w-3.5" />
                {publishBusy ? "Pushing..." : `Push Live Data (${stagedChanges.length})`}
              </button>
            )}

            <button
              type="button"
              onClick={handleOpenLivePreview}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-border bg-parchment px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-bronze hover:bg-surface"
            >
              <Smartphone className="h-3.5 w-3.5 text-bronze" />
              Preview Live App
            </button>

            <button
              type="button"
              onClick={handleNewEntry}
              className="inline-flex items-center gap-1.5 rounded-xl bg-bronze px-4 py-2 text-xs font-semibold text-surface transition hover:bg-bronze-hover"
            >
              <Plus className="h-3.5 w-3.5" />
              New Entry
            </button>
          </div>
        </header>

        <main className="flex-1 space-y-5 p-7">
          {errorBanner && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
              <span>{errorBanner}</span>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                aria-label="Dismiss error"
                className="rounded-md p-1 text-red-700 hover:bg-red-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          {toast && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
              {toast}
            </div>
          )}
          {stagedChanges.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
              <span>
                <strong>{stagedChanges.length} unpublished staged change(s)</strong> waiting —
                preview how they look in the live app or push them to production MySQL.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStagedDrawerOpen(true)}
                  className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
                >
                  Review Queue
                </button>
                <button
                  type="button"
                  onClick={handleOpenLivePreview}
                  className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
                >
                  Preview Changes
                </button>
                <button
                  type="button"
                  disabled={publishBusy}
                  onClick={handlePublishStaged}
                  className="rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {publishBusy ? "Pushing..." : "Push Live Data"}
                </button>
              </div>
            </div>
          )}

          {/* 4 KPI Stat Cards */}
          {data && (
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-stone-border bg-surface p-4.5">
                <div className="text-xs text-ink-muted">Scheduled Days Ahead</div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="font-serif text-[28px] leading-none font-medium text-ink">
                    {data.metrics.scheduledDaysAhead} Days
                  </span>
                  <span className="text-xs text-ink-muted">
                    Next empty: {data.metrics.nextEmptyDate}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-stone-border bg-surface p-4.5">
                <div className="text-xs text-ink-muted">Total Quotes</div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="font-serif text-[28px] leading-none font-medium text-ink">
                    {data.metrics.totalQuotes.toLocaleString()}
                  </span>
                  <span className="text-xs text-ink-muted">
                    across {data.metrics.totalPhilosophers} sages
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-stone-border bg-surface p-4.5">
                <div className="text-xs text-ink-muted">Canonical Passages</div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="font-serif text-[28px] leading-none font-medium text-ink">
                    {data.metrics.totalPassages.toLocaleString()}
                  </span>
                  <span className="text-xs text-ink-muted">
                    in {data.metrics.totalWorks} works
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-stone-border bg-surface p-4.5">
                <div className="text-xs text-ink-muted">Active Anthologies</div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="font-serif text-[28px] leading-none font-medium text-ink">
                    {data.metrics.activeAnthologies}
                  </span>
                  <span className="text-xs text-ink-muted">curated paths</span>
                </div>
              </div>
            </section>
          )}

          {/* Active Workspace */}
          {section === "audit" ? (
            <Suspense
              fallback={
                <div className="rounded-2xl border border-stone-border bg-surface p-8 text-center text-xs text-ink-muted">
                  Loading Security &amp; Audit Log...
                </div>
              }
            >
              <AuditLogWorkspace
                logs={auditLogs}
                searchQuery={searchQuery}
                onRefresh={() => {
                  void loadAuditLogs();
                }}
              />
            </Suspense>
          ) : !data ? (
            <div className="rounded-2xl border border-stone-border bg-surface p-10 text-center text-sm text-ink-muted">
              Loading STOA Canon from MySQL...
            </div>
          ) : section === "curations" ? (
            <CurationWorkspace
              curations={data.curations}
              philosophers={data.philosophers}
              works={data.works}
              searchQuery={searchQuery}
              selectedId={selectedCurationId}
              onSelect={setSelectedCurationId}
              onSave={handleSaveCuration}
              onDelete={handleDeleteCuration}
            />
          ) : (
            <Suspense
              fallback={
                <div className="rounded-2xl border border-stone-border bg-surface p-8 text-center text-xs text-ink-muted">
                  Loading workspace...
                </div>
              }
            >
              <CatalogWorkspaces
                section={section}
                data={data}
                searchQuery={searchQuery}
                createNonce={createNonce}
                onJumpSection={(target, curationId) => {
                  setSection(target);
                  if (curationId !== undefined) setSelectedCurationId(curationId);
                }}
                onSaveWork={handleSaveWork}
                onDeleteWork={handleDeleteWork}
                onSaveQuote={handleSaveQuote}
                onDeleteQuote={handleDeleteQuote}
                onSavePassage={handleSavePassage}
                onDeletePassage={handleDeletePassage}
                onSavePhilosopher={handleSavePhilosopher}
                onDeletePhilosopher={handleDeletePhilosopher}
                onSaveAnthology={handleSaveAnthology}
                onDeleteAnthology={handleDeleteAnthology}
              />
            </Suspense>
          )}
        </main>
      </div>

      <Suspense fallback={null}>
        <StagedChangesDrawer
          open={stagedDrawerOpen}
          items={stagedChanges}
          busy={publishBusy}
          onClose={() => setStagedDrawerOpen(false)}
          onDiscardOne={handleDiscardStaged}
          onDiscardAll={handleDiscardAllStaged}
          onPreviewLiveApp={handleOpenLivePreview}
          onPublishAll={handlePublishStaged}
        />
      </Suspense>
    </div>
  );
}

export default App;
