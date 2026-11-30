import { useState, type ReactNode } from 'react';
import { Bell, LogOut, Settings, ShieldCheck } from 'lucide-react';
import { ClinicalAvatar } from './ClinicalAvatar';
import { ModalDialog } from './ModalDialog';
import { useAuth } from '../features/auth/AuthContext';
import { DEMO_USERS, type UserRole } from '../features/auth/authTypes';
import { useClinicStore, type PortalSection } from '../features/clinic/clinicStore';

const ALL_ROLES: UserRole[] = ['patient', 'reception', 'clinician', 'manager', 'admin'];

const NAV_TABS: Array<{ id: PortalSection; label: string; patientLabel?: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'patients', label: 'Patients', patientLabel: 'My Profile' },
  { id: 'appointments', label: 'Appointments' },
  { id: 'doctors', label: 'Doctors' },
  { id: 'followups', label: 'Follow-ups' },
];

const ROLE_TONES: Record<UserRole, 'emerald' | 'blue' | 'indigo' | 'teal' | 'slate'> = {
  patient: 'teal',
  reception: 'emerald',
  clinician: 'blue',
  manager: 'indigo',
  admin: 'slate',
};

export function WorkspaceShell({
  role,
  children,
}: {
  role: UserRole;
  children: ReactNode;
}) {
  const { user, switchRolePreview, signOut } = useAuth();
  const { activeSection, setActiveSection, appointments } = useClinicStore();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const activeUser = user && user.role === role ? user : DEMO_USERS[role];
  const pendingCount = appointments.filter((a) => a.status === 'Pending').length;

  return (
    <div className="mc-shell">
      <a href="#mc-main" className="skip-link">
        Skip to main clinical workspace
      </a>

      <header className="mc-topbar">
        <button
          type="button"
          className="mc-brand"
          onClick={() => setActiveSection('dashboard')}
        >
          <span className="mc-brand__shield" aria-hidden="true">
            <ShieldCheck size={19} strokeWidth={2.2} />
          </span>
          <span className="mc-brand__name">MediClinicTrack</span>
        </button>

        <nav className="mc-pill-nav" aria-label="Primary clinic navigation">
          {NAV_TABS.map((tab) => {
            const isActive = activeSection === tab.id;
            const label = role === 'patient' && tab.patientLabel ? tab.patientLabel : tab.label;
            return (
              <button
                key={tab.id}
                type="button"
                className={`mc-pill-nav__btn ${isActive ? 'is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setActiveSection(tab.id)}
              >
                {label}
              </button>
            );
          })}
        </nav>

        <div className="mc-topbar__actions">
          <button
            type="button"
            className="mc-role-indicator"
            onClick={() => setSettingsOpen(true)}
            title="Switch active role preview"
          >
            <span className="mc-role-indicator__dot" />
            <span>{activeUser.roleLabel}</span>
          </button>

          <button
            type="button"
            className="mc-icon-btn"
            aria-label="Workspace settings and role switcher"
            onClick={() => setSettingsOpen(true)}
          >
            <Settings size={17} strokeWidth={1.9} />
          </button>

          <button
            type="button"
            className="mc-icon-btn"
            aria-label="Clinic notifications"
            onClick={() => setNotificationsOpen(true)}
          >
            <Bell size={17} strokeWidth={1.9} />
            {pendingCount > 0 && <span className="mc-icon-btn__badge" />}
          </button>

          <button
            type="button"
            className="mc-user-btn"
            aria-label={`${activeUser.fullName} account menu`}
            onClick={() => setSettingsOpen(true)}
          >
            <ClinicalAvatar
              initials={activeUser.initials}
              tone={ROLE_TONES[role]}
              size={36}
              onlineDot
            />
          </button>
        </div>
      </header>

      <main id="mc-main" className="mc-main">
        {children}
      </main>

      <ModalDialog
        open={notificationsOpen}
        eyebrow="CLINIC NOTIFICATIONS"
        title="Schedule & Reminder Activity"
        onClose={() => setNotificationsOpen(false)}
      >
        <p>
          <strong>{pendingCount}</strong> appointment request{pendingCount === 1 ? '' : 's'}{' '}
          currently awaiting reception confirmation.
        </p>
        <div className="auth-modal-note">
          <strong>Access boundary ({activeUser.roleLabel}):</strong>{' '}
          {role === 'clinician'
            ? 'Authorised clinician session: consultation notes and follow-ups are visible.'
            : 'Operational scheduling view: confidential medical histories and diagnoses remain restricted to authorised clinicians.'}
        </div>
      </ModalDialog>

      <ModalDialog
        open={settingsOpen}
        eyebrow="SESSION & ROLE PREVIEW"
        title={`${activeUser.fullName} · ${activeUser.roleLabel}`}
        onClose={() => setSettingsOpen(false)}
      >
        <p>
          Active clinic: <strong>{activeUser.clinicName}</strong> ({activeUser.identifier}).
        </p>

        <div className="mc-role-switcher">
          <span className="mc-role-switcher__label">Preview portal as role:</span>
          <div className="mc-role-switcher__row">
            {ALL_ROLES.map((r) => (
              <button
                key={r}
                type="button"
                className={`mc-role-chip ${r === role ? 'is-active' : ''}`}
                onClick={() => {
                  setSettingsOpen(false);
                  switchRolePreview(r);
                }}
              >
                {DEMO_USERS[r].roleLabel}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="mc-signout-btn"
          onClick={() => {
            setSettingsOpen(false);
            signOut();
          }}
        >
          <LogOut size={16} />
          <span>Sign out to Login</span>
        </button>
      </ModalDialog>
    </div>
  );
}
