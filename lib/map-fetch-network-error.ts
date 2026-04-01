export function mapFetchNetworkError(err: unknown): Error {
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();
  if (
    lower.includes('network request failed') ||
    lower.includes('failed to fetch') ||
    lower.includes('networkerror')
  ) {
    return new Error(
      'Could not reach the server. Use HTTPS or your site LAN URL (not localhost from a phone). On Android, HTTP needs a rebuild with cleartext enabled. Check Wi‑Fi and firewall.'
    );
  }
  return err instanceof Error ? err : new Error(String(err));
}
