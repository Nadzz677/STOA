export type AdminSection =
  | "overview"
  | "curations"
  | "passages"
  | "quotes"
  | "philosophers"
  | "anthologies"
  | "tags";

export interface AdminMetricsDto {
  scheduledDaysAhead: number;
  nextEmptyDate: string;
  totalQuotes: number;
  totalPhilosophers: number;
  totalPassages: number;
  totalWorks: number;
  activeAnthologies: number;
  totalTags: number;
}

export interface DailyCurationDto {
  id: number;
  dayNumber: number;
  publishDate: string;
  virtue: string;
  virtueGreek: string;
  philosopherId: number;
  philosopherName: string;
  workId: number | null;
  sourceCitation: string;
  axiomText: string;
  discourseTitle: string;
  discourseBody: string;
  estimatedReadMinutes: number;
  status: string;
}

export interface TagDto {
  id: number;
  slug: string;
  name: string;
  category: string;
}

export interface AdminTagDto extends TagDto {
  usageCount: number;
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

export interface AnthologyCardDto {
  id: number;
  slug: string;
  title: string;
  subtitleMeta: string;
  description: string | null;
  iconKey: string;
  curatedCount: number;
}

export interface AdminDashboardResponseDto {
  metrics: AdminMetricsDto;
  curations: DailyCurationDto[];
  philosophers: PhilosopherProfileDto[];
  works: WorkCardDto[];
  passages: PassageDetailDto[];
  quotes: QuoteDto[];
  anthologies: AnthologyCardDto[];
  tags: AdminTagDto[];
}

export interface UpsertCurationRequest {
  dayNumber: number;
  publishDate: string;
  virtue: string;
  virtueGreek: string;
  philosopherId: number;
  workId: number | null;
  sourceCitation: string;
  axiomText: string;
  discourseTitle: string;
  discourseBody: string;
  estimatedReadMinutes: number;
  status: string;
}

export interface UpsertQuoteRequest {
  philosopherId: number;
  workId: number | null;
  citation: string;
  sourceSubtitle: string | null;
  body: string;
  virtue: string;
  virtueGreek: string;
  isEditorsAxiom: boolean;
  tagIds: number[];
}

export interface UpsertPassageRequest {
  workId: number;
  sectionRef: string;
  title: string;
  excerpt: string;
  bodyText: string;
  estimatedReadMinutes: number;
  category: string;
  sequenceOrder: number;
  isDailyDiscourse: boolean;
}

export interface UpsertPhilosopherRequest {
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
  isSpotlight: boolean;
}

export interface UpsertAnthologyRequest {
  slug: string;
  title: string;
  subtitleMeta: string;
  description: string | null;
  iconKey: string;
  curatedCount: number;
  sortOrder: number;
}

export interface CreateTagRequest {
  name: string;
  category: string;
}
