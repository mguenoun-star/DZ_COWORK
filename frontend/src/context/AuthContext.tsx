import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { api, type User } from '../api/client';

const MAX_ACTIVE_RESERVATIONS = 2;

interface AuthContextValue {
  user: User | null;
  token: string | null;
  activeCount: number;
  maxQuota: number;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshQuota: (overrideToken?: string) => Promise<void>;
  isManager: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // JWT token is kept strictly in React memory (never persisted in localStorage/sessionStorage)
  const [user, setUser] = useState<User | null>(null);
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
        const reservations = await api.getMyReservations(false, activeToken);
        // Count only PENDING and CONFIRMED reservations
        const active = reservations.filter(
          r => r.status === 'PENDING' || r.status === 'CONFIRMED'
        ).length;
        setActiveCount(active);
      } catch {
        // Ignore transient quota sync error
      }
    },
    [token]
  );

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login(email, password);
    setToken(res.access_token);
    setUser(res.user);
    try {
      const reservations = await api.getMyReservations(false, res.access_token);
      const active = reservations.filter(
        r => r.status === 'PENDING' || r.status === 'CONFIRMED'
      ).length;
      setActiveCount(active);
    } catch {
      setActiveCount(0);
    }
  }, []);

  const register = useCallback(async (fullName: string, email: string, password: string) => {
    const res = await api.register(email, fullName, password);
    setToken(res.access_token);
    setUser(res.user);
    setActiveCount(0);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setActiveCount(0);
  }, []);

  const isManager = user?.role === 'GESTIONNAIRE';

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
        isManager,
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
