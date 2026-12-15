import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { api, type PublicUser } from '../api/client';
import { MAX_ACTIVE_RESERVATIONS } from '../domain/bookingRules';

interface AuthContextValue {
  user: PublicUser | null;
  token: string | null;
  activeCount: number;
  maxQuota: number;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshQuota: (overrideToken?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // JWT token is kept strictly in React memory (never persisted in localStorage/sessionStorage)
  const [user, setUser] = useState<PublicUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [activeCount, setActiveCount] = useState<number>(0);

  const refreshQuota = useCallback(
    async (overrideToken?: string) => {
      const activeToken = overrideToken ?? token;
      if (!activeToken) {
        setActiveCount(0);
        return;
      }
      try {
        const res = await api.myReservations(activeToken);
        setActiveCount(res.activeCount);
      } catch {
        // Ignore transient quota sync error
      }
    },
    [token]
  );

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login(email, password);
    setToken(res.token);
    setUser(res.user);
    try {
      const mine = await api.myReservations(res.token);
      setActiveCount(mine.activeCount);
    } catch {
      setActiveCount(0);
    }
  }, []);

  const register = useCallback(async (fullName: string, email: string, password: string) => {
    const res = await api.register(fullName, email, password);
    setToken(res.token);
    setUser(res.user);
    setActiveCount(0);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setActiveCount(0);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        activeCount,
        maxQuota: MAX_ACTIVE_RESERVATIONS,
        login,
        register,
        logout,
        refreshQuota,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
