import { getSession } from '@/lib/session';

export async function logoutRemoteSession(): Promise<void> {
  const session = await getSession();
  console.log('session', session);
  
  if (!session) return;
  const base = session.baseUrl.replace(/\/+$/, '');
  const url = `${base}/api/method/logout`;
  const headers = new Headers();
  headers.set('Accept', 'application/json');
  if (session.auth === 'token') {
    headers.set('Authorization', `token ${session.apiKey}:${session.apiSecret}`);
  } else {
    headers.set('Cookie', `sid=${session.sid}`);
  }
  try {
    await fetch(url, { method: 'GET', headers });
  } catch {
    return;
  }
}

export async function frappeFetch(path: string, init: RequestInit = {}) {
  const session = await getSession();
  if (!session) {
    throw new Error('Not authenticated');
  }
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${session.baseUrl}${normalizedPath}`;
  const headers = new Headers(init.headers ?? undefined);
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  if (init.body != null && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (session.auth === 'token') {
    headers.set('Authorization', `token ${session.apiKey}:${session.apiSecret}`);
  } else {
    headers.set('Cookie', `sid=${session.sid}`);
  }
  return fetch(url, { ...init, headers });
}
