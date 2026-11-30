import { RouterProvider, useRouter } from './components/router';
import { AdminDashboard } from './features/admin/AdminDashboard';
import { AuthProvider } from './features/auth/AuthContext';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { ClinicianDashboard } from './features/clinician/ClinicianDashboard';
import { ManagerDashboard } from './features/manager/ManagerDashboard';
import { PatientDashboard } from './features/patient/PatientDashboard';
import { ReceptionDashboard } from './features/reception/ReceptionDashboard';

function AppRoutes() {
  const { path } = useRouter();

  switch (path) {
    case '/register':
      return <RegisterPage />;
    case '/patient':
      return <PatientDashboard />;
    case '/reception':
      return <ReceptionDashboard />;
    case '/clinician':
      return <ClinicianDashboard />;
    case '/manager':
      return <ManagerDashboard />;
    case '/admin':
      return <AdminDashboard />;
    case '/login':
    default:
      return <LoginPage />;
  }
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
