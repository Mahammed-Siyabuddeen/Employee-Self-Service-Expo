import { mapFetchNetworkError } from '@/lib/map-fetch-network-error';

export type QrAuthPayload = {
  domain: string;
  api_key: string;
  api_secret: string;
};

export function normalizeQrDomain(domain: string): string {
  const d = domain.trim();
  if (d.startsWith('http://') || d.startsWith('https://')) {
    return d.replace(/\/+$/, '');
  }
  const lower = d.toLowerCase();
  if (lower.startsWith('localhost') || lower.startsWith('127.0.0.1') || lower.startsWith('10.0.2.2')) {
    return `http://${d}`.replace(/\/+$/, '');
  }
  return `https://${d}`.replace(/\/+$/, '');
}

export function parseQrPayload(raw: string): QrAuthPayload {
  let j: unknown;
  try {
    j = JSON.parse(raw.trim());
  } catch {
    throw new Error('QR code is not valid JSON');
  }
  if (!j || typeof j !== 'object') {
    throw new Error('Invalid QR payload');
  }
  const o = j as Record<string, unknown>;
  const domain = o.domain;
  const api_key = o.api_key;
  const api_secret = o.api_secret;
  if (typeof domain !== 'string' || !domain.trim()) {
    throw new Error('QR code must include domain');
  }
  if (typeof api_key !== 'string' || !api_key.trim()) {
    throw new Error('QR code must include api_key');
  }
  if (typeof api_secret !== 'string' || !api_secret.trim()) {
    throw new Error('QR code must include api_secret');
  }
  return {
    domain: domain.trim(),
    api_key: api_key.trim(),
    api_secret: api_secret.trim(),
  };
}

type GetLoggedUserJson = {
  message?: string;
  exc_type?: string;
  exception?: string;
};

function errorFromBody(data: GetLoggedUserJson, status: number, fallback: string): string {
  if (typeof data.message === 'string' && data.message.trim()) {
    return data.message;
  }
  if (status === 401 || status === 403) {
    return 'Invalid API key or secret';
  }
  return fallback;
}

export async function frappeVerifyTokenAuth(
  baseUrl: string,
  apiKey: string,
  apiSecret: string
): Promise<string> {
  const url = `${baseUrl}/api/method/frappe.auth.get_logged_user`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `token ${apiKey}:${apiSecret}`,
      },
    });
  } catch (e) {
    throw mapFetchNetworkError(e);
  }
  const text = await res.text();
  let data: GetLoggedUserJson = {};
  try {
    data = JSON.parse(text) as GetLoggedUserJson;
  } catch {
    throw new Error('Invalid server response');
  }
  if (!res.ok) {
    throw new Error(errorFromBody(data, res.status, 'Authentication failed'));
  }
  if (data.exc_type || data.exception) {
    throw new Error(errorFromBody(data, res.status, 'Authentication failed'));
  }
  const email = typeof data.message === 'string' ? data.message.trim() : '';
  if (!email) {
    throw new Error('Could not resolve logged-in user');
  }
  return email;
}
