import type {
  AdminDashboardResponseDto,
  AdminTagDto,
  AnthologyCardDto,
  CreateTagRequest,
  DailyCurationDto,
  PassageDetailDto,
  PhilosopherProfileDto,
  QuoteDto,
  UpsertAnthologyRequest,
  UpsertCurationRequest,
  UpsertPassageRequest,
  UpsertPhilosopherRequest,
  UpsertQuoteRequest,
} from "../types/admin";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "") || "http://localhost:8080";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  if (!res.ok) {
    let message = `HTTP ${res.status} from ${path}`;
    try {
      const payload = (await res.json()) as { error?: string };
      if (payload?.error) {
        message = payload.error;
      }
    } catch {
      // ignore invalid json
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export const adminApi = {
  checkHealth(): Promise<{ status: string; dbConnected: boolean; version: string }> {
    return requestJson("/health");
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
};
