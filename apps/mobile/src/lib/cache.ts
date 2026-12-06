const STORAGE_PREFIX = "stoa_cache_v1:";
const MAX_LOCAL_WORKS_AND_FIGURES = 24;

const memoryCache = new Map<string, unknown>();

export const CACHE_KEYS = {
  today: "today",
  library: "library:ALL",
  quotes: "quotes:all:trending",
  figures: "figures:ALL_ERAS",
  work: (slug: string) => `work:${slug}`,
  anthology: (slug: string) => `anthology:${slug}`,
  figure: (slug: string) => `figure:${slug}`,
} as const;

export function readCache<T>(key: string): T | null {
  if (memoryCache.has(key)) {
    return memoryCache.get(key) as T;
  }
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as T;
    memoryCache.set(key, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export function writeCache<T>(key: string, data: T): void {
  memoryCache.set(key, data);
  try {
    const serialized = JSON.stringify(data);
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, serialized);
    } catch {
      pruneDetailCaches();
      try {
        window.localStorage.setItem(`${STORAGE_PREFIX}${key}`, serialized);
      } catch {
        // Storage full or disabled; in-memory cache still works
      }
    }

    if (key.startsWith("work:") || key.startsWith("figure:") || key.startsWith("anthology:")) {
      const detailKeys: string[] = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const k = window.localStorage.key(i);
        if (
          k &&
          (k.startsWith(`${STORAGE_PREFIX}work:`) ||
            k.startsWith(`${STORAGE_PREFIX}figure:`) ||
            k.startsWith(`${STORAGE_PREFIX}anthology:`))
        ) {
          detailKeys.push(k);
        }
      }
      if (detailKeys.length > MAX_LOCAL_WORKS_AND_FIGURES) {
        for (const k of detailKeys.slice(0, detailKeys.length - MAX_LOCAL_WORKS_AND_FIGURES)) {
          window.localStorage.removeItem(k);
        }
      }
    }
  } catch {
    // Ignore restricted environments
  }
}

function pruneDetailCaches(): void {
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (
        k &&
        (k.startsWith(`${STORAGE_PREFIX}work:`) ||
          k.startsWith(`${STORAGE_PREFIX}figure:`) ||
          k.startsWith(`${STORAGE_PREFIX}anthology:`))
      ) {
        toRemove.push(k);
      }
    }
    for (const k of toRemove) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearUserCaches(): void {
  memoryCache.clear();
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX)) {
        keys.push(k);
      }
    }
    for (const k of keys) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // Ignore storage errors
  }
}
