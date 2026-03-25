import { frappeLogin } from '@/lib/frappe-auth';
import { clearSession, getSession, setSession, type SessionPayload } from '@/lib/session';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

type AuthContextValue = {
  session: SessionPayload | null;
  isReady: boolean;
  login: (baseUrl: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSessionState] = useState<SessionPayload | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const s = await getSession();
      if (!cancelled) {
        setSessionState(s);
        setIsReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (baseUrl: string, email: string, password: string) => {
    const payload = await frappeLogin(baseUrl, email, password);
    const withEmail = { ...payload, email: email.trim() };
    await setSession(payload.baseUrl, payload.sid, email.trim());
    setSessionState(withEmail);
  }, []);

  const logout = useCallback(async () => {
    await clearSession();
    setSessionState(null);
  }, []);

  const value = useMemo(
    () => ({
      session,
      isReady,
      login,
      logout,
    }),
    [session, isReady, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
