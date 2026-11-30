import { Icon } from './components/Icons';
import { WorkspaceShell } from './components/WorkspaceShell';
import { RouterProvider, useRouter } from './components/router';
import { AuthProvider, useAuth } from './features/auth/AuthContext';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { DEMO_USERS, type UserRole } from './features/auth/authTypes';

const ALL_ROLES: UserRole[] = ['patient', 'reception', 'clinician', 'manager', 'admin'];

function WorkspacePlaceholder({ role }: { role: UserRole }) {
  const { user, switchRolePreview, signOut } = useAuth();
  const activeUser = user && user.role === role ? user : DEMO_USERS[role];

  return (
    <WorkspaceShell role={role}>
      <section className="ws-ready-card" aria-labelledby="ws-ready-heading">
        <span className="ws-ready-card__tag">
          <Icon name="check" size={13} />
          <span>Signed in (Frontend Preview)</span>
        </span>
        <h1 id="ws-ready-heading">Welcome, {activeUser.fullName}</h1>
        <p>
          You routed into the <strong>{activeUser.roleLabel}</strong> workspace from the frontend
          sign-in flow with zero backend calls. Next up, we will populate this shell with the full{' '}
          {activeUser.roleLabel.toLowerCase()} dashboard screens from your wireframes.
        </p>

        <div className="ws-ready-card__meta">
          <div>
            <span>Active role</span>
            <strong>{activeUser.roleLabel}</strong>
          </div>
          <div>
            <span>Login identifier</span>
            <strong>{activeUser.identifier}</strong>
          </div>
          <div>
            <span>Clinic workspace</span>
            <strong>{activeUser.clinicName}</strong>
          </div>
        </div>

        <div className="ws-ready-card__actions">
          <button type="button" className="ws-btn-secondary" onClick={signOut}>
            <Icon name="signOut" size={16} />
            <span>Sign out to Login</span>
          </button>
        </div>

        <div className="ws-role-pills" aria-label="Preview another workspace">
          <span>Jump to role:</span>
          {ALL_ROLES.map((r) => (
            <button
              key={r}
              type="button"
              className={`ws-role-pill ${r === role ? 'is-current' : ''}`}
              onClick={() => switchRolePreview(r)}
            >
              {DEMO_USERS[r].roleLabel}
            </button>
          ))}
        </div>
      </section>
    </WorkspaceShell>
  );
}

function AppRoutes() {
  const { path } = useRouter();

  switch (path) {
    case '/register':
      return <RegisterPage />;
    case '/patient':
      return <WorkspacePlaceholder role="patient" />;
    case '/reception':
      return <WorkspacePlaceholder role="reception" />;
    case '/clinician':
      return <WorkspacePlaceholder role="clinician" />;
    case '/manager':
      return <WorkspacePlaceholder role="manager" />;
    case '/admin':
      return <WorkspacePlaceholder role="admin" />;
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
