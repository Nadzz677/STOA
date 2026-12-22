import type {
  AdminAuthUser,
  AdminDashboardResponseDto,
  StagedChangeDto,
} from "../types/admin";

const PREFIX = "stoa_admin_cache_v1:";

export const ADMIN_CACHE_KEYS = {
  authUser: "auth_user",
  overview: "overview",
  staged: "staged",
} as const;

export function readAdminCache<T>(key: string): T | null {
  try {
    const raw = window.sessionStorage.getItem(`${PREFIX}${key}`);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function writeAdminCache<T>(key: string, data: T): void {
  try {
    window.sessionStorage.setItem(`${PREFIX}${key}`, JSON.stringify(data));
  } catch {
    // Ignore storage quota or restricted mode errors
  }
}

export function clearAdminCache(): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith(PREFIX)) {
        keys.push(k);
      }
    }
    for (const k of keys) {
      window.sessionStorage.removeItem(k);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getCachedAdminUser(): AdminAuthUser | null {
  return readAdminCache<AdminAuthUser>(ADMIN_CACHE_KEYS.authUser);
}

export function getCachedAdminOverview(): AdminDashboardResponseDto | null {
  return readAdminCache<AdminDashboardResponseDto>(ADMIN_CACHE_KEYS.overview);
}

export function getCachedAdminStaged(): StagedChangeDto[] | null {
  return readAdminCache<StagedChangeDto[]>(ADMIN_CACHE_KEYS.staged);
}
