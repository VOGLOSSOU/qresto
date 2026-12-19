import type { AuthSession } from '@/types/domain';
import type { AuthService, LoginCredentials, RegisterRestaurantInput } from '@/services/types';
import { apiRequest, getToken, setTokenAndNotify } from './client';

export function createApiAuthService(): AuthService {
  return {
    async login(credentials: LoginCredentials): Promise<AuthSession> {
      const session = await apiRequest<AuthSession>('/auth/login', {
        method: 'POST',
        body: credentials,
      });
      setTokenAndNotify(session.token);
      return session;
    },

    async register(input: RegisterRestaurantInput): Promise<AuthSession> {
      const session = await apiRequest<AuthSession>('/auth/register', {
        method: 'POST',
        body: input,
      });
      setTokenAndNotify(session.token);
      return session;
    },

    async logout(): Promise<void> {
      try {
        await apiRequest<void>('/auth/logout', { method: 'POST' });
      } catch {
        // Le jeton local est de toute façon oublié ci-dessous : une panne
        // réseau pendant la déconnexion ne doit jamais bloquer l'utilisateur.
      }
      setTokenAndNotify(null);
    },

    async getSession(): Promise<AuthSession | null> {
      const token = getToken();
      if (!token) return null;
      try {
        return await apiRequest<AuthSession>('/auth/session');
      } catch {
        // Token invalide/expiré ou compte désactivé : jamais confiance dans
        // un jeton local non revérifié auprès du serveur (même logique que
        // le reste de l'API Juna Eats).
        setTokenAndNotify(null);
        return null;
      }
    },

    getDemoAccounts() {
      // Les comptes de démonstration n'existent que pour le mode mock.
      return [];
    },
  };
}
