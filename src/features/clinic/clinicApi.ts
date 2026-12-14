const configured = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '');
const base = configured
  ? configured.endsWith('/api')
    ? configured
    : configured + '/api'
  : import.meta.env.DEV
    ? 'http://127.0.0.1:3000/api'
    : 'https://meditrack-backend-dtgx.onrender.com/api';
let session = sessionStorage.getItem('clinic-session') || '';
export const hasSession = () => Boolean(session);
export function setSession(value: string) {
  session = value;
  if (value) sessionStorage.setItem('clinic-session', value);
  else sessionStorage.removeItem('clinic-session');
}
export async function api<T>(
  path: string,
  body?: object,
  authenticated = true,
): Promise<T> {
  if (!base || (import.meta.env.PROD && !base.startsWith('https://')))
    throw new Error('Clinic API unavailable.');
  const token = session;
  const response = await fetch(base + path, {
    method: body ? 'POST' : 'GET',
    cache: 'no-store',
    signal: AbortSignal.timeout(60000),
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(authenticated && token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new Error('Cannot reach the clinic. Try again.');
  });
  if (authenticated && token !== session) throw new Error('Session changed.');
  if (authenticated && response.status === 401) {
    setSession('');
    window.dispatchEvent(new Event('clinic-expired'));
  }
  if (response.status === 204) return undefined as T;
  const result = await response.json().catch(() => null);
  if (!response.ok || !result)
    throw new Error(result?.error || 'Clinic service unavailable.');
  return result as T;
}
export const explain = (err: unknown) =>
  err instanceof Error ? err.message : 'Please try again.';
