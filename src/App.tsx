import { lazy, Suspense, useEffect } from 'react';
import { CookiePreferences } from './components/CookiePreferences';
import { RouterProvider, useRouter } from './components/router';
import { ROLE_ROUTES } from './features/auth/authTypes';
import { AuthProvider, useAuth } from './features/auth/AuthContext';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { LandingPage } from './features/landing/LandingPage';
import {
  AdminWorkspace,
  ClinicianWorkspace,
  ManagerWorkspace,
  ReceptionWorkspace,
} from './features/clinic/PersonaWorkspaces';
import { PatientWorkspace } from './features/patient/PatientWorkspace';
import { ClinicStoreProvider } from './features/clinic/clinicStore';

const Demo = lazy(() => import('./features/demo/Demo'));

function AppRoutes() {
  const { path, navigate } = useRouter();

  const { user, loading, signOut } = useAuth();
  useEffect(() => {
    if (loading || path === '/') return;
    const target = user ? ROLE_ROUTES[user.role] : path === '/register' ? path : '/login';
    if (path !== target) navigate(target, { replace: true });
  }, [path, user, loading, navigate]);
  if (loading) return <main role="status">Signing in…</main>;
  if (path === '/') return <LandingPage />;
  if (path === '/register' && !user) return <RegisterPage />;
  if (!user) return <LoginPage />;
  const Page = workspaces[user.role];
  return (
    <ClinicStoreProvider key={user.id} user={user} signOut={signOut}>
      <Page />
    </ClinicStoreProvider>
  );
}

const workspaces = {
  patient: PatientWorkspace,
  reception: ReceptionWorkspace,
  admin: AdminWorkspace,
  manager: ManagerWorkspace,
  clinician: ClinicianWorkspace,
};

function Portal() {
  const { path } = useRouter();
  if (path === '/demo') return (
    <Suspense fallback={<main role="status">Loading demo…</main>}>
      <Demo workspaces={workspaces} />
    </Suspense>
  );
  return <AuthProvider><AppRoutes /></AuthProvider>;
}

export function App() {
  return (
    <RouterProvider>
      <CookiePreferences><Portal /></CookiePreferences>
    </RouterProvider>
  );
}
