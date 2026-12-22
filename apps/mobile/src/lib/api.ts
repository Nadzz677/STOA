import type {
  AnthologyReaderResponseDto,
  ApiResult,
  AuthResponseDto,
  BookmarkToggleResponseDto,
  FiguresResponseDto,
  JournalHistoryResponseDto,
  LibraryResponseDto,
  LoginRequest,
  PassageDetailDto,
  PhilosopherDetailResponseDto,
  PractitionerProfileDto,
  QuotesResponseDto,
  ReadingProgressDto,
  RegisterRequest,
  SaveExaminationRequest,
  SaveExaminationResponseDto,
  TodayResponseDto,
  UpdateProfileRequest,
  UpdateReadingProgressRequest,
  WorkReaderResponseDto,
} from "../types/api";
import {
  buildSeedAnthologyReader,
  buildSeedFigureDetail,
  buildSeedFigures,
  buildSeedLibrary,
  buildSeedProfile,
  buildSeedQuotes,
  buildSeedToday,
  buildSeedWorkReader,
  SEED_PASSAGES,
  SEED_QUOTES,
  SEED_USER,
  SEED_WORKS,
} from "./mockSeed";
import {
  applyStagedFigures,
  applyStagedLibrary,
  applyStagedQuotes,
  applyStagedToday,
  applyStagedWorkReader,
} from "./previewOverlay";
import { CACHE_KEYS, clearUserCaches, readCache, writeCache } from "./cache";

function resolveApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/$/, "");
  if (configured) return configured;
  if (import.meta.env.PROD) {
    return "https://stoa-api-3prx.onrender.com";
  }
  return "http://localhost:8080";
}

const API_BASE_URL = resolveApiBaseUrl();
const AUTH_TOKEN_KEY = "stoa_auth_token";
const CACHED_PROFILE_KEY = "stoa_cached_profile";

let unauthorizedListener: (() => void) | null = null;

export function setUnauthorizedListener(fn: (() => void) | null): void {
  unauthorizedListener = fn;
}

export function hasAuthToken(): boolean {
  return Boolean(getAuthToken());
}

export function getCachedProfile(): PractitionerProfileDto | null {
  try {
    const raw = window.localStorage.getItem(CACHED_PROFILE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PractitionerProfileDto;
  } catch {
    return null;
  }
}

function setCachedProfile(profile: PractitionerProfileDto): void {
  try {
    window.localStorage.setItem(CACHED_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

function getAuthToken(): string | null {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

function setAuthToken(token: string): void {
  try {
    window.localStorage.setItem(AUTH_TOKEN_KEY, token);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function clearAuthToken(): void {
  try {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
    window.localStorage.removeItem(CACHED_PROFILE_KEY);
  } catch {
    // Ignore storage errors
  }
  clearUserCaches();
}

export function warmUpApi(): void {
  try {
    void fetch(`${API_BASE_URL}/health`, { method: "GET" }).catch(() => {});
  } catch {
    // Ignore warm-up errors
  }
}

export function getCachedToday(): TodayResponseDto | null {
  return readCache<TodayResponseDto>(CACHE_KEYS.today);
}

export function getCachedLibrary(): LibraryResponseDto | null {
  return readCache<LibraryResponseDto>(CACHE_KEYS.library);
}

export function getCachedQuotes(): QuotesResponseDto | null {
  return readCache<QuotesResponseDto>(CACHE_KEYS.quotes);
}

export function getCachedFigures(): FiguresResponseDto | null {
  return readCache<FiguresResponseDto>(CACHE_KEYS.figures);
}

export function getCachedWorkReader(slug: string): WorkReaderResponseDto | null {
  return readCache<WorkReaderResponseDto>(CACHE_KEYS.work(slug));
}

export function getCachedAnthologyReader(slug: string): AnthologyReaderResponseDto | null {
  return readCache<AnthologyReaderResponseDto>(CACHE_KEYS.anthology(slug));
}

export function getCachedFigureDetail(slug: string): PhilosopherDetailResponseDto | null {
  return readCache<PhilosopherDetailResponseDto>(CACHE_KEYS.figure(slug));
}

export class ApiHttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function isNetworkFailure(err: unknown): boolean {
  return !(err instanceof ApiHttpError);
}

async function fetchJsonWithTimeout<T>(
  path: string,
  init?: RequestInit & { skipAuth?: boolean },
  timeoutMs = 20_000
): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  const callerSignal = init?.signal;
  const onCallerAbort = () => controller.abort();
  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort();
    } else {
      callerSignal.addEventListener("abort", onCallerAbort, { once: true });
    }
  }
  const token = init?.skipAuth ? null : getAuthToken();

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init?.headers,
      },
      signal: controller.signal,
    });
    if (!response.ok) {
      if (response.status === 401 && token && !path.startsWith("/api/auth/")) {
        clearAuthToken();
        unauthorizedListener?.();
      }
      let message = `HTTP ${response.status} from ${path}`;
      try {
        const errBody = (await response.json()) as { error?: string };
        if (errBody?.error) {
          message = errBody.error.replace(
            /^(Bad request|Unauthorized|Forbidden|Conflict|Resource not found|Too many requests):\s*/i,
            ""
          );
        }
      } catch {
        // Ignore invalid JSON error payload
      }
      throw new ApiHttpError(response.status, message);
    }
    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timer);
    if (callerSignal) {
      callerSignal.removeEventListener("abort", onCallerAbort);
    }
  }
}

