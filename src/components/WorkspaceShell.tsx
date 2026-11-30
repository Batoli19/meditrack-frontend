import { useState, type ReactNode } from 'react';
import { BrandLogo } from './BrandLogo';
import { Icon, type IconName } from './Icons';
import { ModalDialog } from './ModalDialog';
import { useAuth } from '../features/auth/AuthContext';
import { DEMO_USERS, type UserRole } from '../features/auth/authTypes';

export interface WorkspaceNavItem {
  id: string;
  label: string;
  icon: IconName;
  badge?: string;
}

const DEFAULT_ROLE_NAV: Record<UserRole, WorkspaceNavItem[]> = {
  patient: [
    { id: 'overview', label: 'Overview', icon: 'home' },
    { id: 'appointments', label: 'Appointments', icon: 'calendar' },
    { id: 'book', label: 'Book a visit', icon: 'plus' },
  ],
  reception: [
    { id: 'schedule', label: 'Daily schedule', icon: 'calendar' },
    { id: 'bookings', label: 'Patient bookings', icon: 'users' },
    { id: 'requests', label: 'Pending requests', icon: 'file', badge: '3' },
    { id: 'followups', label: 'Follow-ups', icon: 'clock' },
  ],
  clinician: [
    { id: 'record', label: 'Patient record', icon: 'users' },
    { id: 'create-followup', label: 'Create follow-up', icon: 'plus' },
    { id: 'followups', label: 'Follow-ups', icon: 'clock' },
  ],
  manager: [{ id: 'reports', label: 'Clinic reports', icon: 'chart' }],
  admin: [{ id: 'staff', label: 'Staff accounts', icon: 'users' }],
};

interface WorkspaceShellProps {
  role: UserRole;
  activeNavId?: string;
  onSelectNav?: (navId: string) => void;
  navItems?: WorkspaceNavItem[];
  children: ReactNode;
}

export function WorkspaceShell({
  role,
  activeNavId,
  onSelectNav,
  navItems,
  children,
}: WorkspaceShellProps) {
  const { user, signOut } = useAuth();
  const [helpOpen, setHelpOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const activeUser = user && user.role === role ? user : DEMO_USERS[role];
  const items = navItems ?? DEFAULT_ROLE_NAV[role];
  const currentNav = activeNavId ?? items[0]?.id;

  return (
    <div className="ws-shell">
      <a href="#workspace-main" className="skip-link">
        Skip to workspace content
      </a>

      <aside className="ws-sidebar" aria-label={`${activeUser.roleLabel} navigation`}>
        <div className="ws-sidebar__brand">
          <BrandLogo compact />
        </div>

        <div className="ws-sidebar__card">
          <strong>{activeUser.workspaceName}</strong>
          <span>
            {role === 'patient'
              ? 'Your appointments and care'
              : `${activeUser.roleLabel} workspace`}
          </span>
        </div>

        <div className="ws-sidebar__label">WORKSPACE</div>

        <nav className="ws-nav">
          {items.map((item) => {
            const isActive = item.id === currentNav;
            return (
              <button
                key={item.id}
                type="button"
                className={`ws-nav__item ${isActive ? 'is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectNav?.(item.id)}
              >
                <Icon name={item.icon} size={18} />
                <span>{item.label}</span>
                {item.badge && <span className="ws-nav__badge">{item.badge}</span>}
              </button>
            );
          })}
        </nav>

        <div className="ws-sidebar__bottom">
          <div className="ws-support-box">
            <strong>We’re here to help</strong>
            <p>Questions about your appointment? Your clinic can help.</p>
            <button
              type="button"
              className="ws-support-box__link"
              onClick={() => setHelpOpen(true)}
            >
              Contact clinic →
            </button>
          </div>

          <button type="button" className="ws-nav__item ws-signout-btn" onClick={signOut}>
            <Icon name="signOut" size={18} />
            <span>Sign out</span>
          </button>

          <div className="ws-user-row">
            <span className="ws-avatar">{activeUser.initials}</span>
            <div>
              <strong>{activeUser.fullName}</strong>
              <span>{activeUser.roleLabel}</span>
            </div>
          </div>
        </div>
      </aside>

      <div className="ws-main-column">
        <header className="ws-topbar">
          <div className="ws-breadcrumb">
            <Icon name="shield" size={17} />
            <span>
              {role === 'patient' ? 'Your patient workspace' : activeUser.clinicName}
            </span>
            <span className="ws-breadcrumb__sep" aria-hidden="true">
              /
            </span>
            <strong>{activeUser.roleLabel}</strong>
          </div>

          <div className="ws-topbar__actions">
            <span className="ws-topbar__date">Tuesday, 24 November 2026</span>
            <button
              type="button"
              className="ws-icon-btn"
              aria-label="Notifications"
              onClick={() => setNotificationsOpen(true)}
            >
              <Icon name="bell" size={17} />
            </button>
            <span className="ws-avatar ws-avatar--teal" aria-hidden="true">
              {activeUser.initials}
            </span>
          </div>
        </header>

        <main id="workspace-main" className="ws-content">
          {children}
        </main>
      </div>

      <ModalDialog
        open={helpOpen}
        eyebrow="CLINIC SUPPORT"
        title="Central Community Clinic"
        onClose={() => setHelpOpen(false)}
      >
        <p>
          For urgent appointment changes or account queries, contact the clinic reception desk
          during weekday clinic hours (08:00 – 16:30).
        </p>
        <div className="auth-modal-note">
          <strong>Frontend preview:</strong> Clinic phone numbers and email addresses are sample
          placeholders until confirmed with the client.
        </div>
      </ModalDialog>

      <ModalDialog
        open={notificationsOpen}
        eyebrow="REMINDERS & UPDATES"
        title="Notifications preview"
        onClose={() => setNotificationsOpen(false)}
      >
        <p>
          Appointment reminders (SMS or email preference) and request updates will appear here once
          connected to the backend service.
        </p>
      </ModalDialog>
    </div>
  );
}
