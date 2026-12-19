export interface AppEnvConfig {
  useMocks: boolean;
  defaultRestaurantSlug: string;
  mockLatencyMs: number;
  apiBaseUrl: string;
}

function parseBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true') return true;
    if (normalized === 'false') return false;
  }
  return fallback;
}

function parseNonNegativeInt(value: unknown, fallback: number): number {
  const parsed = Number(value);
  if (Number.isFinite(parsed) && parsed >= 0) {
    return Math.floor(parsed);
  }
  return fallback;
}

export const appConfig: AppEnvConfig = {
  useMocks: parseBoolean(import.meta.env.VITE_USE_MOCKS, true),
  defaultRestaurantSlug:
    (import.meta.env.VITE_DEFAULT_RESTAURANT_SLUG as string | undefined)?.trim() ||
    'chez-awa',
  mockLatencyMs: parseNonNegativeInt(import.meta.env.VITE_MOCK_LATENCY_MS, 150),
  apiBaseUrl:
    ((import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ||
      'http://localhost:5000/api/v1').replace(/\/+$/, ''),
};
