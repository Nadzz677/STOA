import { useCallback, useEffect, useRef, useState } from "react";
import {
  ApiHttpError,
  clearAuthToken,
  getCachedProfile,
  hasAuthToken,
  setUnauthorizedListener,
  stoaApi,
} from "./lib/api";
import {
  buildSeedFigures,
  buildSeedLibrary,
  buildSeedQuotes,
  buildSeedToday,
} from "./lib/mockSeed";
import type {
  AuthResponseDto,
  FiguresResponseDto,
  LibraryResponseDto,
  PassageDetailDto,
  PhilosopherDetailResponseDto,
  PractitionerProfileDto,
  QuoteDto,
  QuotesResponseDto,
  ReaderSession,
  SaveExaminationRequest,
  TabKey,
  TodayResponseDto,
  UpdateProfileRequest,
} from "./types/api";
import { HeaderBar } from "./components/HeaderBar";
import { BottomTabBar } from "./components/BottomTabBar";
import { PassageReaderSheet } from "./components/PassageReaderSheet";
import { PhilosopherProfileSheet } from "./components/PhilosopherProfileSheet";
import { ProfileSheet, type ProfileView } from "./components/ProfileSheet";
import { WallpaperModal } from "./components/WallpaperModal";
import {
  OnboardingAuthFlow,
  WELCOME_TOUR_STORAGE_KEY,
} from "./components/OnboardingAuthFlow";
import { TodayScreen } from "./screens/TodayScreen";
import { LibraryScreen } from "./screens/LibraryScreen";
import { QuotesScreen } from "./screens/QuotesScreen";
import { FiguresScreen } from "./screens/FiguresScreen";

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

export interface AppProps {
  previewMode?: boolean;
  showWelcomePreview?: boolean;
  onCloseWelcomePreview?: () => void;
}

