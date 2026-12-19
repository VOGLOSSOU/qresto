import type { AuthSession } from '@/types/domain';
import type { AuthService, LoginCredentials, RegisterRestaurantInput } from '@/services/types';
import {
  ApiError,
  apiRequest,
  getCachedSession,
  getConnectionContext,
  getToken,
  onConnectionContextChange,
  setSessionAndNotify,
} from './client';

export function createApiAuthService(): AuthService {
  return {
    async login(credentials: LoginCredentials): Promise<AuthSession> {
      const session = await apiRequest<AuthSession>('/auth/login', {
        method: 'POST',
        body: credentials,
      });
      setSessionAndNotify(session);
      return session;
    },

    async register(input: RegisterRestaurantInput): Promise<AuthSession> {
      const session = await apiRequest<AuthSession>('/auth/register', {
        method: 'POST',
        body: input,
      });
      setSessionAndNotify(session);
      return session;
    },

    async logout(): Promise<void> {
      try {
        await apiRequest<void>('/auth/logout', { method: 'POST' });
      } catch {
        // Le jeton local est de toute façon oublié ci-dessous : une panne
        // réseau pendant la déconnexion ne doit jamais bloquer l'utilisateur.
      }
      setSessionAndNotify(null);
    },

    async getSession(): Promise<AuthSession | null> {
      const token = getToken();
      if (!token) return null;
      try {
        const session = await apiRequest<AuthSession>('/auth/session');
        setSessionAndNotify(session); // rafraîchit le cache (ex. nom modifié depuis)
        return session;
      } catch (error) {
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          // Jeton expiré/invalide ou compte désactivé : confirmé par le
          // serveur, jamais confiance dans un jeton local non revérifié.
          setSessionAndNotify(null);
          return null;
        }
        // Panne réseau, timeout ou erreur serveur : impossible de revérifier
        // maintenant, mais rien ne prouve que le jeton est invalide — on ne
        // le jette jamais sur une simple coupure. Restauration optimiste de
        // la dernière session connue ; le prochain appel authentifié la
        // revalidera réellement (et forcera la déconnexion lui-même via
        // apiRequest si elle s'avère invalide).
        return getCachedSession();
      }
    },

    onSessionInvalidated(listener: () => void): () => void {
      let hadToken = !!getToken();
      return onConnectionContextChange(() => {
        const { token } = getConnectionContext();
        if (hadToken && !token) {
          listener();
        }
        hadToken = !!token;
      });
    },

    getDemoAccounts() {
      // Les comptes de démonstration n'existent que pour le mode mock.
      return [];
    },
  };
}
