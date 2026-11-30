import { createContext, useContext, useState, type ReactNode } from 'react';
import { DEMO_USERS, getInitials, ROLE_ROUTES, type MockUser, type UserRole } from './authTypes';
import { useRouter } from '../../components/router';

interface SignInInput {
  role: UserRole;
  identifier: string;
}

interface RegisterInput {
  fullName: string;
  phone: string;
  idNumber: string;
}

interface AuthContextValue {
  user: MockUser | null;
  signInPreview: (input: SignInInput) => void;
  registerPreview: (input: RegisterInput) => void;
  switchRolePreview: (role: UserRole) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<MockUser | null>(null);
  const { navigate } = useRouter();

  function signInPreview({ role, identifier }: SignInInput) {
    const preset = DEMO_USERS[role];
    const nextUser: MockUser = {
      ...preset,
      identifier: identifier.trim() || preset.identifier,
    };
    setUser(nextUser);
    navigate(ROLE_ROUTES[role]);
  }

  function registerPreview({ fullName, phone, idNumber }: RegisterInput) {
    const cleanName = fullName.trim() || DEMO_USERS.patient.fullName;
    const nextUser: MockUser = {
      ...DEMO_USERS.patient,
      fullName: cleanName,
      initials: getInitials(cleanName),
      identifier: phone.trim() || idNumber.trim() || DEMO_USERS.patient.identifier,
    };
    setUser(nextUser);
    navigate(ROLE_ROUTES.patient);
  }

  function switchRolePreview(role: UserRole) {
    setUser(DEMO_USERS[role]);
    navigate(ROLE_ROUTES[role]);
  }

  function signOut() {
    setUser(null);
    navigate('/login');
  }

  return (
    <AuthContext.Provider
      value={{ user, signInPreview, registerPreview, switchRolePreview, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
