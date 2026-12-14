const configured = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '');
const base = configured
  ? configured.endsWith('/api')
    ? configured
    : configured + '/api'
  : import.meta.env.DEV
    ? 'http://127.0.0.1:3000/api'
    : 'https://meditrack-backend-dtgx.onrender.com/api';
const tabKey = 'clinic-session';
const tagKey = 'clinic-session-tag';
// Only the server's HttpOnly cookie authenticates a remembered session.
// Capture its public tag once so an old tab cannot act as a newly signed-in user.
let session = sessionStorage.getItem(tabKey) || '';
let tag = session ? '' : localStorage.getItem(tagKey) || '';
export const hasSession = () => Boolean(session || tag);
export function setSession(token: string, sessionTag = '') {
  if (token) sessionStorage.setItem(tabKey, token);
  else sessionStorage.removeItem(tabKey);
  if (sessionTag) localStorage.setItem(tagKey, sessionTag);
  else if (tag && localStorage.getItem(tagKey) === tag) localStorage.removeItem(tagKey);
  session = token;
  tag = sessionTag;
}

export function expireSession() {
  setSession('');
  window.dispatchEvent(new Event('clinic-expired'));
}
export function checkSessionTab() {
  if (tag && localStorage.getItem(tagKey) !== tag) expireSession();
}
export async function api<T>(
  path: string,
  body?: object,
  authenticated = true,
): Promise<T> {
  if (!base || (import.meta.env.PROD && !base.startsWith('https://')))
    throw new Error('Clinic API unavailable.');
  const token = session;
  const activeTag = tag;
  const persistent = authenticated ? Boolean(activeTag)
    : Boolean(body && 'rememberMe' in body && body.rememberMe === true);
  const endpoint = persistent ? window.location.origin + '/api' : base;
  const response = await fetch(endpoint + path, {
    credentials: persistent ? 'same-origin' : 'omit',
    method: body ? 'POST' : 'GET',
    cache: 'no-store',
    signal: AbortSignal.timeout(60000),
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(authenticated && token ? { Authorization: 'Bearer ' + token } : {}),
      ...(authenticated && activeTag ? { 'X-Clinic-Session': activeTag } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new Error('Cannot reach the clinic. Try again.');
  });
  const result = response.status === 204 ? null : await response.json().catch(() => null);
  if (authenticated && (token !== session || activeTag !== tag)) throw new Error('Session changed.');
  if (authenticated && (response.status === 401 || (response.status === 403 && path === '/auth/me')))
    expireSession();
  if (response.status === 204) return undefined as T;
  if (!response.ok || !result)
    throw new Error(result?.error || 'Clinic service unavailable.');
  return result as T;
}
export const explain = (err: unknown) =>
  err instanceof Error ? err.message : 'Please try again.';
