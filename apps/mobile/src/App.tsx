import { useEffect, useState } from "react";
import { stoaApi } from "./lib/api";
import {
  buildSeedFigures,
  buildSeedLibrary,
  buildSeedProfile,
  buildSeedQuotes,
  buildSeedToday,
} from "./lib/mockSeed";
import type {
  AuthResponseDto,
  DataSource,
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
import { ProfileSheet } from "./components/ProfileSheet";
import { WallpaperModal } from "./components/WallpaperModal";
import { TodayScreen } from "./screens/TodayScreen";
import { LibraryScreen } from "./screens/LibraryScreen";
import { QuotesScreen } from "./screens/QuotesScreen";
import { FiguresScreen } from "./screens/FiguresScreen";

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>("today");
  const [source, setSource] = useState<DataSource>("seed");
  const [authVersion, setAuthVersion] = useState(0);

  const [todayData, setTodayData] = useState<TodayResponseDto>(() => buildSeedToday());
  const [libraryData, setLibraryData] = useState<LibraryResponseDto>(() => buildSeedLibrary());
  const [quotesData, setQuotesData] = useState<QuotesResponseDto>(() => buildSeedQuotes());
  const [figuresData, setFiguresData] = useState<FiguresResponseDto>(() => buildSeedFigures());

  const [libraryCategory, setLibraryCategory] = useState("ALL");
  const [libraryQuery, setLibraryQuery] = useState("");

  const [quotesPhilosopher, setQuotesPhilosopher] = useState("all");
  const [quotesTag, setQuotesTag] = useState("");
  const [quotesSavedOnly, setQuotesSavedOnly] = useState(false);
  const [quotesQuery, setQuotesQuery] = useState("");

  const [figuresEra, setFiguresEra] = useState("ALL_ERAS");
  const [figuresQuery, setFiguresQuery] = useState("");

  const [readerSession, setReaderSession] = useState<ReaderSession | null>(null);
  const [figureDetail, setFigureDetail] = useState<PhilosopherDetailResponseDto | null>(null);
  const [wallpaperQuote, setWallpaperQuote] = useState<QuoteDto | null>(null);

  const [profileOpen, setProfileOpen] = useState(false);
  const [profileData, setProfileData] = useState<PractitionerProfileDto>(() => buildSeedProfile());

  const hasModalOpen = Boolean(
    readerSession || figureDetail || wallpaperQuote || profileOpen
  );

  useEffect(() => {
    if (!hasModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [hasModalOpen]);

  useEffect(() => {
    let active = true;
    stoaApi.getToday().then((res) => {
      if (!active) return;
      setTodayData(res.data);
      setSource(res.source);
    });
    return () => {
      active = false;
    };
  }, [authVersion]);

  useEffect(() => {
    let active = true;
    stoaApi.getLibrary({ category: libraryCategory, q: libraryQuery }).then((res) => {
      if (!active) return;
      setLibraryData(res.data);
      setSource(res.source);
    });
    return () => {
      active = false;
    };
  }, [libraryCategory, libraryQuery, authVersion]);

  useEffect(() => {
    let active = true;
    stoaApi
      .getQuotes({
        philosopher: quotesPhilosopher,
        tag: quotesTag,
        mode: quotesSavedOnly ? "saved" : "trending",
        q: quotesQuery,
      })
      .then((res) => {
        if (!active) return;
        setQuotesData(res.data);
        setSource(res.source);
      });
    return () => {
      active = false;
    };
  }, [quotesPhilosopher, quotesTag, quotesSavedOnly, quotesQuery, authVersion]);

  useEffect(() => {
    let active = true;
    stoaApi.getFigures({ era: figuresEra, q: figuresQuery }).then((res) => {
      if (!active) return;
      setFiguresData(res.data);
      setSource(res.source);
    });
    return () => {
      active = false;
    };
  }, [figuresEra, figuresQuery, authVersion]);

  const handleOpenProfileSheet = async () => {
    setProfileOpen(true);
    const res = await stoaApi.getProfile(todayData.user.id);
    setSource(res.source);
    setProfileData(res.data);
  };

  const handleUpdateProfile = async (payload: UpdateProfileRequest) => {
    const res = await stoaApi.updateProfile(payload);
    setSource(res.source);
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
    setAuthVersion((v) => v + 1);
  };

  const handleLogout = async () => {
    await stoaApi.logout();
    setAuthVersion((v) => v + 1);
    const res = await stoaApi.getProfile(1);
    setProfileData(res.data);
  };

  const handleOpenSinglePassage = (passage: PassageDetailDto) => {
    setReaderSession({
      collectionTitle: passage.workTitle,
      subtitle: passage.philosopherName,
      passages: [passage],
      initialIndex: 0,
    });
  };

  const handleOpenWork = async (workSlug: string, currentPassageId?: number) => {
    const res = await stoaApi.getWorkReader(workSlug, todayData.user.id);
    setSource(res.source);
    const { work, passages, activeProgress } = res.data;
    const targetId = currentPassageId ?? activeProgress?.currentPassageId;
    const idx = targetId ? Math.max(0, passages.findIndex((p) => p.id === targetId)) : 0;

    setReaderSession({
      collectionTitle: work.title,
      subtitle: work.philosopherName,
      workId: work.id,
      passages,
      initialIndex: idx,
    });
  };

  const handleOpenAnthology = async (anthologySlug: string) => {
    const res = await stoaApi.getAnthologyReader(anthologySlug);
    setSource(res.source);
    setReaderSession({
      collectionTitle: res.data.anthology.title,
      subtitle: `${res.data.passages.length} curated passages`,
      passages: res.data.passages,
      initialIndex: 0,
    });
  };

  const handleOpenFigureProfile = async (philosopherSlug: string) => {
    const res = await stoaApi.getFigureDetail(philosopherSlug, todayData.user.id);
    setSource(res.source);
    setFigureDetail(res.data);
  };

  const handleReadFigureCanon = async (philosopherSlug: string) => {
    const res = await stoaApi.getFigureDetail(philosopherSlug, todayData.user.id);
    setSource(res.source);
    const { philosopher, works, passages } = res.data;
    if (works.length > 0 && passages.length > 0) {
      setReaderSession({
        collectionTitle: works[0].title,
        subtitle: philosopher.name,
        workId: works[0].id,
        passages,
        initialIndex: 0,
      });
    } else if (passages.length > 0) {
      handleOpenSinglePassage(passages[0]);
    } else {
      setFigureDetail(res.data);
    }
  };

  const handleReadingProgressChange = async (
    workId: number,
    passage: PassageDetailDto,
    index: number,
    total: number,
    completed: boolean
  ) => {
    const pct = completed
      ? 100
      : Math.min(95, Math.max(10, Math.round(((index + 1) / Math.max(total, 1)) * 100)));
    const remainingMinutes = completed
      ? 0
      : Math.max(
          1,
          readerSession?.passages
            .slice(index + 1)
            .reduce((acc, item) => acc + item.estimatedReadMinutes, 0) ??
            passage.estimatedReadMinutes
        );

    const res = await stoaApi.updateReadingProgress({
      userId: todayData.user.id,
      workId,
      currentPassageId: passage.id,
      progressPercent: pct,
      minutesRemaining: remainingMinutes,
    });
    setSource(res.source);
    setLibraryData((prev) => ({
      ...prev,
      activeProgress: res.data,
    }));
  };

  const handleDrawRandomFragment = async () => {
    const res = await stoaApi.getRandomFragment();
    setSource(res.source);
    handleOpenSinglePassage(res.data);
  };

  const handleSaveExamination = async (payload: SaveExaminationRequest) => {
    const res = await stoaApi.saveExamination(payload);
    setSource(res.source);
    setTodayData((prev) => ({
      ...prev,
      user: res.data.user,
      eveningExamination: res.data.examination,
    }));
    return res.data;
  };

  const handleToggleBookmark = async (quoteId: number) => {
    const res = await stoaApi.toggleQuoteBookmark(quoteId, todayData.user.id);
    setSource(res.source);
    const { isBookmarked, favoritesCount } = res.data;

    setTodayData((prev) => ({
      ...prev,
      axiomOfTheDay:
        prev.axiomOfTheDay.id === quoteId
          ? { ...prev.axiomOfTheDay, isBookmarked, favoritesCount }
          : prev.axiomOfTheDay,
    }));

    setQuotesData((prev) => {
      const updated = prev.quotes.map((q) =>
        q.id === quoteId ? { ...q, isBookmarked, favoritesCount } : q
      );
      return {
        ...prev,
        quotes: quotesSavedOnly ? updated.filter((q) => q.isBookmarked) : updated,
      };
    });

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
  };

  const handleNavigateQuotesFromFigure = (philosopherSlug: string) => {
    setQuotesPhilosopher(philosopherSlug);
    setQuotesSavedOnly(false);
    setActiveTab("quotes");
  };

  return (
    <div className="min-h-screen bg-parchment text-ink">
      <HeaderBar
        user={todayData.user}
        source={source}
        onOpenProfile={handleOpenProfileSheet}
      />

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
            selectedTag={quotesTag}
            savedOnly={quotesSavedOnly}
            searchQuery={quotesQuery}
            onSelectPhilosopher={setQuotesPhilosopher}
            onSelectTag={setQuotesTag}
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

      <BottomTabBar activeTab={activeTab} onSelectTab={setActiveTab} />

      <PassageReaderSheet
        session={readerSession}
        onClose={() => setReaderSession(null)}
        onProgressChange={handleReadingProgressChange}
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
        open={profileOpen}
        profile={profileData}
        onClose={() => setProfileOpen(false)}
        onUpdateProfile={handleUpdateProfile}
        onAuthSuccess={handleAuthSuccess}
        onLogout={handleLogout}
      />
      <WallpaperModal quote={wallpaperQuote} onClose={() => setWallpaperQuote(null)} />
    </div>
  );
}

export default App;
