import { useState, type ReactNode } from 'react';
import { BentoRailMark } from './BrandLogo';
import { Icon, type IconName } from './Icons';
import { ModalDialog } from './ModalDialog';
import { PersonAvatar, type AvatarPersona } from './PersonAvatar';
import { useAuth } from '../features/auth/AuthContext';
import { DEMO_USERS, type UserRole } from '../features/auth/authTypes';

export interface TopPillTab {
  id: string;
  label: string;
  icon: IconName;
}

interface WorkspaceShellProps {
  role: UserRole;
  topTabs: TopPillTab[];
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  primaryActionLabel: string;
  onPrimaryAction: () => void;
  teamCountLabel?: string;
  searchPlaceholder?: string;
  onSearchQuery?: (query: string) => void;
  children: ReactNode;
}

const ROLE_AVATARS: Record<UserRole, AvatarPersona> = {
  patient: 'ava',
  reception: 'emily',
  clinician: 'ethan',
  manager: 'sophia',
  admin: 'liam',
};

const ALL_ROLES: UserRole[] = ['patient', 'reception', 'clinician', 'manager', 'admin'];

const RAIL_ITEMS: Array<{ id: string; label: string; icon: IconName }> = [
  { id: 'dashboard', label: 'Dashboard overview', icon: 'home' },
  { id: 'Directory', label: 'Schedule & people', icon: 'users' },
  { id: 'requests', label: 'Requests & tasks', icon: 'fileCheck' },
  { id: 'reports', label: 'Activity & reports', icon: 'chart' },
  { id: 'assistant', label: 'Smart clinic actions', icon: 'sparkles' },
];