async function fetchPublicGetWithGuestRetry<T>(path: string, signal?: AbortSignal): Promise<T> {
  try {
    return await fetchJsonWithTimeout<T>(path, { signal });
  } catch (err) {
    if (err instanceof ApiHttpError && err.status === 401) {
      return await fetchJsonWithTimeout<T>(path, { skipAuth: true, signal });
    }
    throw err;
  }
}

export const stoaApi = {
  async getToday(signal?: AbortSignal): Promise<ApiResult<TodayResponseDto>> {
    try {
      const data = await fetchPublicGetWithGuestRetry<TodayResponseDto>(`/api/today`, signal);
      writeCache(CACHE_KEYS.today, data);
      return { data: applyStagedToday(data), source: "live" };
    } catch (err) {
      if (!isNetworkFailure(err)) throw err;
      const cached = getCachedToday();
      return { data: cached ? applyStagedToday(cached) : buildSeedToday(), source: "seed" };
    }
  },

  async saveExamination(
    payload: SaveExaminationRequest
  ): Promise<ApiResult<SaveExaminationResponseDto>> {
    try {
      const { userId: _ignored, ...body } = payload;
      const data = await fetchJsonWithTimeout<SaveExaminationResponseDto>(
        `/api/today/examination`,
        {
          method: "POST",
          body: JSON.stringify(body),
        }
      );
      return { data, source: "live" };
    } catch (err) {
      if (!isNetworkFailure(err)) throw err;
      return {
        data: {
          user: SEED_USER,
          examination: {
            entryDate: new Date().toISOString().slice(0, 10),
            routineType: payload.routineType ?? "EVENING",
            promptText: "What was truly within your control today?",
            controlledReactions: payload.controlledReactions,
            controlledIntentions: payload.controlledIntentions,
            controlledEfforts: payload.controlledEfforts,
            reactionsNote: payload.reactionsNote ?? null,
            intentionsNote: payload.intentionsNote ?? null,
            effortsNote: payload.effortsNote ?? null,
            generalReflection: payload.generalReflection ?? null,
          },
          streakIncremented: false,
        },
        source: "seed",
      };
    }
  },

  async getJournalHistory(limit = 14): Promise<ApiResult<JournalHistoryResponseDto>> {
    try {
      const data = await fetchPublicGetWithGuestRetry<JournalHistoryResponseDto>(
        `/api/journal?limit=${limit}`
      );
      return { data, source: "live" };
    } catch (err) {
      if (!isNetworkFailure(err)) throw err;
      return {
        data: {
          entries: [buildSeedToday().eveningExamination],
        },
        source: "seed",
      };
    }
  },

  async getLibrary(
    params?: {
      category?: string;
      q?: string;
    },
    signal?: AbortSignal
  ): Promise<ApiResult<LibraryResponseDto>> {
    const search = new URLSearchParams();
    if (params?.category && params.category !== "ALL") {
      search.set("category", params.category);
    }
    if (params?.q?.trim()) {
      search.set("q", params.q.trim());
    }
    const qs = search.toString();

    try {
      const data = await fetchPublicGetWithGuestRetry<LibraryResponseDto>(
        `/api/library${qs ? `?${qs}` : ""}`,
        signal
      );
      if (!qs) {
        writeCache(CACHE_KEYS.library, data);
      }
      return { data: applyStagedLibrary(data, params), source: "live" };
    } catch (err) {
      if (!isNetworkFailure(err)) throw err;
      if (!qs) {
        const cached = getCachedLibrary();
        if (cached) {
          return { data: applyStagedLibrary(cached, params), source: "seed" };
        }
      }
      return { data: buildSeedLibrary(params?.category, params?.q), source: "seed" };
    }
  },

  async getWorkReader(slug: string): Promise<ApiResult<WorkReaderResponseDto>> {
    try {
      const data = await fetchPublicGetWithGuestRetry<WorkReaderResponseDto>(
        `/api/works/${encodeURIComponent(slug)}`
      );
      writeCache(CACHE_KEYS.work(slug), data);
      return { data: applyStagedWorkReader(data), source: "live" };
    } catch (err) {
      if (!isNetworkFailure(err)) throw err;
      const cached = getCachedWorkReader(slug);
      return {
        data: cached ? applyStagedWorkReader(cached) : buildSeedWorkReader(slug),
        source: "seed",
      };
    }
  },

  async prefetchWorkReaders(slugs: string[]): Promise<void> {
    const uncached = slugs.filter((s) => !readCache<WorkReaderResponseDto>(CACHE_KEYS.work(s)));
    if (uncached.length === 0) return;
    await Promise.allSettled(
      uncached.slice(0, 4).map((slug) =>
        fetchPublicGetWithGuestRetry<WorkReaderResponseDto>(
          `/api/works/${encodeURIComponent(slug)}`
        ).then((data) => {
          writeCache(CACHE_KEYS.work(slug), data);
        })
      )
    );
  },

  async getAnthologyReader(slug: string): Promise<ApiResult<AnthologyReaderResponseDto>> {
    try {
      const data = await fetchPublicGetWithGuestRetry<AnthologyReaderResponseDto>(
        `/api/anthologies/${encodeURIComponent(slug)}`
      );
      writeCache(CACHE_KEYS.anthology(slug), data);
      return { data, source: "live" };
    } catch (err) {
      if (!isNetworkFailure(err)) throw err;
      const cached = getCachedAnthologyReader(slug);
      return { data: cached ?? buildSeedAnthologyReader(slug), source: "seed" };
    }
  },

  async updateReadingProgress(
    payload: UpdateReadingProgressRequest
  ): Promise<ApiResult<ReadingProgressDto>> {
    try {
      const { userId: _ignored, ...body } = payload;
      const data = await fetchJsonWithTimeout<ReadingProgressDto>(`/api/library/progress`, {
        method: "PUT",
        body: JSON.stringify(body),
      });
      return { data, source: "live" };
    } catch (err) {
      if (!isNetworkFailure(err)) throw err;
      const work = SEED_WORKS.find((w) => w.id === payload.workId) ?? SEED_WORKS[0];
      const passage =
        SEED_PASSAGES.find((p) => p.id === payload.currentPassageId) ?? SEED_PASSAGES[0];
      return {
        data: {
          workId: work.id,
          workSlug: work.slug,
          workTitle: work.title,
          philosopherName: work.philosopherName,
          currentPassageId: passage.id,
          sectionRef: passage.sectionRef,
          excerpt: passage.excerpt,
          progressPercent: payload.progressPercent,
          minutesRemaining: payload.minutesRemaining,
          status: payload.progressPercent >= 100 ? "COMPLETED" : "IN_PROGRESS",
        },
        source: "seed",
      };
    }
  },

  async getRandomFragment(): Promise<ApiResult<PassageDetailDto>> {
    try {
      const data = await fetchPublicGetWithGuestRetry<PassageDetailDto>(
        `/api/library/random-fragment`
      );
      return { data, source: "live" };
    } catch (err) {
      if (!isNetworkFailure(err)) throw err;
      const random = SEED_PASSAGES[Math.floor(Math.random() * SEED_PASSAGES.length)];
      return { data: random, source: "seed" };
    }
  },

  async getQuotes(
    params?: {
      philosopher?: string;
      tag?: string;
      mode?: string;
      q?: string;
    },
    signal?: AbortSignal
  ): Promise<ApiResult<QuotesResponseDto>> {
    const search = new URLSearchParams();
    if (params?.philosopher && params.philosopher !== "all") {
      search.set("philosopher", params.philosopher);
    }
    if (params?.tag) {
      search.set("tag", params.tag);
    }
    if (params?.mode) {
      search.set("mode", params.mode);
    }
    if (params?.q?.trim()) {
      search.set("q", params.q.trim());
    }
    const qs = search.toString();

    try {
      const data = await fetchPublicGetWithGuestRetry<QuotesResponseDto>(
        `/api/quotes${qs ? `?${qs}` : ""}`,
        signal
      );
      if (!qs || qs === "mode=trending") {
        writeCache(CACHE_KEYS.quotes, data);
      }
      return { data: applyStagedQuotes(data, params), source: "live" };
    } catch (err) {
      if (!isNetworkFailure(err)) throw err;
      if (!qs || qs === "mode=trending") {
        const cached = getCachedQuotes();
        if (cached) {
          return { data: applyStagedQuotes(cached, params), source: "seed" };
        }
      }
      return { data: buildSeedQuotes(params), source: "seed" };
    }
  },

  async toggleQuoteBookmark(quoteId: number): Promise<ApiResult<BookmarkToggleResponseDto>> {
    try {
      const data = await fetchJsonWithTimeout<BookmarkToggleResponseDto>(
        `/api/quotes/${quoteId}/bookmark`,
        {
          method: "POST",
          body: JSON.stringify({}),
        }
      );
      return { data, source: "live" };
    } catch (err) {
      if (!isNetworkFailure(err)) throw err;
      const quote = SEED_QUOTES.find((q) => q.id === quoteId);
      const nextBookmarked = quote ? !quote.isBookmarked : true;
      const nextFavs = quote
        ? Math.max(0, quote.favoritesCount + (nextBookmarked ? 1 : -1))
        : 1;
      if (quote) {
        quote.isBookmarked = nextBookmarked;
        quote.favoritesCount = nextFavs;
      }
      return {
        data: {
          quoteId,
          isBookmarked: nextBookmarked,
          favoritesCount: nextFavs,
        },
        source: "seed",
      };
    }
  },

  async getFigures(
    params?: {
      era?: string;
      q?: string;
    },
    signal?: AbortSignal
  ): Promise<ApiResult<FiguresResponseDto>> {
    const search = new URLSearchParams();
    if (params?.era && params.era !== "ALL_ERAS") {
      search.set("era", params.era);
    }
    if (params?.q?.trim()) {
      search.set("q", params.q.trim());
    }
    const qs = search.toString();

    try {
      const data = await fetchPublicGetWithGuestRetry<FiguresResponseDto>(
        `/api/figures${qs ? `?${qs}` : ""}`,
        signal
      );
      if (!qs) {
        writeCache(CACHE_KEYS.figures, data);
      }
      return { data: applyStagedFigures(data, params), source: "live" };
    } catch (err) {
      if (!isNetworkFailure(err)) throw err;
      if (!qs) {
        const cached = getCachedFigures();
        if (cached) {
          return { data: applyStagedFigures(cached, params), source: "seed" };
        }
      }
      return { data: buildSeedFigures(params?.era, params?.q), source: "seed" };
    }
  },

  async getFigureDetail(slug: string): Promise<ApiResult<PhilosopherDetailResponseDto>> {
    try {
      const data = await fetchPublicGetWithGuestRetry<PhilosopherDetailResponseDto>(
        `/api/figures/${encodeURIComponent(slug)}`
      );
      writeCache(CACHE_KEYS.figure(slug), data);
      return { data, source: "live" };
    } catch (err) {
      if (!isNetworkFailure(err)) throw err;
      const cached = getCachedFigureDetail(slug);
      return { data: cached ?? buildSeedFigureDetail(slug), source: "seed" };
    }
  },

  async getProfile(): Promise<ApiResult<PractitionerProfileDto>> {
    try {
      const data = await fetchPublicGetWithGuestRetry<PractitionerProfileDto>(`/api/profile`);
      if (!data.user.isGuest) {
        setCachedProfile(data);
      }
      return { data, source: "live" };
    } catch (err) {
      if (!isNetworkFailure(err)) throw err;
      const cached = getCachedProfile();
      if (cached && !cached.user.isGuest) {
        return { data: cached, source: "seed" };
      }
      return { data: buildSeedProfile(), source: "seed" };
    }
  },

  async updateProfile(
    payload: UpdateProfileRequest
  ): Promise<ApiResult<PractitionerProfileDto>> {
    try {
      const data = await fetchJsonWithTimeout<PractitionerProfileDto>(`/api/profile`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      if (!data.user.isGuest) {
        setCachedProfile(data);
      }
      return { data, source: "live" };
    } catch (err) {
      if (!isNetworkFailure(err)) {
        throw err;
      }
      const fallback = getCachedProfile() ?? buildSeedProfile();
      const updated = {
        ...fallback,
        user: {
          ...fallback.user,
          displayName: payload.displayName ?? fallback.user.displayName,
          morningReminderTime:
            payload.morningReminderTime ?? fallback.user.morningReminderTime,
          eveningReminderTime:
            payload.eveningReminderTime ?? fallback.user.eveningReminderTime,
          preferredVirtue: payload.preferredVirtue ?? fallback.user.preferredVirtue,
        },
      };
      if (!updated.user.isGuest) {
        setCachedProfile(updated);
      }
      return {
        data: updated,
        source: "seed",
      };
    }
  },

  async register(payload: RegisterRequest): Promise<AuthResponseDto> {
    const data = await fetchJsonWithTimeout<AuthResponseDto>(
      `/api/auth/register`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      25_000
    );
    setAuthToken(data.token);
    setCachedProfile(data.profile);
    return data;
  },

  async login(payload: LoginRequest): Promise<AuthResponseDto> {
    const data = await fetchJsonWithTimeout<AuthResponseDto>(
      `/api/auth/login`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      25_000
    );
    setAuthToken(data.token);
    setCachedProfile(data.profile);
    return data;
  },

  async logout(): Promise<void> {
    try {
      await fetchJsonWithTimeout<{ ok: boolean }>(`/api/auth/logout`, {
        method: "POST",
      });
    } catch {
      // Clear local session regardless of network availability
    } finally {
      clearAuthToken();
    }
  },
};
