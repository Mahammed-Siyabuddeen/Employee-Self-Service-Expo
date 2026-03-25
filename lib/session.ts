import * as SecureStore from 'expo-secure-store';

const KEY_BASE_URL = 'ess_base_url';
const KEY_SID = 'ess_sid';
const KEY_EMAIL = 'ess_email';

export function normalizeBaseUrl(url: string): string {
  let u = url.trim();
  if (!u.startsWith('http://') && !u.startsWith('https://')) {
    u = `https://${u}`;
  }
  return u.replace(/\/+$/, '');
}

export function parseSidFromSetCookie(header: string | null): string | null {
  if (!header) return null;
  const m = header.match(/\bsid=([^;,\s]+)/i);
  return m ? m[1] : null;
}

export type SessionPayload = { baseUrl: string; sid: string; email?: string };

export async function getSession(): Promise<SessionPayload | null> {
  const baseUrl = await SecureStore.getItemAsync(KEY_BASE_URL);
  const sid = await SecureStore.getItemAsync(KEY_SID);
  if (!baseUrl || !sid) return null;
  const email = await SecureStore.getItemAsync(KEY_EMAIL);
  return { baseUrl, sid, email: email ?? undefined };
}

export async function setSession(baseUrl: string, sid: string, email?: string): Promise<void> {
  const normalized = normalizeBaseUrl(baseUrl);
  await SecureStore.setItemAsync(KEY_BASE_URL, normalized);
  await SecureStore.setItemAsync(KEY_SID, sid);
  if (email) {
    await SecureStore.setItemAsync(KEY_EMAIL, email);
  } else {
    await SecureStore.deleteItemAsync(KEY_EMAIL).catch(() => undefined);
  }
}

export async function clearSession(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY_BASE_URL).catch(() => undefined);
  await SecureStore.deleteItemAsync(KEY_SID).catch(() => undefined);
  await SecureStore.deleteItemAsync(KEY_EMAIL).catch(() => undefined);
}
