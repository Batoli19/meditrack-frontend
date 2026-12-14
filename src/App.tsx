import { useEffect } from 'react';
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

function AppRoutes() {
  const { path, navigate } = useRouter();

  const { user, loading } = useAuth();
  useEffect(() => {
    if (loading || path === '/') return;
    const target = user ? ROLE_ROUTES[user.role] : path === '/register' ? path : '/login';
    if (path !== target) navigate(target, { replace: true });
  }, [path, user, loading, navigate]);
  if (loading) return <main role="status">Signing in…</main>;
  if (path === '/') return <LandingPage />;
  if (path === '/register' && !user) return <RegisterPage />;
  if (!user) return <LoginPage />;
  const Page = {
    patient: PatientWorkspace,
    reception: ReceptionWorkspace,
    admin: AdminWorkspace,
    manager: ManagerWorkspace,
    clinician: ClinicianWorkspace,
  }[user.role];
  return (
    <ClinicStoreProvider key={user.id}>
      <Page />
    </ClinicStoreProvider>
  );
}

export function App() {
  return (
    <RouterProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </RouterProvider>
  );
}
