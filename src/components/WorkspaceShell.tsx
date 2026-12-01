import { useState, type ReactNode } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  Calendar,
  CalendarPlus,
  ChevronDown,
  ClipboardCheck,
  Clock,
  FileText,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Search,
  Settings,
  Shield,
  Stethoscope,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { ClinicalAvatar, type PortraitSlot } from './ClinicalAvatar';
import { ModalDialog } from './ModalDialog';
import { useAuth } from '../features/auth/AuthContext';
import { DEMO_USERS, type UserRole } from '../features/auth/authTypes';

export interface RoleNavSection {
  heading: string;
  items: Array<{
    id: string;
    label: string;
    icon: LucideIcon;
    badge?: string;
  }>;
}

export const ROLE_NAVIGATION: Record<UserRole, RoleNavSection[]> = {
  clinician: [
    {
      heading: 'GENERAL',
      items: [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'schedule', label: 'My Schedule', icon: Calendar },
        { id: 'patients', label: 'My Patients', icon: Users },
      ],
    },
    {
      heading: 'CLINICAL CARE',
      items: [
        { id: 'consultations', label: 'Consultations', icon: Stethoscope },
        { id: 'followups', label: 'Follow-ups', icon: ClipboardCheck },
      ],
    },
  ],
  reception: [
    {
      heading: 'FRONT DESK',
      items: [
        { id: 'schedule', label: 'Schedule Desk', icon: Calendar },
        { id: 'appointments', label: 'Appointments', icon: Clock },
        { id: 'book', label: 'Book Visit', icon: CalendarPlus },
      ],
    },
    {
      heading: 'COORDINATION',
      items: [
        { id: 'patients', label: 'Patients', icon: Users },
        { id: 'doctors', label: 'Doctors Rota', icon: Stethoscope },
        { id: 'followups', label: 'Follow-up Calls', icon: ClipboardCheck },
      ],
    },
  ],
  manager: [
    {
      heading: 'MANAGEMENT',
      items: [
        { id: 'analytics', label: 'Overview', icon: LayoutDashboard },
        { id: 'departments', label: 'Departments', icon: Building2 },
        { id: 'reports', label: 'Reports', icon: BarChart3 },
      ],
    },
    {
      heading: 'OPERATIONS',
      items: [{ id: 'rota', label: 'Staff Coverage', icon: Calendar }],
    },
  ],
  patient: [
    {
      heading: 'MY HEALTH',
      items: [
        { id: 'my-overview', label: 'My Overview', icon: Activity },
        { id: 'book', label: 'Book Appointment', icon: CalendarPlus },
        { id: 'my-visits', label: 'Appointments', icon: Calendar },
        { id: 'my-followups', label: 'Care Reminders', icon: FileText },
      ],
    },
  ],
  admin: [
    {
      heading: 'ADMINISTRATION',
      items: [
        { id: 'staff', label: 'Staff Accounts', icon: Users },
        { id: 'facilities', label: 'Clinic Setup', icon: Building2 },
        { id: 'security', label: 'Access & Security', icon: Shield },
      ],
    },
  ],
};

const ROLE_PORTRAITS: Record<UserRole, PortraitSlot> = {
  clinician: 'q1',
  reception: 'q3',
  manager: 'q4',
  patient: 'q2',
  admin: 'hero',
};

const ROLE_SUBTITLES: Record<UserRole, string> = {
  clinician: 'Clinical Care Suite',
  reception: 'Front Desk & Triage',
  manager: 'Practice Operations',
  patient: 'Patient Self-Service',
  admin: 'System Governance',
};

const ALL_ROLES: UserRole[] = ['clinician', 'reception', 'manager', 'patient', 'admin'];

interface WorkspaceShellProps {
  role: UserRole;
  activeView: string;
  onSelectView: (viewId: string) => void;
  searchValue?: string;
  onSearchChange?: (q: string) => void;
  searchPlaceholder?: string;
  pendingBadgeCount?: number;
  children: ReactNode;
}

