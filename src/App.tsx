import { RouterProvider, useRouter } from './components/router';
import { AuthProvider } from './features/auth/AuthContext';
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
  const { path } = useRouter();

  switch (path) {
    case '/':
      return <LandingPage />;
    case '/register':
      return <RegisterPage />;
    case '/patient':
      return <PatientWorkspace />;
    case '/reception':
      return <ReceptionWorkspace />;
    case '/clinician':
      return <ClinicianWorkspace />;
    case '/manager':
      return <ManagerWorkspace />;
    case '/admin':
      return <AdminWorkspace />;
    case '/login':
    default:
      return <LoginPage />;
  }
}

export function App() {
  return (
    <RouterProvider>
      <AuthProvider>
        <ClinicStoreProvider>
          <AppRoutes />
        </ClinicStoreProvider>
      </AuthProvider>
    </RouterProvider>
  );
}
