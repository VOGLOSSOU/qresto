import type { AuthSession } from '@/types/domain';
import { appConfig } from '@/config/env';

const TOKEN_STORAGE_KEY = 'juna_qresto_api_token_v1';
const SESSION_CACHE_KEY = 'juna_qresto_api_session_cache_v1';
const REQUEST_TIMEOUT_MS = 30000;

function hasLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

let memoryToken: string | null | undefined;

export function getToken(): string | null {
  if (memoryToken === undefined) {
    memoryToken = hasLocalStorage() ? window.localStorage.getItem(TOKEN_STORAGE_KEY) : null;
  }
  return memoryToken;
}

export function setToken(token: string | null): void {
  memoryToken = token;
  if (!hasLocalStorage()) return;
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota/availability errors — the in-memory token still works.
  }
}

// Dernière session connue, mise en cache à côté du jeton : permet une
// restauration optimiste de la session au démarrage si une panne réseau
// survient pendant sa revérification auprès du serveur (voir getSession()
// dans auth.ts) — jamais perdre un jeton valide à cause d'une simple coupure.
let memorySessionCache: AuthSession | null | undefined;

export function getCachedSession(): AuthSession | null {
  if (memorySessionCache === undefined) {
    memorySessionCache = null;
    if (hasLocalStorage()) {
      try {
        const raw = window.localStorage.getItem(SESSION_CACHE_KEY);
        if (raw) memorySessionCache = JSON.parse(raw) as AuthSession;
      } catch {
        memorySessionCache = null;
      }
    }
  }
  return memorySessionCache;
}

function setCachedSession(session: AuthSession | null): void {
  memorySessionCache = session;
  if (!hasLocalStorage()) return;
  try {
    if (session) {
      window.localStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(session));
    } else {
      window.localStorage.removeItem(SESSION_CACHE_KEY);
    }
  } catch {
    // Ignore storage quota/availability errors.
  }
}

// Connexion WebSocket (voir realtime.ts) : suit le restaurant/table courant
// comme simple effet de bord des appels REST ordinaires, puisque chaque
// méthode du ServiceRegistry transporte déjà le slug/tableNumber concerné —
// aucune page n'a besoin d'être modifiée pour fournir ce contexte autrement.
type ContextListener = () => void;
let currentSlug: string | null = null;
let currentTableNumber: number | null = null;
const contextListeners = new Set<ContextListener>();

export function getConnectionContext(): {
  slug: string | null;
  tableNumber: number | null;
  token: string | null;
} {
  return { slug: currentSlug, tableNumber: currentTableNumber, token: getToken() };
}

export function onConnectionContextChange(listener: ContextListener): () => void {
  contextListeners.add(listener);
  return () => {
    contextListeners.delete(listener);
  };
}

function noteContext(slug?: string, tableNumber?: number): void {
  let changed = false;
  if (slug && slug !== currentSlug) {
    currentSlug = slug;
    changed = true;
  }
  if (typeof tableNumber === 'number' && tableNumber !== currentTableNumber) {
    currentTableNumber = tableNumber;
    changed = true;
  }
  if (changed) {
    contextListeners.forEach((listener) => listener());
  }
}

// Notifie aussi les abonnés du changement de session (connexion/déconnexion
// personnel, invalidation détectée au fil d'un appel quelconque) sans
// dépendre d'un prochain appel REST pour rouvrir le WebSocket avec les bons
// droits, ni pour que le reste de l'app (AuthContext) sache qu'elle doit se
// déconnecter.
export function setSessionAndNotify(session: AuthSession | null): void {
  setToken(session?.token ?? null);
  setCachedSession(session);
  contextListeners.forEach((listener) => listener());
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly status: number,
    public readonly fieldErrors?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  slug?: string;
  tableNumber?: number;
  formData?: FormData;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  noteContext(options.slug, options.tableNumber);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let body: BodyInit | undefined;
  if (options.formData) {
    body = options.formData;
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(`${appConfig.apiBaseUrl}/qresto${path}`, {
      method: options.method ?? 'GET',
      headers,
      body,
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError('Le serveur met trop de temps à répondre. Réessayez.', 'REQUEST_TIMEOUT', 0);
    }
    throw new ApiError('Impossible de contacter le serveur. Vérifiez votre connexion.', 'NETWORK_ERROR', 0);
  } finally {
    clearTimeout(timeoutId);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = undefined;
  }

  if (!response.ok) {
    const record = data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
    const message = typeof record.message === 'string' ? record.message : 'Une erreur est survenue.';
    const code = typeof record.code === 'string' ? record.code : 'ERROR';
    const fieldErrors =
      record.fieldErrors && typeof record.fieldErrors === 'object'
        ? (record.fieldErrors as Record<string, string>)
        : undefined;
    // Un jeton rejeté par le serveur (expiré, invalide) ne doit jamais
    // laisser l'interface afficher un personnel toujours connecté pendant
    // que chaque action échoue silencieusement : on efface la session ici,
    // au même endroit pour tous les appels, plutôt que dans chaque page.
    if (response.status === 401) {
      setSessionAndNotify(null);
    }
    throw new ApiError(message, code, response.status, fieldErrors);
  }

  return data as T;
}