export function WorkspaceShell({
  role,
  activeView,
  onSelectView,
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Search appointments, doctors, or rooms...',
  pendingBadgeCount = 0,
  children,
}: WorkspaceShellProps) {
  const { user, switchRolePreview, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const activeUser = user && user.role === role ? user : DEMO_USERS[role];
  const sections = ROLE_NAVIGATION[role];

  function handleNavSelect(id: string) {
    onSelectView(id);
    setMobileMenuOpen(false);
  }

  return (
    <div className="hb-app">
      <a href="#hb-main-content" className="skip-link">
        Skip to workspace content
      </a>

      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          className="hb-sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar (Healthence Image 1 structure + Blue theme) */}
      <aside
        className={`hb-sidebar ${mobileMenuOpen ? 'is-open' : ''}`}
        aria-label={`${activeUser.roleLabel} navigation`}
      >
        <div className="hb-sidebar__brand-row">
          <button
            type="button"
            className="hb-brand-btn"
            onClick={() => handleNavSelect(sections[0].items[0].id)}
          >
            <span className="hb-brand-mark" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path
                  d="M7 7.5c2.2 2.2 2.2 6.8 0 9M11.5 5.5c3.2 3.4 3.2 9.6 0 13M16 8.5c1.8 1.9 1.8 5.1 0 7"
                  stroke="#ffffff"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span className="hb-brand-name">MediClinicTrack</span>
          </button>

          <button
            type="button"
            className="hb-mobile-close"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        {/* Facility / Persona Context Selector */}
        <button
          type="button"
          className="hb-facility-card"
          onClick={() => setRoleModalOpen(true)}
          title="Switch persona preview"
        >
          <span className="hb-facility-card__icon" aria-hidden="true">
            <Building2 size={17} />
          </span>
          <span className="hb-facility-card__text">
            <strong>Central Community</strong>
            <small>{ROLE_SUBTITLES[role]}</small>
          </span>
          <ChevronDown size={15} className="hb-facility-card__chevron" />
        </button>

        {/* Role-Specific Navigation Groups */}
        <div className="hb-sidebar__scroll">
          {sections.map((group) => (
            <div key={group.heading} className="hb-nav-group">
              <div className="hb-nav-group__title">{group.heading}</div>
              <nav className="hb-nav-list">
                {group.items.map((item) => {
                  const IconComp = item.icon;
                  const isActive = item.id === activeView;
                  const showCount =
                    (item.id === 'appointments' || item.id === 'schedule') &&
                    role === 'reception' &&
                    pendingBadgeCount > 0;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`hb-nav-item ${isActive ? 'is-active' : ''}`}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => handleNavSelect(item.id)}
                    >
                      <IconComp size={17} strokeWidth={isActive ? 2.2 : 1.85} />
                      <span>{item.label}</span>
                      {showCount && (
                        <span className="hb-nav-item__badge">{pendingBadgeCount}</span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        {/* Bottom Utility Links */}
        <div className="hb-sidebar__utility">
          <div className="hb-nav-group__title">UTILITY</div>
          <nav className="hb-nav-list">
            <button
              type="button"
              className="hb-nav-item"
              onClick={() => setRoleModalOpen(true)}
            >
              <Settings size={17} strokeWidth={1.85} />
              <span>Switch Persona</span>
            </button>
            <button
              type="button"
              className="hb-nav-item"
              onClick={() => setHelpOpen(true)}
            >
              <HelpCircle size={17} strokeWidth={1.85} />
              <span>Help Center</span>
            </button>
            <button
              type="button"
              className="hb-nav-item hb-nav-item--logout"
              onClick={signOut}
            >
              <LogOut size={17} strokeWidth={1.85} />
              <span>Log out</span>
            </button>
          </nav>
        </div>
      </aside>

      {/* Main Content Area on Subtle Blue-Grey Atmospheric Gradient */}
      <div className="hb-workspace">
        <header className="hb-topbar">
          <div className="hb-topbar__left">
            <button
              type="button"
              className="hb-burger-btn"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu size={19} />
            </button>

            <div className="hb-search-box">
              <Search size={15} className="hb-search-box__icon" />
              <input
                type="search"
                value={searchValue}
                onChange={(e) => onSearchChange?.(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
              />
              <span className="hb-search-box__kbd" aria-hidden="true">
                Ctrl F
              </span>
            </div>
          </div>

          <div className="hb-topbar__right">
            <button
              type="button"
              className="hb-persona-pill"
              onClick={() => setRoleModalOpen(true)}
              title="Click to preview another user role"
            >
              <span className="hb-persona-pill__dot" />
              <span>{activeUser.roleLabel} View</span>
            </button>

            <div className="hb-user-capsule">
              <button
                type="button"
                className="hb-capsule-icon"
                aria-label="Notifications"
                onClick={() => setNotifOpen(true)}
              >
                <Bell size={17} />
                {pendingBadgeCount > 0 && <span className="hb-capsule-icon__dot" />}
              </button>

              <button
                type="button"
                className="hb-capsule-icon"
                aria-label="Role & session switcher"
                onClick={() => setRoleModalOpen(true)}
              >
                <MessageSquare size={16} />
              </button>

              <button
                type="button"
                className="hb-profile-btn"
                onClick={() => setRoleModalOpen(true)}
              >
                <ClinicalAvatar
                  initials={activeUser.initials}
                  name={activeUser.fullName}
                  portrait={ROLE_PORTRAITS[role]}
                  size={34}
                />
                <span className="hb-profile-btn__meta">
                  <strong>{activeUser.fullName}</strong>
                  <small>{activeUser.identifier}</small>
                </span>
                <ChevronDown size={14} className="hb-profile-btn__chev" />
              </button>
            </div>
          </div>
        </header>

        <main id="hb-main-content" className="hb-main">
          {children}
        </main>
      </div>

      {/* Persona Switcher Modal (Demonstrates distinct role UIs clearly!) */}
      <ModalDialog
        open={roleModalOpen}
        eyebrow="ROLE-BASED ACCESS PREVIEW"
        title="Switch User Persona"
        onClose={() => setRoleModalOpen(false)}
      >
        <p>
          Each MediClinicTrack persona has its own dedicated navigation, dashboard layout, and data
          access boundary:
        </p>

        <div className="hb-persona-grid">
          {ALL_ROLES.map((r) => (
            <button
              key={r}
              type="button"
              className={`hb-persona-option ${r === role ? 'is-active' : ''}`}
              onClick={() => {
                setRoleModalOpen(false);
                switchRolePreview(r);
              }}
            >
              <ClinicalAvatar
                initials={DEMO_USERS[r].initials}
                portrait={ROLE_PORTRAITS[r]}
                size={36}
              />
              <div>
                <strong>
                  {DEMO_USERS[r].roleLabel} — {DEMO_USERS[r].fullName}
                </strong>
                <span>{ROLE_SUBTITLES[r]}</span>
              </div>
            </button>
          ))}
        </div>

        <button
          type="button"
          className="hb-logout-modal-btn"
          onClick={() => {
            setRoleModalOpen(false);
            signOut();
          }}
        >
          <LogOut size={15} />
          <span>Sign Out to Login Page</span>
        </button>
      </ModalDialog>

      {/* Notifications Modal */}
      <ModalDialog
        open={notifOpen}
        eyebrow="CLINIC UPDATES"
        title="Notifications & Access Scope"
        onClose={() => setNotifOpen(false)}
      >
        <p>
          Signed in as <strong>{activeUser.fullName}</strong> ({activeUser.roleLabel}).
        </p>
        <div className="auth-modal-note">
          {role === 'clinician' &&
            'Clinician scope: Full access to assigned patient consultation records, diagnoses, and follow-up plans.'}
          {role === 'reception' &&
            'Reception scope: Operational appointment scheduling, check-in, and approval queue. Diagnoses are hidden.'}
          {role === 'manager' &&
            'Practice Manager scope: Aggregate clinic utilisation, attendance analytics, and department coverage only.'}
          {role === 'patient' &&
            'Patient scope: Personal appointments, self-service booking, and reminder settings only.'}
          {role === 'admin' &&
            'Administrator scope: Staff account provisioning, role assignment, and security settings only.'}
        </div>
      </ModalDialog>

      {/* Help Center Modal */}
      <ModalDialog
        open={helpOpen}
        eyebrow="SUPPORT & PRIVACY"
        title="MediClinicTrack Help Center"
        onClose={() => setHelpOpen(false)}
      >
        <p>
          Double-booking protection prevents two active appointments from occupying the same
          clinician and time slot across online, phone, and walk-in bookings.
        </p>
        <p>
          Confidential medical history and diagnoses are strictly restricted to authorised
          clinicians.
        </p>
      </ModalDialog>
    </div>
  );
}
