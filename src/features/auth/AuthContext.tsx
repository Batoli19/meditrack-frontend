import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useRouter } from '../../components/router';
import { api, checkSessionTab, expireSession, hasSession, setSession } from '../clinic/clinicApi';
import { getInitials, ROLE_ROUTES, labels, type ClinicUser } from './authTypes';

type Account = { user: ClinicUser & { email: string }; expiresAt: string };
export type SignedIn = Account & ({ token: string } | { sessionTag: string });
function profile({ user }: Account): ClinicUser {
  return {
    ...user,
    initials: getInitials(user.fullName),
    roleLabel: labels[user.role],
    workspaceName: user.clinicName,
    identifier: user.email,
  };
}
interface Auth {
  user: ClinicUser | null;
  loading: boolean;
  signIn: (email: string, password: string, remember: boolean) => Promise<void>;
  acceptSession: (result: SignedIn) => Promise<void>;
  signOut: () => Promise<void>;
}
const Context = createContext<Auth | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ClinicUser | null>(null);
  const [expiresAt, setExpiresAt] = useState('');
  const [loading, setLoading] = useState(hasSession);
  const [unavailable, setUnavailable] = useState(false);
  const { navigate } = useRouter();
  function openAccount(account: Account) {
    setUser(profile(account));
    setExpiresAt(account.expiresAt);
  }
  useEffect(() => {
    if (!user || !expiresAt) return;
    const deadline = Date.parse(expiresAt);
    function checkExpiry() {
      if (Date.now() < deadline) return;
      expireSession();
    }
    const timer = window.setTimeout(checkExpiry, Math.max(0, deadline - Date.now()));
    window.addEventListener('pageshow', checkExpiry);
    document.addEventListener('visibilitychange', checkExpiry);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pageshow', checkExpiry);
      document.removeEventListener('visibilitychange', checkExpiry);
    };
  }, [user, expiresAt]);
  useEffect(() => {
    let live = true;
    function expire() {
      setUnavailable(false);
      setUser(null);
      navigate('/login', { replace: true });
    }
    window.addEventListener('clinic-expired', expire);
    window.addEventListener('storage', checkSessionTab);
    window.addEventListener('pageshow', checkSessionTab);
    checkSessionTab();
    if (!hasSession()) setLoading(false);
    if (hasSession())
      api<Account>('/auth/me')
        .then((data) => {
          if (live) openAccount(data);
        })
        .catch(() => {
          if (live && hasSession()) setUnavailable(true);
        })
        .finally(() => {
          if (live) setLoading(false);
        });
    return () => {
      live = false;
      window.removeEventListener('clinic-expired', expire);
      window.removeEventListener('storage', checkSessionTab);
      window.removeEventListener('pageshow', checkSessionTab);
    };
  }, [navigate]);
  async function signIn(email: string, password: string, remember: boolean) {
    const result = await api<SignedIn>(
      '/auth/login',
      { email, password, ...(remember && { rememberMe: true }) },
      false,
    );
    await acceptSession(result);
  }
  async function acceptSession(result: SignedIn) {
    let account: Account = result;
    if ('sessionTag' in result) {
      setSession('', result.sessionTag);
      try {
        account = await api<Account>('/auth/me');
      } catch (error) {
        if (!hasSession()) throw new Error('Allow cookies or uncheck “Keep me signed in”.');
        setUnavailable(true);
        throw error;
      }
    } else {
      setSession(result.token);
    }
    openAccount(account);
    navigate(ROLE_ROUTES[account.user.role], { replace: true });
  }
  async function signOut() {
    const request = api('/auth/logout', {});
    setUnavailable(false);
    setUser(null);
    setSession('');
    navigate('/login', { replace: true });
    await request.catch(() => undefined);
  }
  if (unavailable) return (
    <main className="auth2-shell auth-glass">
      <div className="auth2-form-box">
        <p role="alert">Couldn’t verify your session.</p>
        <button className="auth2-btn-primary" onClick={() => location.reload()}>Retry</button>
        <button className="demo-access" onClick={signOut}>Log out</button>
      </div>
    </main>
  );
  return (
    <Context.Provider value={{ user, loading, signIn, acceptSession, signOut }}>
      {children}
    </Context.Provider>
  );
}
export function useAuth() {
  const value = useContext(Context);
  if (!value) throw new Error('AuthProvider is missing.');
  return value;
}
