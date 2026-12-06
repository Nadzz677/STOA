export type AdminSection =
  | "overview"
  | "curations"
  | "passages"
  | "quotes"
  | "philosophers"
  | "anthologies"
  | "tags"
  | "audit";

export interface AdminAuthUser {
  id: number;
  username: string;
  email: string | null;
  role: string;
  displayName: string;
}

export interface AdminAuthLoginResponse {
  token: string;
  profile: {
    user: AdminAuthUser;
  };
}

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
  category: string;
  sequenceOrder: number;
  isDailyDiscourse: boolean;
}

export interface QuoteDto {
  id: number;
  philosopherId: number;
  workId: number | null;
  philosopherSlug: string;
  philosopherName: string;
  philosopherShortName: string;
  citation: string;
  sourceSubtitle: string | null;
  body: string;
  virtue: string;
  virtueGreek: string;
  favoritesCount: number;
  isEditorsAxiom: boolean;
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
  sortOrder: number;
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

export interface UpsertWorkRequest {
  philosopherId: number;
  slug: string;
  title: string;
  workTypeBadge: string;
  synopsis: string;
  category: string;
  coverTheme: string;
  isCanonical: boolean;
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

export interface AuditLogEntryDto {
  id: number;
  actorUserId: number | null;
  actorLabel: string;
  action: string;
  category: string;
  entityType: string | null;
  entityId: number | null;
  summary: string;
  details: string | null;
  createdAt: string;
}

export interface StagedChangeDto {
  id: number;
  actorUserId: number | null;
  actorLabel: string;
  entityType: string;
  action: string;
  targetId: number | null;
  summary: string;
  payload: Record<string, unknown> | null;
  status: string;
  createdAt: string;
}

export interface StageChangeRequest {
  entityType: "CURATION" | "WORK" | "PASSAGE" | "QUOTE" | "PHILOSOPHER" | "ANTHOLOGY" | "TAG";
  action: "CREATE" | "UPDATE" | "DELETE";
  targetId: number | null;
  summary: string;
  payload: unknown;
}

export interface PublishStagedResponseDto {
  publishedCount: number;
}
