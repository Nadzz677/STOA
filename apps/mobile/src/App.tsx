import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import {
  ApiHttpError,
  clearAuthToken,
  getCachedAnthologyReader,
  getCachedFigureDetail,
  getCachedFigures,
  getCachedLibrary,
  getCachedProfile,
  getCachedQuotes,
  getCachedToday,
  getCachedWorkReader,
  hasAuthToken,
  setUnauthorizedListener,
  stoaApi,
  warmUpApi,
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
  WorkCardDto,
} from "./types/api";
import { HeaderBar } from "./components/HeaderBar";
import { BottomTabBar } from "./components/BottomTabBar";
import type { ProfileView } from "./components/ProfileSheet";
import {
  OnboardingAuthFlow,
  WELCOME_TOUR_STORAGE_KEY,
} from "./components/OnboardingAuthFlow";
import { TodayScreen } from "./screens/TodayScreen";
import { LibraryScreen } from "./screens/LibraryScreen";
import { QuotesScreen } from "./screens/QuotesScreen";
import { FiguresScreen } from "./screens/FiguresScreen";

const loadPassageReaderSheet = () =>
  import("./components/PassageReaderSheet").then((m) => ({
    default: m.PassageReaderSheet,
  }));
const PassageReaderSheet = lazy(loadPassageReaderSheet);
const loadAllCanonicalWorksPage = () =>
  import("./components/AllCanonicalWorksPage").then((m) => ({
    default: m.AllCanonicalWorksPage,
  }));
