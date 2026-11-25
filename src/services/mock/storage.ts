import type { AuthSession } from '@/types/domain';
import {
  createInitialMockState,
  MOCK_DB_VERSION,
  type MockDatabaseState,
} from './seed';

export const MOCK_DB_STORAGE_KEY = `juna_qresto_mock_db_v${MOCK_DB_VERSION}`;
export const MOCK_AUTH_STORAGE_KEY = `juna_qresto_mock_auth_v${MOCK_DB_VERSION}`;

let memoryState: MockDatabaseState | null = null;
let memoryAuth: AuthSession | null = null;

function hasLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function loadMockState(): MockDatabaseState {
  if (hasLocalStorage()) {
    try {
      const raw = window.localStorage.getItem(MOCK_DB_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as MockDatabaseState;
        if (parsed && parsed.version === MOCK_DB_VERSION && parsed.restaurant) {
          memoryState = parsed;
          return structuredClone(parsed);
        }
      }
    } catch {
      // Fallback to fresh seed if storage is corrupted
    }
  }

  if (!memoryState) {
    memoryState = createInitialMockState();
    saveMockState(memoryState);
  }
  return structuredClone(memoryState);
}

export function saveMockState(state: MockDatabaseState): void {
  memoryState = structuredClone(state);
  if (hasLocalStorage()) {
    try {
      window.localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify(memoryState));
    } catch {
      // Ignore storage quota errors in fallback mode
    }
  }
}

export function loadMockAuthSession(): AuthSession | null {
  if (hasLocalStorage()) {
    try {
      const raw = window.localStorage.getItem(MOCK_AUTH_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AuthSession;
        if (parsed && parsed.user && parsed.token) {
          memoryAuth = parsed;
          return structuredClone(parsed);
        }
      }
    } catch {
      // Ignore parse errors
    }
  }
  return memoryAuth ? structuredClone(memoryAuth) : null;
}

export function saveMockAuthSession(session: AuthSession | null): void {
  memoryAuth = session ? structuredClone(session) : null;
  if (hasLocalStorage()) {
    try {
      if (session) {
        window.localStorage.setItem(MOCK_AUTH_STORAGE_KEY, JSON.stringify(session));
      } else {
        window.localStorage.removeItem(MOCK_AUTH_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }
}

export function resetMockStorage(): void {
  memoryState = createInitialMockState();
  memoryAuth = null;
  if (hasLocalStorage()) {
    try {
      window.localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify(memoryState));
      window.localStorage.removeItem(MOCK_AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}
