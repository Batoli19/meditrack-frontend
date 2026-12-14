import { useEffect, useRef, useState, type RefObject } from 'react';
import { api, explain } from '../clinic/clinicApi';
import { useAuth, type SignedIn } from './AuthContext';

export type GooglePatient = { registration: string; email: string; fullName: string; rememberMe?: boolean };
type Challenge = { clientId: string; nonce: string } | { clientId: null };
type GoogleId = {
  initialize(options: {
    client_id: string;
    nonce: string;
    callback: (result: { credential: string }) => void;
  }): void;
  renderButton(element: HTMLElement, options: {
    text: 'continue_with'; theme: 'outline'; size: 'large'; shape: 'pill'; width: number;
  }): void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

let loading: Promise<GoogleId> | undefined;
function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  return loading ??= new Promise<GoogleId>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onerror = () => {
      loading = undefined;
      script.remove();
      reject(new Error('Google sign-in unavailable.'));
    };
    script.onload = () => {
      if (window.google?.accounts?.id) resolve(window.google.accounts.id);
      else script.onerror?.(new Event('error'));
    };
    document.head.appendChild(script);
  });
}

export function GoogleSignIn({ onRegister, remember }: {
  onRegister: (person: GooglePatient) => void;
  remember: RefObject<HTMLInputElement | null>;
}) {
  const { acceptSession } = useAuth();
  const container = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [failure, setFailure] = useState('');
  const [pending, setPending] = useState(false);
  useEffect(() => {
    let active = true;
    let submitted = false;
    let resizeObserver: ResizeObserver | undefined;
    let redraw: number | undefined;
    const target = container.current!;
    async function prepare() {
      const challenge = await api<Challenge>('/auth/google', undefined, false);
      if (!active || !challenge.clientId) return;
      const id = await loadGoogle();
      if (!active) return;
      const { nonce } = challenge;
      id.initialize({
        client_id: challenge.clientId, nonce,
        callback: async ({ credential }) => {
          if (!active || submitted) return;
          submitted = true;
          setPending(true);
          try {
            const preference = remember.current?.checked ? { rememberMe: true } : {};
            const result = await api<SignedIn | GooglePatient>('/auth/google',
              { nonce, credential, ...preference }, false);
            if (!active) return;
            if ('registration' in result) onRegister({ ...result, ...preference });
            else await acceptSession(result);
          } catch (err) {
            if (active) {
              target.replaceChildren();
              setFailure(explain(err));
            }
          } finally {
            if (active) setPending(false);
          }
        },
      });
      let lastWidth = -1;
      function renderButton() {
        const width = Math.min(400, target.clientWidth);
        if (!active || submitted || width === lastWidth) return;
        lastWidth = width;
        target.replaceChildren();
        id.renderButton(target, {
          text: 'continue_with', size: 'large', theme: 'outline', shape: 'pill', width,
        });
      }
      renderButton();
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => {
          window.clearTimeout(redraw);
          redraw = window.setTimeout(renderButton, 150);
        });
        resizeObserver.observe(target);
      }
    }
    prepare().catch(() => { if (active) setFailure('Google sign-in unavailable.'); });
    return () => {
      active = false;
      resizeObserver?.disconnect();
      window.clearTimeout(redraw);
      target.replaceChildren();
    };
  }, [attempt]);
  return (
    <>
      <div className="google-login" ref={container} hidden={pending} />
      {pending && <p role="status">Signing in…</p>}
      {failure && <p role="alert" className="auth2-error">{failure}{' '}
        <button type="button" className="auth2-link-btn" onClick={() => {
          setFailure('');
          setAttempt(value => value + 1);
        }}>Retry</button>
      </p>}
    </>
  );
}
