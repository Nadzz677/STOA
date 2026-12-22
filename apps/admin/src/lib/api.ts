import type {
  AdminAuthLoginResponse,
  AdminAuthUser,
  AdminDashboardResponseDto,
  AdminTagDto,
  AnthologyCardDto,
  AuditLogEntryDto,
  CreateTagRequest,
  DailyCurationDto,
  PassageDetailDto,
  PhilosopherProfileDto,
  PublishStagedResponseDto,
  QuoteDto,
  StageChangeRequest,
  StagedChangeDto,
  UpsertAnthologyRequest,
  UpsertCurationRequest,
  UpsertPassageRequest,
  UpsertPhilosopherRequest,
  UpsertQuoteRequest,
  UpsertWorkRequest,
  WorkCardDto,
} from "../types/admin";

import { clearAdminCache } from "./cache";

function resolveApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/$/, "");
  if (configured) return configured;
  if (import.meta.env.PROD) {
    throw new Error("VITE_API_BASE_URL must be configured for production builds");
  }
  return "http://localhost:8080";
}

const API_BASE_URL = resolveApiBaseUrl();
const ADMIN_TOKEN_KEY = "stoa_admin_token";

export class AdminAuthError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getAdminToken(): string | null {
  try {
    return window.sessionStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAdminToken(token: string): void {
  try {
    window.sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
  } catch {
    // ignore storage errors
  }
}

export function clearAdminToken(): void {
  try {
    window.sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
  clearAdminCache();
}

export function warmUpAdminApi(): void {
  try {
    void fetch(`${API_BASE_URL}/health`, { method: "GET" }).catch(() => {});
  } catch {
    // ignore warm-up errors
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAdminToken();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    signal: init?.signal ?? AbortSignal.timeout(30_000),
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });

  if (!res.ok) {
    let message = `HTTP ${res.status} from ${path}`;
    try {
      const payload = (await res.json()) as { error?: string };
      if (payload?.error) {
        message = payload.error.replace(
          /^(Bad request|Unauthorized|Forbidden|Conflict|Resource not found|Too many requests):\s*/i,
          ""
        );
      }
    } catch {
      // ignore invalid json
    }
    if ((res.status === 401 || res.status === 403) && path !== "/api/auth/login") {
      clearAdminToken();
      throw new AdminAuthError(res.status, message);
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export const adminApi = {
  checkHealth(): Promise<{ status: string; dbConnected: boolean; version: string }> {
    return requestJson("/health");
  },

  async login(identifier: string, password: string): Promise<AdminAuthUser> {
    const res = await requestJson<AdminAuthLoginResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        identifier,
        password,
        deviceLabel: "STOA Admin Dashboard",
      }),
    });
    if (res.profile.user.role.toUpperCase() !== "ADMIN") {
      throw new AdminAuthError(403, "This account does not have Administrator privileges.");
    }
    setAdminToken(res.token);
    return res.profile.user;
  },

  async logout(): Promise<void> {
    try {
      await requestJson<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
    } catch {
      // Clear local session regardless
    } finally {
      clearAdminToken();
    }
  },

  getMe(): Promise<AdminAuthUser> {
    return requestJson("/api/admin/me");
  },

  getOverview(): Promise<AdminDashboardResponseDto> {
    return requestJson("/api/admin/overview");
  },

  createCuration(payload: UpsertCurationRequest): Promise<DailyCurationDto> {
    return requestJson("/api/admin/curations", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateCuration(id: number, payload: UpsertCurationRequest): Promise<DailyCurationDto> {
    return requestJson(`/api/admin/curations/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  deleteCuration(id: number): Promise<{ ok: boolean }> {
    return requestJson(`/api/admin/curations/${id}`, { method: "DELETE" });
  },

  createWork(payload: UpsertWorkRequest): Promise<WorkCardDto> {
    return requestJson("/api/admin/works", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateWork(id: number, payload: UpsertWorkRequest): Promise<WorkCardDto> {
    return requestJson(`/api/admin/works/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  deleteWork(id: number): Promise<{ ok: boolean }> {
    return requestJson(`/api/admin/works/${id}`, { method: "DELETE" });
  },

  createQuote(payload: UpsertQuoteRequest): Promise<QuoteDto> {
    return requestJson("/api/admin/quotes", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateQuote(id: number, payload: UpsertQuoteRequest): Promise<QuoteDto> {
    return requestJson(`/api/admin/quotes/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  deleteQuote(id: number): Promise<{ ok: boolean }> {
    return requestJson(`/api/admin/quotes/${id}`, { method: "DELETE" });
  },

  createPassage(payload: UpsertPassageRequest): Promise<PassageDetailDto> {
    return requestJson("/api/admin/passages", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updatePassage(id: number, payload: UpsertPassageRequest): Promise<PassageDetailDto> {
    return requestJson(`/api/admin/passages/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  deletePassage(id: number): Promise<{ ok: boolean }> {
    return requestJson(`/api/admin/passages/${id}`, { method: "DELETE" });
  },

  createPhilosopher(payload: UpsertPhilosopherRequest): Promise<PhilosopherProfileDto> {
    return requestJson("/api/admin/philosophers", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updatePhilosopher(
    id: number,
    payload: UpsertPhilosopherRequest
  ): Promise<PhilosopherProfileDto> {
    return requestJson(`/api/admin/philosophers/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  deletePhilosopher(id: number): Promise<{ ok: boolean }> {
    return requestJson(`/api/admin/philosophers/${id}`, { method: "DELETE" });
  },

  createAnthology(payload: UpsertAnthologyRequest): Promise<AnthologyCardDto> {
    return requestJson("/api/admin/anthologies", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateAnthology(id: number, payload: UpsertAnthologyRequest): Promise<AnthologyCardDto> {
    return requestJson(`/api/admin/anthologies/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  deleteAnthology(id: number): Promise<{ ok: boolean }> {
    return requestJson(`/api/admin/anthologies/${id}`, { method: "DELETE" });
  },

  createTag(payload: CreateTagRequest): Promise<AdminTagDto> {
    return requestJson("/api/admin/tags", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  deleteTag(id: number): Promise<{ ok: boolean }> {
    return requestJson(`/api/admin/tags/${id}`, { method: "DELETE" });
  },

  getAuditLogs(): Promise<AuditLogEntryDto[]> {
    return requestJson("/api/admin/audit-logs");
  },

  getStagedChanges(): Promise<StagedChangeDto[]> {
    return requestJson("/api/admin/staged");
  },

  stageChange(payload: StageChangeRequest): Promise<StagedChangeDto> {
    return requestJson("/api/admin/staged", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  discardStagedChange(id: number): Promise<{ ok: boolean }> {
    return requestJson(`/api/admin/staged/${id}`, { method: "DELETE" });
  },

  discardAllStaged(): Promise<{ ok: boolean }> {
    return requestJson("/api/admin/staged", { method: "DELETE" });
  },

  publishStagedChanges(): Promise<PublishStagedResponseDto> {
    return requestJson("/api/admin/staged/publish", {
      method: "POST",
      body: JSON.stringify({}),
    });
  },
};
