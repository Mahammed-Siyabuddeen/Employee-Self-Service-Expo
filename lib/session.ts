import { Image } from 'expo-image';
import * as SecureStore from 'expo-secure-store';

const KEY_BASE_URL = 'ess_base_url';
const KEY_AUTH_MODE = 'ess_auth_mode';
const KEY_SID = 'ess_sid';
const KEY_API_KEY = 'ess_api_key';
const KEY_API_SECRET = 'ess_api_secret';
const KEY_EMAIL = 'ess_email';

const SECURE_KEYS = [
  KEY_BASE_URL,
  KEY_AUTH_MODE,
  KEY_SID,
  KEY_API_KEY,
  KEY_API_SECRET,
  KEY_EMAIL,
] as const;

export type SessionPayload =
  | { auth: 'cookie'; baseUrl: string; sid: string; email?: string }
  | { auth: 'token'; baseUrl: string; apiKey: string; apiSecret: string; email?: string };

export function sessionIdentityKey(session: SessionPayload | null): string {
  if (!session) return '';
  if (session.auth === 'token') {
    return `${session.baseUrl}|${session.apiKey}|${session.email ?? ''}`;
  }
  return `${session.baseUrl}|${session.sid}|${session.email ?? ''}`;
}

export async function getSession(): Promise<SessionPayload | null> {
  const baseUrl = await SecureStore.getItemAsync(KEY_BASE_URL);
  if (!baseUrl) return null;
  const mode = await SecureStore.getItemAsync(KEY_AUTH_MODE);
  const email = (await SecureStore.getItemAsync(KEY_EMAIL)) ?? undefined;
  if (mode === 'token') {
    const apiKey = await SecureStore.getItemAsync(KEY_API_KEY);
    const apiSecret = await SecureStore.getItemAsync(KEY_API_SECRET);
    if (!apiKey || !apiSecret) return null;
    return { auth: 'token', baseUrl, apiKey, apiSecret, email: email || undefined };
  }
  const sid = await SecureStore.getItemAsync(KEY_SID);
  if (sid) {
    return { auth: 'cookie', baseUrl, sid, email: email || undefined };
  }
  return null;
}

export async function setTokenSession(
  baseUrl: string,
  apiKey: string,
  apiSecret: string,
  email?: string
): Promise<void> {
  await SecureStore.setItemAsync(KEY_BASE_URL, baseUrl);
  await SecureStore.setItemAsync(KEY_AUTH_MODE, 'token');
  await SecureStore.setItemAsync(KEY_API_KEY, apiKey);
  await SecureStore.setItemAsync(KEY_API_SECRET, apiSecret);
  await SecureStore.deleteItemAsync(KEY_SID).catch(() => undefined);
  if (email) {
    await SecureStore.setItemAsync(KEY_EMAIL, email);
  } else {
    await SecureStore.deleteItemAsync(KEY_EMAIL).catch(() => undefined);
  }
}

export async function clearSession(): Promise<void> {
  await Promise.all(
    SECURE_KEYS.map((key) => SecureStore.deleteItemAsync(key).catch(() => undefined))
  );
  console.log('SECURE_KEYS', SECURE_KEYS);
  await Promise.all([
    Image.clearMemoryCache().catch(() => false),
    Image.clearDiskCache().catch(() => false),
  ]);
}
