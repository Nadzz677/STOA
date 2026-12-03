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

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") || "http://localhost:8080";

const AUTH_TOKEN_KEY = "stoa_auth_token";

export function getAuthToken(): string | null {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string): void {
  try {
    window.localStorage.setItem(AUTH_TOKEN_KEY, token);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function clearAuthToken(): void {
  try {
    window.localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}

class ApiHttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function fetchJsonWithTimeout<T>(
  path: string,
  init?: RequestInit,
  timeoutMs = 2500
): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  const token = getAuthToken();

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
      }
      let message = `HTTP ${response.status} from ${path}`;
      try {
        const errBody = (await response.json()) as { error?: string };
        if (errBody?.error) {
          message = errBody.error.replace(/^(Bad request|Unauthorized|Conflict):\s*/i, "");
        }
      } catch {
        // Ignore invalid JSON error payload
      }
      throw new ApiHttpError(response.status, message);
    }
    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export const stoaApi = {
  async getToday(userId = 1): Promise<ApiResult<TodayResponseDto>> {
    try {
      const data = await fetchJsonWithTimeout<TodayResponseDto>(`/api/today?user_id=${userId}`);
      return { data, source: "live" };
    } catch {
      return { data: buildSeedToday(), source: "seed" };
    }
  },

  async saveExamination(
    payload: SaveExaminationRequest
  ): Promise<ApiResult<SaveExaminationResponseDto>> {
    try {
      const data = await fetchJsonWithTimeout<SaveExaminationResponseDto>(
        `/api/today/examination`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      );
      return { data, source: "live" };
    } catch {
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

  async getJournalHistory(userId = 1, limit = 14): Promise<ApiResult<JournalHistoryResponseDto>> {
    try {
      const data = await fetchJsonWithTimeout<JournalHistoryResponseDto>(
        `/api/journal?user_id=${userId}&limit=${limit}`
      );
      return { data, source: "live" };
    } catch {
      return {
        data: {
          entries: [buildSeedToday().eveningExamination],
        },
        source: "seed",
      };
    }
  },

  async getLibrary(params?: {
    userId?: number;
    category?: string;
    q?: string;
  }): Promise<ApiResult<LibraryResponseDto>> {
    const search = new URLSearchParams();
    search.set("user_id", String(params?.userId ?? 1));
    if (params?.category && params.category !== "ALL") {
      search.set("category", params.category);
    }
    if (params?.q?.trim()) {
      search.set("q", params.q.trim());
    }

    try {
      const data = await fetchJsonWithTimeout<LibraryResponseDto>(
        `/api/library?${search.toString()}`
      );
      return { data, source: "live" };
    } catch {
      return { data: buildSeedLibrary(params?.category, params?.q), source: "seed" };
    }
  },

  async getWorkReader(slug: string, userId = 1): Promise<ApiResult<WorkReaderResponseDto>> {
    try {
      const data = await fetchJsonWithTimeout<WorkReaderResponseDto>(
        `/api/works/${encodeURIComponent(slug)}?user_id=${userId}`
      );
      return { data, source: "live" };
    } catch {
      return { data: buildSeedWorkReader(slug), source: "seed" };
    }
  },

  async getAnthologyReader(slug: string): Promise<ApiResult<AnthologyReaderResponseDto>> {
    try {
      const data = await fetchJsonWithTimeout<AnthologyReaderResponseDto>(
        `/api/anthologies/${encodeURIComponent(slug)}`
      );
      return { data, source: "live" };
    } catch {
      return { data: buildSeedAnthologyReader(slug), source: "seed" };
    }
  },

  async updateReadingProgress(
    payload: UpdateReadingProgressRequest
  ): Promise<ApiResult<ReadingProgressDto>> {
    try {
      const data = await fetchJsonWithTimeout<ReadingProgressDto>(`/api/library/progress`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      return { data, source: "live" };
    } catch {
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
      const data = await fetchJsonWithTimeout<PassageDetailDto>(`/api/library/random-fragment`);
      return { data, source: "live" };
    } catch {
      const random = SEED_PASSAGES[Math.floor(Math.random() * SEED_PASSAGES.length)];
      return { data: random, source: "seed" };
    }
  },

  async getQuotes(params?: {
    userId?: number;
    philosopher?: string;
    tag?: string;
    mode?: string;
    q?: string;
  }): Promise<ApiResult<QuotesResponseDto>> {
    const search = new URLSearchParams();
    search.set("user_id", String(params?.userId ?? 1));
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

    try {
      const data = await fetchJsonWithTimeout<QuotesResponseDto>(
        `/api/quotes?${search.toString()}`
      );
      return { data, source: "live" };
    } catch {
      return { data: buildSeedQuotes(params), source: "seed" };
    }
  },

  async toggleQuoteBookmark(
    quoteId: number,
    userId = 1
  ): Promise<ApiResult<BookmarkToggleResponseDto>> {
    try {
      const data = await fetchJsonWithTimeout<BookmarkToggleResponseDto>(
        `/api/quotes/${quoteId}/bookmark`,
        {
          method: "POST",
          body: JSON.stringify({ userId }),
        }
      );
      return { data, source: "live" };
    } catch {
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

  async getFigures(params?: {
    userId?: number;
    era?: string;
    q?: string;
  }): Promise<ApiResult<FiguresResponseDto>> {
    const search = new URLSearchParams();
    search.set("user_id", String(params?.userId ?? 1));
    if (params?.era && params.era !== "ALL_ERAS") {
      search.set("era", params.era);
    }
    if (params?.q?.trim()) {
      search.set("q", params.q.trim());
    }

    try {
      const data = await fetchJsonWithTimeout<FiguresResponseDto>(
        `/api/figures?${search.toString()}`
      );
      return { data, source: "live" };
    } catch {
      return { data: buildSeedFigures(params?.era, params?.q), source: "seed" };
    }
  },

  async getFigureDetail(
    slug: string,
    userId = 1
  ): Promise<ApiResult<PhilosopherDetailResponseDto>> {
    try {
      const data = await fetchJsonWithTimeout<PhilosopherDetailResponseDto>(
        `/api/figures/${encodeURIComponent(slug)}?user_id=${userId}`
      );
      return { data, source: "live" };
    } catch {
      return { data: buildSeedFigureDetail(slug), source: "seed" };
    }
  },

  async getProfile(userId = 1): Promise<ApiResult<PractitionerProfileDto>> {
    try {
      const data = await fetchJsonWithTimeout<PractitionerProfileDto>(
        `/api/profile?user_id=${userId}`
      );
      return { data, source: "live" };
    } catch {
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
      return { data, source: "live" };
    } catch (err) {
      if (err instanceof ApiHttpError) {
        throw err;
      }
      const fallback = buildSeedProfile();
      return {
        data: {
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
        },
        source: "seed",
      };
    }
  },

  async register(payload: RegisterRequest): Promise<AuthResponseDto> {
    const data = await fetchJsonWithTimeout<AuthResponseDto>(`/api/auth/register`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setAuthToken(data.token);
    return data;
  },

  async login(payload: LoginRequest): Promise<AuthResponseDto> {
    const data = await fetchJsonWithTimeout<AuthResponseDto>(`/api/auth/login`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setAuthToken(data.token);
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
