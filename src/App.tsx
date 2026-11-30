import { WorkspaceShell } from './components/WorkspaceShell';
import { RouterProvider, useRouter } from './components/router';
import { AuthProvider } from './features/auth/AuthContext';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import type { UserRole } from './features/auth/authTypes';
import { BookAppointmentView } from './features/clinic/BookAppointmentView';
import { CalendarOverviewView } from './features/clinic/CalendarOverviewView';
import { DoctorsView } from './features/clinic/DoctorsView';
import {
  FollowUpsView,
  PatientsDirectoryView,
} from './features/clinic/PatientsAndFollowUpsView';
import { ClinicStoreProvider, useClinicStore } from './features/clinic/clinicStore';

function RoleClinicalWorkspace({ role }: { role: UserRole }) {
  const { activeSection } = useClinicStore();

  return (
    <WorkspaceShell role={role}>
      {activeSection === 'dashboard' && <CalendarOverviewView role={role} />}
      {activeSection === 'appointments' && <BookAppointmentView role={role} />}
      {activeSection === 'doctors' && <DoctorsView role={role} />}
      {activeSection === 'patients' && <PatientsDirectoryView role={role} />}
      {activeSection === 'followups' && <FollowUpsView role={role} />}
    </WorkspaceShell>
  );
}

function AppRoutes() {
  const { path } = useRouter();

  switch (path) {
    case '/register':
      return <RegisterPage />;
    case '/patient':
      return <RoleClinicalWorkspace role="patient" />;
    case '/reception':
      return <RoleClinicalWorkspace role="reception" />;
    case '/clinician':
      return <RoleClinicalWorkspace role="clinician" />;
    case '/manager':
      return <RoleClinicalWorkspace role="manager" />;
    case '/admin':
      return <RoleClinicalWorkspace role="admin" />;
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
