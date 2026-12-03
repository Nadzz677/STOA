import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  Compass,
  Landmark,
  Layers,
  Plus,
  Quote,
  Search,
  Tags,
  Users,
} from "lucide-react";
import { adminApi } from "./lib/api";
import type {
  AdminDashboardResponseDto,
  AdminSection,
  CreateTagRequest,
  UpsertAnthologyRequest,
  UpsertCurationRequest,
  UpsertPassageRequest,
  UpsertPhilosopherRequest,
  UpsertQuoteRequest,
} from "./types/admin";
import { CurationWorkspace } from "./components/CurationWorkspace";
import { CatalogWorkspaces } from "./components/CatalogWorkspaces";

const SECTION_TITLES: Record<AdminSection, string> = {
  overview: "Overview & Schedule",
  curations: "Daily Axioms & Discourses",
  passages: "Canonical Works & Passages",
  quotes: "Quotes Compendium",
  philosophers: "Stoic Sages",
  anthologies: "Thematic Anthologies",
  tags: "Virtue & Theme Tags",
};

export function App() {
  const [section, setSection] = useState<AdminSection>("curations");
  const [data, setData] = useState<AdminDashboardResponseDto | null>(null);
  const [dbConnected, setDbConnected] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCurationId, setSelectedCurationId] = useState<number | "new" | null>(null);
  const [createNonce, setCreateNonce] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2800);
  };

  const loadAll = useCallback(async () => {
    try {
      const [health, overview] = await Promise.all([
        adminApi.checkHealth(),
        adminApi.getOverview(),
      ]);
      setDbConnected(health.dbConnected);
      setData(overview);
      setErrorBanner(null);
      setSelectedCurationId((prev) => prev ?? overview.curations[0]?.id ?? null);
    } catch (err) {
      setDbConnected(false);
      setErrorBanner(
        err instanceof Error ? err.message : "Could not connect to STOA Rust API"
      );
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleNewEntry = () => {
    if (section === "curations" || section === "overview") {
      setSection("curations");
      setSelectedCurationId("new");
      return;
    }
    setCreateNonce((n) => n + 1);
  };

  const handleSaveCuration = async (id: number | "new", payload: UpsertCurationRequest) => {
    try {
      const saved =
        id === "new"
          ? await adminApi.createCuration(payload)
          : await adminApi.updateCuration(id, payload);
      await loadAll();
      setSelectedCurationId(saved.id);
      showToast(`Saved Day ${saved.dayNumber} to MySQL`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Failed to save curation");
    }
  };

  const handleDeleteCuration = async (id: number) => {
    await adminApi.deleteCuration(id);
    setSelectedCurationId(null);
    await loadAll();
    showToast("Curation deleted from MySQL");
  };

  const handleSaveQuote = async (id: number | "new", payload: UpsertQuoteRequest) => {
    if (id === "new") await adminApi.createQuote(payload);
    else await adminApi.updateQuote(id, payload);
    await loadAll();
    showToast("Quote saved to MySQL");
  };

  const handleDeleteQuote = async (id: number) => {
    await adminApi.deleteQuote(id);
    await loadAll();
    showToast("Quote deleted");
  };

  const handleSavePassage = async (id: number | "new", payload: UpsertPassageRequest) => {
    if (id === "new") await adminApi.createPassage(payload);
    else await adminApi.updatePassage(id, payload);
    await loadAll();
    showToast("Passage saved to MySQL");
  };

  const handleDeletePassage = async (id: number) => {
    await adminApi.deletePassage(id);
    await loadAll();
    showToast("Passage deleted");
  };

  const handleSavePhilosopher = async (
    id: number | "new",
    payload: UpsertPhilosopherRequest
  ) => {
    if (id === "new") await adminApi.createPhilosopher(payload);
    else await adminApi.updatePhilosopher(id, payload);
    await loadAll();
    showToast("Philosopher saved to MySQL");
  };

  const handleDeletePhilosopher = async (id: number) => {
    await adminApi.deletePhilosopher(id);
    await loadAll();
    showToast("Philosopher deleted");
  };

  const handleSaveAnthology = async (id: number | "new", payload: UpsertAnthologyRequest) => {
    if (id === "new") await adminApi.createAnthology(payload);
    else await adminApi.updateAnthology(id, payload);
    await loadAll();
    showToast("Anthology saved to MySQL");
  };

  const handleDeleteAnthology = async (id: number) => {
    await adminApi.deleteAnthology(id);
    await loadAll();
    showToast("Anthology deleted");
  };

  const handleCreateTag = async (payload: CreateTagRequest) => {
    await adminApi.createTag(payload);
    await loadAll();
    showToast("Tag created in MySQL");
  };

  const handleDeleteTag = async (id: number) => {
    await adminApi.deleteTag(id);
    await loadAll();
    showToast("Tag removed");
  };

  const navItems: {
    key: AdminSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { key: "overview", label: "Overview & Schedule", icon: CalendarDays },
    { key: "curations", label: "Daily Axioms & Discourses", icon: Compass },
    { key: "passages", label: "Canonical Works & Passages", icon: BookOpen },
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
    { key: "tags", label: "Virtue & Theme Tags", icon: Tags },
  ];

  return (
    <div className="flex min-h-screen bg-parchment text-ink">
      {/* Left Navigation Sidebar */}
      <aside className="flex w-[240px] shrink-0 flex-col justify-between border-r border-stone-border bg-sidebar">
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
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-stone-border bg-surface font-serif text-xs font-semibold text-bronze">
              SC
            </div>
            <div className="leading-tight">
              <div className="text-xs font-semibold text-ink">Solo Curator</div>
              <div className="text-[11px] text-ink-muted">Stoa Archive · v2.4</div>
            </div>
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
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search passages, quotes, or philosophers"
                className="w-72 rounded-xl border border-stone-border bg-parchment py-2 pr-3 pl-9 text-xs text-ink placeholder:text-ink-muted focus:border-bronze focus:outline-none"
              />
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                dbConnected
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  dbConnected ? "bg-emerald-600" : "bg-amber-500"
                }`}
              />
              {dbConnected ? "Connected · MySQL" : "Connecting..."}
            </span>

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
            <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
              {errorBanner}
            </div>
          )}
          {toast && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
              {toast}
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
          {!data ? (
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
            <CatalogWorkspaces
              section={section}
              data={data}
              searchQuery={searchQuery}
              createNonce={createNonce}
              onJumpSection={(target, curationId) => {
                setSection(target);
                if (curationId !== undefined) setSelectedCurationId(curationId);
              }}
              onSaveQuote={handleSaveQuote}
              onDeleteQuote={handleDeleteQuote}
              onSavePassage={handleSavePassage}
              onDeletePassage={handleDeletePassage}
              onSavePhilosopher={handleSavePhilosopher}
              onDeletePhilosopher={handleDeletePhilosopher}
              onSaveAnthology={handleSaveAnthology}
              onDeleteAnthology={handleDeleteAnthology}
              onCreateTag={handleCreateTag}
              onDeleteTag={handleDeleteTag}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