export function App({
  previewMode = false,
  showWelcomePreview = false,
  onCloseWelcomePreview,
}: AppProps = {}) {
  const [activeTab, setActiveTab] = useState<TabKey>("today");
  const [authVersion, setAuthVersion] = useState(0);
  const [authReady, setAuthReady] = useState(() => previewMode);
  const [isAuthenticated, setIsAuthenticated] = useState(() => previewMode);
  const [syncNonce, setSyncNonce] = useState(0);
  const [dataSource, setDataSource] = useState<"connecting" | "live" | "seed">("connecting");
  const autoRetriedRef = useRef(false);

  const [todayData, setTodayData] = useState<TodayResponseDto>(() => buildSeedToday());
  const [libraryData, setLibraryData] = useState<LibraryResponseDto>(() => buildSeedLibrary());
  const [quotesData, setQuotesData] = useState<QuotesResponseDto>(() => buildSeedQuotes());
  const [figuresData, setFiguresData] = useState<FiguresResponseDto>(() => buildSeedFigures());

  const [libraryCategory, setLibraryCategory] = useState("ALL");
  const [libraryQuery, setLibraryQuery] = useState("");
  const debouncedLibraryQuery = useDebouncedValue(libraryQuery, 250);

  const [quotesPhilosopher, setQuotesPhilosopher] = useState("all");
  const [quotesSavedOnly, setQuotesSavedOnly] = useState(false);
  const [quotesQuery, setQuotesQuery] = useState("");
  const debouncedQuotesQuery = useDebouncedValue(quotesQuery, 250);

  const [figuresEra, setFiguresEra] = useState("ALL_ERAS");
  const [figuresQuery, setFiguresQuery] = useState("");
  const debouncedFiguresQuery = useDebouncedValue(figuresQuery, 250);

  const [readerSession, setReaderSession] = useState<ReaderSession | null>(null);
  const [figureDetail, setFigureDetail] = useState<PhilosopherDetailResponseDto | null>(null);
  const [wallpaperQuote, setWallpaperQuote] = useState<QuoteDto | null>(null);

  const [profileView, setProfileView] = useState<ProfileView | null>(null);
  const [profileData, setProfileData] = useState<PractitionerProfileDto | null>(null);

  const quotesSavedOnlyRef = useRef(quotesSavedOnly);
  quotesSavedOnlyRef.current = quotesSavedOnly;

  const hasModalOpen = Boolean(
    readerSession || figureDetail || wallpaperQuote || profileView
  );

  // Sync unauthorized listener so expired tokens return cleanly to Auth gate
  useEffect(() => {
    setUnauthorizedListener(() => {
      if (!previewMode) {
        setIsAuthenticated(false);
        setProfileData(null);
        setProfileView(null);
      }
      setAuthVersion((v) => v + 1);
    });
    return () => setUnauthorizedListener(null);
  }, [previewMode]);

  // Verify mandatory authenticated session on startup and auth changes
  useEffect(() => {
    if (previewMode) {
      setAuthReady(true);
      setIsAuthenticated(true);
      return;
    }

    let cancelled = false;
    const verifySession = async () => {
      if (!hasAuthToken()) {
        if (!cancelled) {
          setIsAuthenticated(false);
          setProfileData(null);
          setAuthReady(true);
        }
        return;
      }

      try {
        const res = await stoaApi.getProfile();
        if (cancelled) return;
        if (!res.data.user.isGuest) {
          setProfileData(res.data);
          setIsAuthenticated(true);
        } else {
          const cached = res.source === "seed" ? getCachedProfile() : null;
          if (cached && !cached.user.isGuest) {
            setProfileData(cached);
            setIsAuthenticated(true);
          } else {
            clearAuthToken();
            setProfileData(null);
            setIsAuthenticated(false);
          }
        }
      } catch {
        if (!cancelled) {
          clearAuthToken();
          setProfileData(null);
          setIsAuthenticated(false);
        }
      } finally {
        if (!cancelled) {
          setAuthReady(true);
        }
      }
    };

    void verifySession();
    return () => {
      cancelled = true;
    };
  }, [previewMode, authVersion]);

  // Lock background body scroll whenever any sheet/modal is open
  useEffect(() => {
    if (!hasModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [hasModalOpen]);

  // Integrate modal stack with Android hardware/gesture Back via History API
  const modalDepthRef = useRef(0);
  useEffect(() => {
    if (previewMode) return;
    if (hasModalOpen && modalDepthRef.current === 0) {
      window.history.pushState({ stoaModal: true }, "");
      modalDepthRef.current = 1;
    } else if (!hasModalOpen && modalDepthRef.current > 0) {
      modalDepthRef.current = 0;
      if (window.history.state?.stoaModal) {
        window.history.back();
      }
    }
  }, [hasModalOpen, previewMode]);

  useEffect(() => {
    if (previewMode) return;
    const onPopState = () => {
      if (wallpaperQuote) {
        setWallpaperQuote(null);
      } else if (readerSession) {
        setReaderSession(null);
      } else if (figureDetail) {
        setFigureDetail(null);
      } else if (profileView === "account") {
        setProfileView("settings");
      } else if (profileView === "settings") {
        setProfileView("profile");
      } else if (profileView === "profile") {
        setProfileView(null);
      }
      modalDepthRef.current = 0;
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [wallpaperQuote, readerSession, figureDetail, profileView, previewMode]);

  const handleSelectTab = (tab: TabKey) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  };

  const recordSource = useCallback((source: "live" | "seed") => {
    setDataSource((prev) => {
      if (source === "live") return "live";
      return prev === "live" ? "live" : "seed";
    });
  }, []);

  useEffect(() => {
    if (dataSource !== "seed" || autoRetriedRef.current) return;
    autoRetriedRef.current = true;
    const timer = window.setTimeout(() => {
      setDataSource("connecting");
      setSyncNonce((n) => n + 1);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [dataSource]);

  const handleManualSync = () => {
    setDataSource("connecting");
    setSyncNonce((n) => n + 1);
  };

  useEffect(() => {
    if (!previewMode && !isAuthenticated) return;
    const controller = new AbortController();
    stoaApi
      .getToday(controller.signal)
      .then((res) => {
        setTodayData(res.data);
        recordSource(res.source);
      })
      .catch(() => {
        // Ignore aborts
      });
    return () => controller.abort();
  }, [previewMode, isAuthenticated, authVersion, syncNonce, recordSource]);

  useEffect(() => {
    if (!previewMode && !isAuthenticated) return;
    const controller = new AbortController();
    stoaApi
      .getLibrary({ category: libraryCategory, q: debouncedLibraryQuery }, controller.signal)
      .then((res) => {
        setLibraryData(res.data);
        recordSource(res.source);
      })
      .catch(() => {
        // Ignore aborts
      });
    return () => controller.abort();
  }, [
    previewMode,
    isAuthenticated,
    libraryCategory,
    debouncedLibraryQuery,
    authVersion,
    syncNonce,
    recordSource,
  ]);

  const reloadQuotes = useCallback(
    (signal?: AbortSignal) => {
      return stoaApi
        .getQuotes(
          {
            philosopher: quotesPhilosopher,
            mode: quotesSavedOnly ? "saved" : "trending",
            q: debouncedQuotesQuery,
          },
          signal
        )
        .then((res) => {
          setQuotesData(res.data);
          recordSource(res.source);
        });
    },
    [quotesPhilosopher, quotesSavedOnly, debouncedQuotesQuery, recordSource]
  );

  useEffect(() => {
    if (!previewMode && !isAuthenticated) return;
    const controller = new AbortController();
    reloadQuotes(controller.signal).catch(() => {
      // Ignore aborts
    });
    return () => controller.abort();
  }, [previewMode, isAuthenticated, reloadQuotes, authVersion, syncNonce]);

  useEffect(() => {
    if (!previewMode && !isAuthenticated) return;
    const controller = new AbortController();
    stoaApi
      .getFigures({ era: figuresEra, q: debouncedFiguresQuery }, controller.signal)
      .then((res) => {
        setFiguresData(res.data);
        recordSource(res.source);
      })
      .catch(() => {
        // Ignore aborts
      });
    return () => controller.abort();
  }, [previewMode, isAuthenticated, figuresEra, debouncedFiguresQuery, authVersion, syncNonce, recordSource]);

  const openAuthPrompt = async () => {
    setProfileView("account");
    if (!profileData) {
      const res = await stoaApi.getProfile();
      setProfileData(res.data);
    }
  };

  const handleOpenProfileSheet = async () => {
    setProfileView("profile");
    const res = await stoaApi.getProfile();
    setProfileData(res.data);
  };

  const handleUpdateProfile = async (payload: UpdateProfileRequest) => {
    const res = await stoaApi.updateProfile(payload);
    setProfileData(res.data);
    setTodayData((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        displayName: res.data.user.displayName,
        stoicStateBadge: res.data.user.stoicStateBadge,
        currentStreakDays: res.data.user.currentStreakDays,
        longestStreakDays: res.data.user.longestStreakDays,
      },
    }));
    return res.data;
  };

  const handleAuthSuccess = (auth: AuthResponseDto) => {
    setProfileData(auth.profile);
    setTodayData((prev) => ({
      ...prev,
      user: {
        id: auth.profile.user.id,
        displayName: auth.profile.user.displayName,
        stoicStateBadge: auth.profile.user.stoicStateBadge,
        currentStreakDays: auth.profile.user.currentStreakDays,
        longestStreakDays: auth.profile.user.longestStreakDays,
        avatarUrl: auth.profile.user.avatarUrl,
      },
    }));
    setIsAuthenticated(true);
    setAuthReady(true);
    setAuthVersion((v) => v + 1);
  };

  const handleLogout = async () => {
    await stoaApi.logout();
    setProfileView(null);
    setProfileData(null);
    if (!previewMode) {
      setIsAuthenticated(false);
    }
    setAuthVersion((v) => v + 1);
  };

  const handleOpenSinglePassage = (passage: PassageDetailDto) => {
    const isAlreadyCompleted =
      libraryData.activeProgress?.workId === passage.workId &&
      libraryData.activeProgress?.status === "COMPLETED";

    setReaderSession({
      collectionTitle: passage.workTitle,
      subtitle: passage.philosopherName,
      workId: passage.workId,
      isCompleted: isAlreadyCompleted,
      passages: [passage],
      initialIndex: 0,
    });
  };

  const handleOpenWork = async (workSlug: string, currentPassageId?: number) => {
    const res = await stoaApi.getWorkReader(workSlug);
    const { work, passages, activeProgress } = res.data;
    const targetId = currentPassageId ?? activeProgress?.currentPassageId;
    const idx = targetId ? Math.max(0, passages.findIndex((p) => p.id === targetId)) : 0;

    setReaderSession({
      collectionTitle: work.title,
      subtitle: work.philosopherName,
      workId: work.id,
      workSlug: work.slug,
      isCompleted: activeProgress?.status === "COMPLETED",
      passages,
      initialIndex: idx,
    });
  };

  const handleOpenAnthology = async (anthologySlug: string) => {
    const res = await stoaApi.getAnthologyReader(anthologySlug);
    setReaderSession({
      collectionTitle: res.data.anthology.title,
      subtitle: `${res.data.passages.length} curated passages`,
      passages: res.data.passages,
      initialIndex: 0,
    });
  };

  const handleOpenFigureProfile = async (philosopherSlug: string) => {
    const res = await stoaApi.getFigureDetail(philosopherSlug);
    setFigureDetail(res.data);
  };

  const handleReadFigureCanon = async (philosopherSlug: string) => {
    const res = await stoaApi.getFigureDetail(philosopherSlug);
    const { works, passages } = res.data;
    if (works.length > 0) {
      await handleOpenWork(works[0].slug);
    } else if (passages.length > 0) {
      handleOpenSinglePassage(passages[0]);
    } else {
      setFigureDetail(res.data);
    }
  };

  const handleMarkReadingComplete = async (
    workId: number,
    lastPassage: PassageDetailDto,
    _total: number
  ) => {
    const targetWorkId = workId || lastPassage.workId;
    try {
      const res = await stoaApi.updateReadingProgress({
        workId: targetWorkId,
        currentPassageId: lastPassage.id,
        progressPercent: 100,
        minutesRemaining: 0,
      });
      setLibraryData((prev) => ({
        ...prev,
        activeProgress: res.data,
      }));
      setReaderSession((prev) => (prev ? { ...prev, isCompleted: true } : null));

      const [todayRes, profileRes] = await Promise.all([
        stoaApi.getToday(),
        stoaApi.getProfile(),
      ]);
      setTodayData(todayRes.data);
      if (!profileRes.data.user.isGuest) {
        setProfileData(profileRes.data);
      }
    } catch (err) {
      if (err instanceof ApiHttpError && err.status === 401 && previewMode) {
        setReaderSession((prev) => (prev ? { ...prev, isCompleted: true } : null));
        return;
      }
      throw err;
    }
  };

  const handleDrawRandomFragment = async () => {
    const res = await stoaApi.getRandomFragment();
    handleOpenSinglePassage(res.data);
  };

  const handleSaveExamination = async (payload: SaveExaminationRequest) => {
    try {
      const res = await stoaApi.saveExamination(payload);
      setTodayData((prev) => ({
        ...prev,
        user: res.data.user,
        eveningExamination: res.data.examination,
      }));
      return res.data;
    } catch (err) {
      if (err instanceof ApiHttpError && err.status === 401) {
        await openAuthPrompt();
      }
      throw err;
    }
  };

  const handleToggleBookmark = async (quoteId: number) => {
    try {
      const res = await stoaApi.toggleQuoteBookmark(quoteId);
      const { isBookmarked, favoritesCount } = res.data;

      setTodayData((prev) => ({
        ...prev,
        axiomOfTheDay:
          prev.axiomOfTheDay.id === quoteId
            ? { ...prev.axiomOfTheDay, isBookmarked, favoritesCount }
            : prev.axiomOfTheDay,
      }));

      if (quotesSavedOnlyRef.current && isBookmarked) {
        await reloadQuotes();
      } else {
        setQuotesData((prev) => {
          const updated = prev.quotes.map((q) =>
            q.id === quoteId ? { ...q, isBookmarked, favoritesCount } : q
          );
          return {
            ...prev,
            quotes: quotesSavedOnlyRef.current ? updated.filter((q) => q.isBookmarked) : updated,
          };
        });
      }

      setFigureDetail((prev) =>
        prev
          ? {
              ...prev,
              quotes: prev.quotes.map((q) =>
                q.id === quoteId ? { ...q, isBookmarked, favoritesCount } : q
              ),
            }
          : null
      );
    } catch (err) {
      if (err instanceof ApiHttpError && err.status === 401) {
        await openAuthPrompt();
      }
    }
  };

  const handleNavigateQuotesFromFigure = (philosopherSlug: string) => {
    setQuotesPhilosopher(philosopherSlug);
    setQuotesSavedOnly(false);
    handleSelectTab("quotes");
  };

  if (previewMode && showWelcomePreview) {
    return (
      <OnboardingAuthFlow
        initialStage="tour"
        previewMode
        onAuthSuccess={handleAuthSuccess}
        onExitPreviewTour={onCloseWelcomePreview}
      />
    );
  }

  if (!previewMode && !authReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-parchment px-6 text-ink">
        <div className="font-serif text-2xl font-medium tracking-[0.18em] text-ink">STOA</div>
        <p className="mt-2 text-xs text-ink-muted">Preparing your classical companion...</p>
      </div>
    );
  }

  if (!previewMode && !isAuthenticated) {
    let hasSeenTour = false;
    try {
      hasSeenTour = window.localStorage.getItem(WELCOME_TOUR_STORAGE_KEY) === "1";
    } catch {
      hasSeenTour = false;
    }

    return (
      <OnboardingAuthFlow
        initialStage={hasSeenTour ? "auth" : "tour"}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  return (
    <div className="min-h-screen bg-parchment text-ink">
      <HeaderBar
        user={todayData.user}
        onOpenProfile={handleOpenProfileSheet}
        previewMode={previewMode}
      />

      {dataSource !== "live" && (
        <div
          className={`mx-auto flex max-w-md items-center justify-between gap-2 px-4 py-2 text-[11px] font-medium ${
            dataSource === "connecting"
              ? "bg-stone-recessed/80 text-ink-muted"
              : "border-b border-amber-200/70 bg-amber-50 text-amber-900"
          }`}
        >
          <span>
            {dataSource === "connecting"
              ? "Syncing full Stoic Archive from STOA Cloud..."
              : "Offline archive shown · Tap to sync live database"}
          </span>
          {dataSource === "seed" && (
            <button
              type="button"
              onClick={handleManualSync}
              className="shrink-0 rounded-full border border-amber-300 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-amber-900 active:scale-95"
            >
              Sync Now
            </button>
          )}
        </div>
      )}

      <main className="mx-auto max-w-md px-4 pt-5 pb-28">
        {activeTab === "today" && (
          <TodayScreen
            data={todayData}
            onOpenPassage={handleOpenSinglePassage}
            onToggleBookmark={handleToggleBookmark}
            onSaveExamination={handleSaveExamination}
          />
        )}
        {activeTab === "library" && (
          <LibraryScreen
            data={libraryData}
            selectedCategory={libraryCategory}
            searchQuery={libraryQuery}
            onSelectCategory={setLibraryCategory}
            onChangeSearch={setLibraryQuery}
            onOpenWork={handleOpenWork}
            onOpenAnthology={handleOpenAnthology}
            onDrawRandom={handleDrawRandomFragment}
          />
        )}
        {activeTab === "quotes" && (
          <QuotesScreen
            data={quotesData}
            selectedPhilosopher={quotesPhilosopher}
            savedOnly={quotesSavedOnly}
            searchQuery={quotesQuery}
            onSelectPhilosopher={setQuotesPhilosopher}
            onToggleSavedOnly={() => setQuotesSavedOnly((v) => !v)}
            onChangeSearch={setQuotesQuery}
            onToggleBookmark={handleToggleBookmark}
            onOpenWallpaper={setWallpaperQuote}
          />
        )}
        {activeTab === "figures" && (
          <FiguresScreen
            data={figuresData}
            selectedEra={figuresEra}
            searchQuery={figuresQuery}
            onSelectEra={setFiguresEra}
            onChangeSearch={setFiguresQuery}
            onNavigateQuotes={handleNavigateQuotesFromFigure}
            onOpenProfile={handleOpenFigureProfile}
            onReadCanon={handleReadFigureCanon}
          />
        )}
      </main>

      <BottomTabBar activeTab={activeTab} onSelectTab={handleSelectTab} />

      <PassageReaderSheet
        session={readerSession}
        previewMode={previewMode}
        onClose={() => setReaderSession(null)}
        onMarkComplete={handleMarkReadingComplete}
      />
      <PhilosopherProfileSheet
        detail={figureDetail}
        onClose={() => setFigureDetail(null)}
        onOpenWork={handleOpenWork}
        onOpenPassage={handleOpenSinglePassage}
        onNavigateQuotes={handleNavigateQuotesFromFigure}
        onToggleBookmark={handleToggleBookmark}
      />
      <ProfileSheet
        view={profileView}
        previewMode={previewMode}
        profile={profileData}
        onNavigate={setProfileView}
        onUpdateProfile={handleUpdateProfile}
        onAuthSuccess={handleAuthSuccess}
        onLogout={handleLogout}
      />
      <WallpaperModal quote={wallpaperQuote} onClose={() => setWallpaperQuote(null)} />
    </div>
  );
}

export default App;
