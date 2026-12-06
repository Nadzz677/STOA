export type TabKey = "today" | "library" | "quotes" | "figures";

export interface UserHeaderDto {
  id: number;
  displayName: string;
  stoicStateBadge: string;
  currentStreakDays: number;
  longestStreakDays: number;
  avatarUrl: string | null;
}

export interface TagDto {
  id: number;
  slug: string;
  name: string;
  category: string;
}

export interface QuoteDto {
  id: number;
  philosopherId: number;
  philosopherSlug: string;
  philosopherName: string;
  philosopherShortName: string;
  citation: string;
  sourceSubtitle: string | null;
  body: string;
  virtue: string;
  virtueGreek: string;
  audioDurationSeconds: number | null;
  favoritesCount: number;
  isEditorsAxiom: boolean;
  isBookmarked: boolean;
  tags: TagDto[];
}

export interface PassageDetailDto {
  id: number;
  workId: number;
  workTitle: string;
  philosopherName: string;
  sectionRef: string;
  title: string;
  excerpt: string;
  bodyText: string;
  estimatedReadMinutes: number;
  audioDurationSeconds: number | null;
  category: string;
}

export interface DailyVirtueDto {
  name: string;
  greekTerm: string;
  description: string;
}

export interface EveningExaminationDto {
  entryDate: string;
  routineType: string;
  promptText: string;
  controlledReactions: boolean;
  controlledIntentions: boolean;
  controlledEfforts: boolean;
  reactionsNote: string | null;
  intentionsNote: string | null;
  effortsNote: string | null;
  generalReflection: string | null;
}

export interface MementoMoriBannerDto {
  eyebrow: string;
  message: string;
}

export interface TodayResponseDto {
  user: UserHeaderDto;
  dateLabel: string;
  routineLabel: string;
  dailyVirtue: DailyVirtueDto;
  axiomOfTheDay: QuoteDto;
  dailyDiscourse: PassageDetailDto;
  eveningExamination: EveningExaminationDto;
  mementoMori: MementoMoriBannerDto;
}

export interface ReadingProgressDto {
  workId: number;
  workSlug: string;
  workTitle: string;
  philosopherName: string;
  currentPassageId: number;
  sectionRef: string;
  excerpt: string;
  progressPercent: number;
  minutesRemaining: number;
  status: string;
}

export interface WorkCardDto {
  id: number;
  slug: string;
  title: string;
  philosopherId: number;
  philosopherName: string;
  workTypeBadge: string;
  synopsis: string;
  category: string;
  coverTheme: string;
  totalPassages: number;
  isCanonical: boolean;
}

export interface AnthologyCardDto {
  id: number;
  slug: string;
  title: string;
  subtitleMeta: string;
  description: string | null;
  iconKey: string;
  curatedCount: number;
}

export interface LibraryResponseDto {
  user: UserHeaderDto;
  categories: string[];
  activeProgress: ReadingProgressDto | null;
  canonicalWorks: WorkCardDto[];
  completedWorks?: WorkCardDto[];
  anthologies: AnthologyCardDto[];
  randomFragment: PassageDetailDto | null;
}

export interface PhilosopherChipDto {
  id: number;
  slug: string;
  shortName: string;
}

export interface QuotesResponseDto {
  user: UserHeaderDto;
  totalContemplations: number;
  philosophers: PhilosopherChipDto[];
  tags: TagDto[];
  quotes: QuoteDto[];
}

export interface EraCountsDto {
  totalEras: number;
  totalMasters: number;
  earlyStoa: number;
  middleStoa: number;
  lateRoman: number;
}

export interface PhilosopherProfileDto {
  id: number;
  slug: string;
  name: string;
  shortName: string;
  roleEpithet: string;
  era: string;
  eraLabel: string;
  originCity: string | null;
  lifespan: string;
  sortYear: number;
  bio: string;
  coreFocus: string;
  spotlightQuote: string | null;
  spotlightQuoteRef: string | null;
  masterpieceLabel: string | null;
  masterpieceTitle: string | null;
  masterpieceMeta: string | null;
  avatarUrl: string | null;
  booksDisplayCount: number;
  passagesDisplayCount: number;
  quotesDisplayCount: number;
  isSpotlight: boolean;
}

export interface FiguresResponseDto {
  user: UserHeaderDto;
  eraCounts: EraCountsDto;
  spotlightSage: PhilosopherProfileDto | null;
  masters: PhilosopherProfileDto[];
}

export type DataSource = "live" | "seed";

export interface ApiResult<T> {
  data: T;
  source: DataSource;
}

export interface SaveExaminationRequest {
  userId?: number;
  routineType?: string;
  controlledReactions: boolean;
  controlledIntentions: boolean;
  controlledEfforts: boolean;
  reactionsNote?: string | null;
  intentionsNote?: string | null;
  effortsNote?: string | null;
  generalReflection?: string | null;
}

export interface SaveExaminationResponseDto {
  user: UserHeaderDto;
  examination: EveningExaminationDto;
  streakIncremented: boolean;
}

export interface JournalHistoryResponseDto {
  entries: EveningExaminationDto[];
}

export interface WorkReaderResponseDto {
  work: WorkCardDto;
  passages: PassageDetailDto[];
  activeProgress: ReadingProgressDto | null;
}

export interface AnthologyReaderResponseDto {
  anthology: AnthologyCardDto;
  passages: PassageDetailDto[];
}

export interface UpdateReadingProgressRequest {
  userId?: number;
  workId: number;
  currentPassageId: number;
  progressPercent: number;
  minutesRemaining: number;
}

export interface BookmarkToggleResponseDto {
  quoteId: number;
  isBookmarked: boolean;
  favoritesCount: number;
}

export interface ReaderSession {
  collectionTitle: string;
  subtitle?: string;
  workId?: number;
  workSlug?: string;
  isCompleted?: boolean;
  isLoading?: boolean;
  passages: PassageDetailDto[];
  initialIndex: number;
}

export interface PhilosopherDetailResponseDto {
  philosopher: PhilosopherProfileDto;
  works: WorkCardDto[];
  passages: PassageDetailDto[];
  quotes: QuoteDto[];
}

export interface PractitionerUserDto {
  id: number;
  username: string;
  email: string | null;
  displayName: string;
  stoicStateBadge: string;
  currentStreakDays: number;
  longestStreakDays: number;
  avatarUrl: string | null;
  morningReminderTime: string;
  eveningReminderTime: string;
  preferredVirtue: string;
  isGuest: boolean;
}

export interface PracticeStatsDto {
  totalJournalEntries: number;
  savedQuotesCount: number;
  worksInProgressCount: number;
  completedWorksCount: number;
}

export interface RankMilestoneDto {
  name: string;
  minDays: number;
  reached: boolean;
}

export interface RankProgressDto {
  currentRank: string;
  nextRank: string | null;
  daysToNextRank: number;
  milestones: RankMilestoneDto[];
}

export interface PractitionerProfileDto {
  user: PractitionerUserDto;
  stats: PracticeStatsDto;
  recentActivityDates: string[];
  rankProgress: RankProgressDto;
}

export interface AuthResponseDto {
  token: string;
  profile: PractitionerProfileDto;
}

export interface RegisterRequest {
  username: string;
  email: string;
  displayName: string;
  password: string;
  deviceLabel?: string;
}

export interface LoginRequest {
  identifier: string;
  password: string;
  deviceLabel?: string;
}

export interface UpdateProfileRequest {
  displayName?: string;
  morningReminderTime?: string;
  eveningReminderTime?: string;
  preferredVirtue?: string;
}
