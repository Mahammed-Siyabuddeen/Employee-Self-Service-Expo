import { getSession } from '@/lib/session';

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
  headers.set('Cookie', `sid=${session.sid}`);
  return fetch(url, { ...init, headers });
}
