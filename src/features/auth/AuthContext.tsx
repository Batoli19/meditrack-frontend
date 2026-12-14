import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useRouter } from '../../components/router';
import { api, hasSession, setSession } from '../clinic/clinicApi';
import { getInitials, ROLE_ROUTES, labels, type ClinicUser } from './authTypes';

type Account = { user: ClinicUser & { email: string } };
export type SignedIn = Account & { token: string };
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
  signIn: (email: string, password: string) => Promise<void>;
  acceptSession: (result: SignedIn) => void;
  signOut: () => Promise<void>;
}
const Context = createContext<Auth | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<ClinicUser | null>(null);
  const [loading, setLoading] = useState(hasSession);
  const { navigate } = useRouter();
  useEffect(() => {
    let live = true;
    function expire() {
      setUser(null);
      navigate('/login', { replace: true });
    }
    window.addEventListener('clinic-expired', expire);
    if (hasSession())
      api<Account>('/auth/me')
        .then((data) => {
          if (live) setUser(profile(data));
        })
        .catch(() => {
          if (live) setSession('');
        })
        .finally(() => {
          if (live) setLoading(false);
        });
    return () => {
      live = false;
      window.removeEventListener('clinic-expired', expire);
    };
  }, [navigate]);
  async function signIn(email: string, password: string) {
    const result = await api<SignedIn>(
      '/auth/login',
      { email, password },
      false,
    );
    acceptSession(result);
  }
  function acceptSession(result: SignedIn) {
    setSession(result.token);
    setUser(profile(result));
    navigate(ROLE_ROUTES[result.user.role], { replace: true });
  }
  async function signOut() {
    const request = api('/auth/logout', {});
    setUser(null);
    setSession('');
    navigate('/login', { replace: true });
    await request.catch(() => undefined);
  }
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