export function WorkspaceShell({
  role,
  topTabs,
  activeTab,
  onSelectTab,
  primaryActionLabel,
  onPrimaryAction,
  teamCountLabel = '8+',
  searchPlaceholder = 'Search patients, clinicians or appointments...',
  onSearchQuery,
  children,
}: WorkspaceShellProps) {
  const { user, switchRolePreview, signOut } = useAuth();
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');

  const activeUser = user && user.role === role ? user : DEMO_USERS[role];

  function handleRailClick(railId: string) {
    if (railId === 'dashboard') {
      onSelectTab(topTabs[0]?.id ?? 'dashboard');
    } else if (railId === 'Directory' && topTabs[1]) {
      onSelectTab(topTabs[1].id);
    } else if ((railId === 'reports' || railId === 'requests') && topTabs[2]) {
      onSelectTab(topTabs[2].id);
    } else {
      onSelectTab(topTabs[0]?.id ?? 'dashboard');
      const assistantEl = document.getElementById('clinic-assistant-input');
      assistantEl?.focus();
    }
  }

  return (
    <div className="bento-outer">
      <a href="#workspace-main" className="skip-link">
        Skip to dashboard content
      </a>

      <div className="bento-frame">
        {/* Slim Left Vertical Icon Rail matching Image 1 */}
        <aside className="bento-rail" aria-label="Workspace quick rail">
          <button
            type="button"
            className="bento-rail__logo-btn"
            onClick={() => onSelectTab(topTabs[0]?.id ?? 'dashboard')}
            title="MediClinicTrack Dashboard"
          >
            <BentoRailMark />
          </button>

          <nav className="bento-rail__nav" aria-label="Primary rail">
            {RAIL_ITEMS.map((item, idx) => {
              const mappedTab =
                idx === 0
                  ? topTabs[0]?.id
                  : idx === 1
                    ? topTabs[1]?.id
                    : idx === 2 || idx === 3
                      ? topTabs[2]?.id
                      : '__assistant';
              const isActive = idx === 0 ? activeTab === topTabs[0]?.id : activeTab === mappedTab;

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`bento-rail__btn ${isActive ? 'is-active' : ''}`}
                  aria-label={item.label}
                  title={item.label}
                  onClick={() => handleRailClick(item.id)}
                >
                  <Icon name={item.icon} size={18} />
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            className="bento-rail__btn bento-rail__settings"
            aria-label="Workspace role & account settings"
            title="Switch role or sign out"
            onClick={() => setAccountModalOpen(true)}
          >
            <Icon name="settings" size={18} />
          </button>
        </aside>

        {/* Main Column: Floating Pill Topbar + Bento Canvas */}
        <div className="bento-main-col">
          <header className="bento-topbar">
            <div className="bento-topbar__left">
              <nav className="bento-pill-tabs" aria-label="Workspace sections">
                {topTabs.map((tab) => {
                  const isCurrent = tab.id === activeTab;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      className={`bento-pill-tab ${isCurrent ? 'is-active' : ''}`}
                      aria-current={isCurrent ? 'page' : undefined}
                      onClick={() => onSelectTab(tab.id)}
                    >
                      <Icon name={tab.icon} size={15} />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </nav>

              <button
                type="button"
                className="bento-circle-btn"
                aria-label="Search clinic workspace"
                title="Search"
                onClick={() => setSearchOpen(true)}
              >
                <Icon name="search" size={15} />
              </button>
            </div>

            <div className="bento-topbar__right">
              <div className="bento-avatar-stack" title="Active clinic care team">
                <PersonAvatar persona="ethan" name="Dr. Kabelo Dube" size={32} />
                <PersonAvatar persona="sophia" name="Dr. Lerato Moagi" size={32} />
                <PersonAvatar persona="lucas" name="Dr. Thabo Molefe" size={32} />
                <span className="bento-avatar-stack__more">{teamCountLabel}</span>
              </div>

              <button
                type="button"
                className="bento-add-pill"
                onClick={onPrimaryAction}
              >
                <Icon name="plus" size={14} />
                <span>{primaryActionLabel}</span>
              </button>

              <button
                type="button"
                className="bento-profile-trigger"
                aria-label={`${activeUser.fullName} (${activeUser.roleLabel}) — account & role menu`}
                title={`${activeUser.fullName} · ${activeUser.roleLabel} (click to switch role or sign out)`}
                onClick={() => setAccountModalOpen(true)}
              >
                <PersonAvatar
                  persona={ROLE_AVATARS[role]}
                  name={activeUser.fullName}
                  size={36}
                />
              </button>

              <button
                type="button"
                className="bento-circle-btn"
                aria-label="Notifications"
                title="Notifications"
                onClick={() => setNotificationsOpen(true)}
              >
                <Icon name="bell" size={16} />
              </button>
            </div>
          </header>

          <main id="workspace-main" className="bento-canvas">
            {children}
          </main>
        </div>
      </div>

      {/* Quick Search Modal */}
      <ModalDialog
        open={searchOpen}
        eyebrow="QUICK CLINIC SEARCH"
        title="Find schedule items or records"
        onClose={() => setSearchOpen(false)}
      >
        <div className="bento-modal-search">
          <input
            type="search"
            placeholder={searchPlaceholder}
            value={searchText}
            onChange={(e) => {
              setSearchText(e.target.value);
              onSearchQuery?.(e.target.value);
            }}
          />
          <p className="bento-modal-hint">
            Type a name or consultation type to filter the current dashboard view in browser memory.
          </p>
        </div>
      </ModalDialog>

      {/* Notifications Modal */}
      <ModalDialog
        open={notificationsOpen}
        eyebrow="CLINIC REMINDERS"
        title="Recent Updates"
        onClose={() => setNotificationsOpen(false)}
      >
        <p>
          <strong>Appointment reminder preference:</strong> SMS & Email reminders are enabled in
          preview mode for Central Community Clinic.
        </p>
        <div className="auth-modal-note">
          <strong>Role boundary ({activeUser.roleLabel}):</strong>{' '}
          {role === 'clinician'
            ? 'You have authorised clinician access to consultation summaries and follow-ups.'
            : 'Confidential medical history and diagnoses remain restricted to authorised clinicians.'}
        </div>
      </ModalDialog>

      {/* Account, Role Switcher & Sign Out Modal */}
      <ModalDialog
        open={accountModalOpen}
        eyebrow="WORKSPACE & SESSION"
        title={`${activeUser.fullName} · ${activeUser.roleLabel}`}
        onClose={() => setAccountModalOpen(false)}
      >
        <p>
          Signed into <strong>{activeUser.clinicName}</strong> ({activeUser.identifier}) in
          frontend preview mode.
        </p>

        <div className="bento-role-switcher">
          <span className="bento-role-switcher__label">Switch dashboard role preview:</span>
          <div className="bento-role-switcher__pills">
            {ALL_ROLES.map((r) => (
              <button
                key={r}
                type="button"
                className={`bento-role-pill ${r === role ? 'is-active' : ''}`}
                onClick={() => {
                  setAccountModalOpen(false);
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
          className="bento-signout-action"
          onClick={() => {
            setAccountModalOpen(false);
            signOut();
          }}
        >
          <Icon name="signOut" size={16} />
          <span>Sign out to Login</span>
        </button>
      </ModalDialog>
    </div>
  );
}
