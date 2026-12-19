import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { services } from '@/services';
import type { LoginCredentials, RegisterRestaurantInput } from '@/services/types';
import type { AuthSession, StaffAccount } from '@/types/domain';

interface AuthContextValue {
  session: AuthSession | null;
  user: StaffAccount | null;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<AuthSession>;
  register: (input: RegisterRestaurantInput) => Promise<AuthSession>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    services.auth
      .getSession()
      .then((existing) => {
        if (active) {
          setSession(existing);
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    // Un jeton invalidé pendant la navigation (expiration détectée par un
    // appel quelconque, ou déconnexion forcée côté WebSocket) doit faire
    // disparaître l'état « connecté » de toute l'app, pas seulement de
    // l'appel qui l'a découvert — sinon le personnel reste affiché connecté
    // alors que chaque action échoue.
    return services.auth.onSessionInvalidated(() => {
      setSession(null);
    });
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    const nextSession = await services.auth.login(credentials);
    setSession(nextSession);
    return nextSession;
  }, []);

  const register = useCallback(async (input: RegisterRestaurantInput) => {
    const nextSession = await services.auth.register(input);
    setSession(nextSession);
    return nextSession;
  }, []);

  const logout = useCallback(async () => {
    await services.auth.logout();
    setSession(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      isLoading,
      login,
      register,
      logout,
    }),
    [session, isLoading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