const AllCanonicalWorksPage = lazy(loadAllCanonicalWorksPage);
const CompletedWorksPage = lazy(() =>
  import("./components/CompletedWorksPage").then((m) => ({
    default: m.CompletedWorksPage,
  }))
);
const PhilosopherProfileSheet = lazy(() =>
  import("./components/PhilosopherProfileSheet").then((m) => ({
    default: m.PhilosopherProfileSheet,
  }))
);
const ProfileSheet = lazy(() =>
  import("./components/ProfileSheet").then((m) => ({
    default: m.ProfileSheet,
  }))
);
const WallpaperModal = lazy(() =>
  import("./components/WallpaperModal").then((m) => ({
    default: m.WallpaperModal,
  }))
);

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
  const [authReady, setAuthReady] = useState(() => {
    if (previewMode) return true;
    const cached = getCachedProfile();
    return Boolean(!hasAuthToken() || (cached && !cached.user.isGuest));
  });
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    if (previewMode) return true;
    const cached = getCachedProfile();
    return Boolean(hasAuthToken() && cached && !cached.user.isGuest);
  });
  const [syncNonce, setSyncNonce] = useState(0);
  const [dataSource, setDataSource] = useState<"connecting" | "live" | "seed">("connecting");
  const retryCountRef = useRef(0);
  const lastFocusSyncRef = useRef(0);
  const workRequestIdRef = useRef(0);
  const prefetchedSlugsRef = useRef(new Set<string>());
  const hasBootStaggeredRef = useRef(false);

  const [todayData, setTodayData] = useState<TodayResponseDto>(() => {
    const base = getCachedToday() ?? buildSeedToday();
    const cachedProfile = getCachedProfile();
    if (!previewMode && cachedProfile && !cachedProfile.user.isGuest) {
      return {
        ...base,
        user: {
          id: cachedProfile.user.id,
          displayName: cachedProfile.user.displayName,
          stoicStateBadge: cachedProfile.user.stoicStateBadge,
          currentStreakDays: cachedProfile.user.currentStreakDays,
          longestStreakDays: cachedProfile.user.longestStreakDays,
          avatarUrl: cachedProfile.user.avatarUrl,
        },
      };
    }
    return base;
  });
  const [libraryData, setLibraryData] = useState<LibraryResponseDto>(
    () => getCachedLibrary() ?? buildSeedLibrary()
  );
  const [allWorksList, setAllWorksList] = useState<WorkCardDto[]>(
    () => (getCachedLibrary() ?? buildSeedLibrary()).canonicalWorks
  );
  const [quotesData, setQuotesData] = useState<QuotesResponseDto>(
    () => getCachedQuotes() ?? buildSeedQuotes()
  );
  const [figuresData, setFiguresData] = useState<FiguresResponseDto>(
    () => getCachedFigures() ?? buildSeedFigures()
  );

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

  const [allWorksOpen, setAllWorksOpen] = useState(false);
  const [completedWorksOpen, setCompletedWorksOpen] = useState(false);
  const [readerSession, setReaderSession] = useState<ReaderSession | null>(null);
  const [figureDetail, setFigureDetail] = useState<PhilosopherDetailResponseDto | null>(null);
  const [wallpaperQuote, setWallpaperQuote] = useState<QuoteDto | null>(null);

  const [profileView, setProfileView] = useState<ProfileView | null>(null);
  const [profileData, setProfileData] = useState<PractitionerProfileDto | null>(() =>
    getCachedProfile()
  );

  const quotesSavedOnlyRef = useRef(quotesSavedOnly);
  quotesSavedOnlyRef.current = quotesSavedOnly;

  const hasModalOpen = Boolean(
    readerSession ||
      figureDetail ||
      allWorksOpen ||
      completedWorksOpen ||
      wallpaperQuote ||
      profileView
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
          setTodayData((prev) => ({
            ...prev,
            user: {
              id: res.data.user.id,
              displayName: res.data.user.displayName,
              stoicStateBadge: res.data.user.stoicStateBadge,
              currentStreakDays: res.data.user.currentStreakDays,
              longestStreakDays: res.data.user.longestStreakDays,
              avatarUrl: res.data.user.avatarUrl,
            },
          }));
          setIsAuthenticated(true);
        } else {
          // If server returned guest (live 401 fallback handled by unauthorizedListener)
          // or offline seed, preserve cached session when offline.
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
          const cached = getCachedProfile();
          if (hasAuthToken() && cached && !cached.user.isGuest) {
            setProfileData(cached);
            setIsAuthenticated(true);
          } else {
            clearAuthToken();
            setProfileData(null);
            setIsAuthenticated(false);
          }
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
      } else if (completedWorksOpen) {
        setCompletedWorksOpen(false);
      } else if (allWorksOpen) {
        setAllWorksOpen(false);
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
  }, [
    wallpaperQuote,
    readerSession,
    figureDetail,
    completedWorksOpen,
    allWorksOpen,
    profileView,
    previewMode,
  ]);

  const handleSelectTab = (tab: TabKey) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  };

  const recordSource = useCallback((source: "live" | "seed") => {
    setDataSource((prev) => {
      if (source === "live") {
        retryCountRef.current = 0;
        return "live";
      }
      return prev === "live" ? "live" : "seed";
    });
  }, []);

  // Warm up API connection and prefetch reader/catalog chunks on idle
  useEffect(() => {
    warmUpApi();
    const timer = window.setTimeout(() => {
      void loadPassageReaderSheet();
      void loadAllCanonicalWorksPage();
    }, 600);
    return () => window.clearTimeout(timer);
  }, []);

  // Re-sync live database automatically on focus, foreground resume, or reconnect
  useEffect(() => {
    if (!previewMode && !isAuthenticated) return;
    const triggerSyncIfStale = () => {
      const now = Date.now();
      if (now - lastFocusSyncRef.current < 15_000) return;
      lastFocusSyncRef.current = now;
      setSyncNonce((n) => n + 1);
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        triggerSyncIfStale();
      }
    };
    window.addEventListener("focus", triggerSyncIfStale);
    window.addEventListener("online", triggerSyncIfStale);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", triggerSyncIfStale);
      window.removeEventListener("online", triggerSyncIfStale);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [previewMode, isAuthenticated]);

  // Progressive retry when API is waking from cold start
  useEffect(() => {
    if (dataSource !== "seed" || retryCountRef.current >= 3) return;
    const delays = [2000, 5000, 10000];
    const delayMs = delays[retryCountRef.current] ?? 10000;
    retryCountRef.current += 1;
    const timer = window.setTimeout(() => {
      setDataSource("connecting");
      setSyncNonce((n) => n + 1);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [dataSource]);

  const handleManualSync = () => {
    retryCountRef.current = 0;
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
    const run = () => {
      stoaApi
        .getLibrary({ category: libraryCategory, q: debouncedLibraryQuery }, controller.signal)
        .then((res) => {
          setLibraryData(res.data);
          recordSource(res.source);
          if (libraryCategory === "ALL" && !debouncedLibraryQuery.trim()) {
            setAllWorksList(res.data.canonicalWorks);
          }
          if (res.source === "live") {
            const topSlugs = res.data.canonicalWorks
              .slice(0, 4)
              .map((w) => w.slug)
              .filter((s) => !prefetchedSlugsRef.current.has(s));
            if (topSlugs.length > 0) {
              for (const s of topSlugs) prefetchedSlugsRef.current.add(s);
              window.setTimeout(() => {
                void stoaApi.prefetchWorkReaders(topSlugs);
              }, 350);
            }
          }
        })
        .catch(() => {
          // Ignore aborts
        });
    };

    const shouldStagger =
      !hasBootStaggeredRef.current &&
      activeTab !== "library" &&
      Boolean(getCachedLibrary());
    if (shouldStagger) {
      const timer = window.setTimeout(run, 120);
      return () => {
        window.clearTimeout(timer);
        controller.abort();
      };
    }
    run();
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
    const shouldStagger =
      !hasBootStaggeredRef.current &&
      activeTab !== "quotes" &&
      Boolean(getCachedQuotes());
    if (shouldStagger) {
      const timer = window.setTimeout(() => {
        reloadQuotes(controller.signal).catch(() => {});
      }, 150);
      return () => {
        window.clearTimeout(timer);
        controller.abort();
      };
    }
    reloadQuotes(controller.signal).catch(() => {
      // Ignore aborts
    });
    return () => controller.abort();
  }, [previewMode, isAuthenticated, reloadQuotes, authVersion, syncNonce]);

  useEffect(() => {
    if (!previewMode && !isAuthenticated) return;
    const controller = new AbortController();
    const run = () => {
      hasBootStaggeredRef.current = true;
      stoaApi
        .getFigures({ era: figuresEra, q: debouncedFiguresQuery }, controller.signal)
        .then((res) => {
          setFiguresData(res.data);
          recordSource(res.source);
        })
        .catch(() => {
          // Ignore aborts
        });
    };
    const shouldStagger =
      !hasBootStaggeredRef.current &&
      activeTab !== "figures" &&
      Boolean(getCachedFigures());
    if (shouldStagger) {
      const timer = window.setTimeout(run, 180);
      return () => {
        window.clearTimeout(timer);
        controller.abort();
      };
    }
    run();
    return () => controller.abort();
  }, [previewMode, isAuthenticated, figuresEra, debouncedFiguresQuery, authVersion, syncNonce, recordSource]);

  const openAuthPrompt = () => {
    setProfileView("account");
    void stoaApi.getProfile().then((res) => {
      setProfileData(res.data);
    });
  };

  const handleOpenProfileSheet = () => {
    setProfileView("profile");
    void stoaApi.getProfile().then((res) => {
      setProfileData(res.data);
      if (res.source === "live" && !res.data.user.isGuest) {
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
      }
    });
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
    const reqId = ++workRequestIdRef.current;
    const cached = getCachedWorkReader(workSlug);

    if (cached) {
      const targetId = currentPassageId ?? cached.activeProgress?.currentPassageId;
      const idx = targetId
        ? Math.max(0, cached.passages.findIndex((p) => p.id === targetId))
        : 0;
      setReaderSession({
        collectionTitle: cached.work.title,
        subtitle: cached.work.philosopherName,
        workId: cached.work.id,
        workSlug: cached.work.slug,
        isCompleted: cached.activeProgress?.status === "COMPLETED",
        isLoading: false,
        passages: cached.passages,
        initialIndex: idx,
      });
    } else {
      const knownWork =
        allWorksList.find((w) => w.slug === workSlug) ??
        libraryData.canonicalWorks.find((w) => w.slug === workSlug);
      const isProgressMatch = libraryData.activeProgress?.workSlug === workSlug;

      setReaderSession({
        collectionTitle:
          knownWork?.title ??
          (isProgressMatch ? libraryData.activeProgress?.workTitle : undefined) ??
          "Loading Canonical Work...",
        subtitle:
          knownWork?.philosopherName ??
          (isProgressMatch ? libraryData.activeProgress?.philosopherName : undefined),
        workId: knownWork?.id ?? (isProgressMatch ? libraryData.activeProgress?.workId : undefined),
        workSlug,
        isCompleted:
          isProgressMatch && libraryData.activeProgress?.status === "COMPLETED",
        isLoading: true,
        passages: [],
        initialIndex: 0,
      });
    }

    try {
      const res = await stoaApi.getWorkReader(workSlug);
      if (workRequestIdRef.current !== reqId) return;
      const { work, passages, activeProgress } = res.data;
      const targetId = currentPassageId ?? activeProgress?.currentPassageId;
      const idx = targetId ? Math.max(0, passages.findIndex((p) => p.id === targetId)) : 0;

      setReaderSession((prev) => {
        if (!prev || prev.workSlug !== workSlug) return prev;
        return {
          collectionTitle: work.title,
          subtitle: work.philosopherName,
          workId: work.id,
          workSlug: work.slug,
          isCompleted: activeProgress?.status === "COMPLETED",
          isLoading: false,
          passages,
          initialIndex: idx,
        };
      });
    } catch {
      if (workRequestIdRef.current !== reqId) return;
      setReaderSession((prev) => (prev ? { ...prev, isLoading: false } : null));
    }
  };

  const handleOpenAnthology = async (anthologySlug: string) => {
    const cached = getCachedAnthologyReader(anthologySlug);
    const knownAnthology = libraryData.anthologies.find((a) => a.slug === anthologySlug);
    if (cached) {
      setReaderSession({
        collectionTitle: cached.anthology.title,
        subtitle: `${cached.passages.length} curated passages`,
        isLoading: false,
        passages: cached.passages,
        initialIndex: 0,
      });
    } else {
      setReaderSession({
        collectionTitle: knownAnthology?.title ?? "Thematic Anthology",
        subtitle: knownAnthology?.subtitleMeta,
        isLoading: true,
        passages: [],
        initialIndex: 0,
      });
    }

    const res = await stoaApi.getAnthologyReader(anthologySlug);
    setReaderSession({
      collectionTitle: res.data.anthology.title,
      subtitle: `${res.data.passages.length} curated passages`,
      isLoading: false,
      passages: res.data.passages,
      initialIndex: 0,
    });
  };

  const handleOpenFigureProfile = async (philosopherSlug: string) => {
    const cached = getCachedFigureDetail(philosopherSlug);
    if (cached) {
      setFigureDetail(cached);
    } else {
      const knownSage =
        figuresData.masters.find((m) => m.slug === philosopherSlug) ??
        (figuresData.spotlightSage?.slug === philosopherSlug ? figuresData.spotlightSage : null);
      if (knownSage) {
        setFigureDetail({
          philosopher: knownSage,
          works: allWorksList.filter((w) => w.philosopherId === knownSage.id),
          passages: [],
          quotes: quotesData.quotes.filter((q) => q.philosopherSlug === philosopherSlug),
        });
      }
    }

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

      const [todayRes, profileRes, libRes] = await Promise.all([
        stoaApi.getToday(),
        stoaApi.getProfile(),
        stoaApi.getLibrary({ category: libraryCategory, q: debouncedLibraryQuery }),
      ]);
      setTodayData(todayRes.data);
      setLibraryData(libRes.data);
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
            totalCanonicalCount={allWorksList.length}
            selectedCategory={libraryCategory}
            searchQuery={libraryQuery}
            onSelectCategory={setLibraryCategory}
            onChangeSearch={setLibraryQuery}
            onOpenWork={handleOpenWork}
            onOpenAllWorks={() => setAllWorksOpen(true)}
            onOpenCompletedWorks={() => setCompletedWorksOpen(true)}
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

      <Suspense fallback={null}>
        <AllCanonicalWorksPage
          open={allWorksOpen}
          previewMode={previewMode}
          works={
            allWorksList.length >= libraryData.canonicalWorks.length
              ? allWorksList
              : libraryData.canonicalWorks
          }
          completedWorkIds={new Set((libraryData.completedWorks ?? []).map((w) => w.id))}
          categories={libraryData.categories}
          initialCategory={libraryCategory}
          initialQuery={libraryQuery}
          onClose={() => setAllWorksOpen(false)}
          onOpenWork={(slug) => void handleOpenWork(slug)}
        />

        <CompletedWorksPage
          open={completedWorksOpen}
          previewMode={previewMode}
          works={libraryData.completedWorks ?? []}
          onClose={() => setCompletedWorksOpen(false)}
          onOpenWork={(slug) => void handleOpenWork(slug)}
        />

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
      </Suspense>
    </div>
  );
}

export default App;
