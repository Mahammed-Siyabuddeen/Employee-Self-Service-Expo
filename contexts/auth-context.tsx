import { logoutRemoteSession } from '@/lib/frappe-api';
import { frappeVerifyTokenAuth, normalizeQrDomain, parseQrPayload } from '@/lib/frappe-token-auth';
import { clearSession, getSession, setTokenSession, type SessionPayload } from '@/lib/session';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

type AuthContextValue = {
  session: SessionPayload | null;
  isReady: boolean;
  loginWithQrPayload: (rawJson: string) => Promise<void>;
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

  const loginWithQrPayload = useCallback(async (rawJson: string) => {
    const qr = parseQrPayload(rawJson);
    const baseUrl = normalizeQrDomain(qr.domain);
    const email = await frappeVerifyTokenAuth(baseUrl, qr.api_key, qr.api_secret);
    await setTokenSession(baseUrl, qr.api_key, qr.api_secret, email);
    setSessionState({
      auth: 'token',
      baseUrl,
      apiKey: qr.api_key,
      apiSecret: qr.api_secret,
      email,
    });
  }, []);

  const logout = useCallback(async () => {
    await logoutRemoteSession();
    await clearSession();
    setSessionState(null);
  }, []);

  const value = useMemo(
    () => ({
      session,
      isReady,
      loginWithQrPayload,
      logout,
    }),
    [session, isReady, loginWithQrPayload, logout]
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
