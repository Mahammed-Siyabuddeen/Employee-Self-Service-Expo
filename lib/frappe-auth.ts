import { normalizeBaseUrl, parseSidFromSetCookie, type SessionPayload } from '@/lib/session';

type LoginJson = {
  message?: string;
  exc_type?: string;
  exception?: string;
};

function loginErrorMessage(data: LoginJson, status: number): string {
  if (typeof data.message === 'string' && data.message.trim()) {
    return data.message;
  }
  if (status === 401) {
    return 'Invalid email or password';
  }
  return 'Login failed';
}

export async function frappeLogin(
  baseUrl: string,
  email: string,
  password: string
): Promise<SessionPayload> {
  const url = normalizeBaseUrl(baseUrl);
  const loginUrl = `${url}/api/method/login`;
  const res = await fetch(loginUrl, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ usr: email.trim(), pwd: password }),
  });
  const text = await res.text();
  let data: LoginJson = {};
  try {
    data = JSON.parse(text) as LoginJson;
  } catch {
    throw new Error('Invalid server response');
  }
  if (!res.ok) {
    throw new Error(loginErrorMessage(data, res.status));
  }
  if (data.exc_type || data.exception) {
    throw new Error(loginErrorMessage(data, res.status));
  }
  const setCookie =
    typeof res.headers.get === 'function'
      ? res.headers.get('set-cookie') ?? res.headers.get('Set-Cookie')
      : null;
  let sid = parseSidFromSetCookie(setCookie);
  if (!sid && typeof (res.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie === 'function') {
    const list = (res.headers as Headers & { getSetCookie: () => string[] }).getSetCookie();
    for (const c of list) {
      sid = parseSidFromSetCookie(c);
      if (sid) break;
    }
  }
  if (!sid) {
    throw new Error(
      'Login succeeded but no session id was returned. Use HTTPS and ensure your Frappe site sends a Set-Cookie header with sid.'
    );
  }
  return { baseUrl: url, sid };
}
