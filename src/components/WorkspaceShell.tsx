import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  Calendar,
  CalendarClock,
  CalendarPlus,
  ChevronRight,
  ClipboardCheck,
  Clock,
  FileText,
  HelpCircle,
  Inbox,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PhoneCall,
  Search,
  Settings,
  Shield,
  UserCheck,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { ModalDialog } from './ModalDialog';
import { MediTrackEmblem, MediTrackLogo } from './BrandLogo';
import { useRouter } from './router';
import { useAuth } from '../features/auth/AuthContext';
import { DEMO_USERS, type UserRole } from '../features/auth/authTypes';

export interface RoleNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
}

/* Streamlined, minimal navigation per persona */
export const ROLE_NAV_ITEMS: Record<UserRole, RoleNavItem[]> = {
  reception: [
    { id: 'schedule', label: 'Calendar & Booking', icon: Calendar },
    { id: 'appointments', label: 'Appointments', icon: Clock },
    { id: 'requests', label: 'Pending Requests', icon: Inbox },
    { id: 'patients', label: 'Patients', icon: Users },
    { id: 'contacted', label: 'People Contacted', icon: PhoneCall },
    { id: 'emails', label: 'Emails Sent', icon: Mail },
    { id: 'followups', label: 'Follow-Ups', icon: ClipboardCheck },
  ],
  clinician: [
    { id: 'schedule', label: 'My Schedule', icon: Calendar },
    { id: 'cases', label: 'Patient Cases', icon: FileText },
  ],
  patient: [
    { id: 'my-overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'book', label: 'Book Visit', icon: CalendarPlus },
    { id: 'profile', label: 'Profile & Alerts', icon: UserCheck },
  ],
  manager: [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'roster', label: 'Clinician Roster', icon: CalendarClock },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
  ],
  admin: [
    { id: 'staff', label: 'Staff Accounts', icon: Users },
    { id: 'security', label: 'Access Control', icon: Shield },
  ],
};

const ROLE_SUBTITLES: Record<UserRole, string> = {
  reception: 'Front Desk Scheduling',
  clinician: 'Clinician Schedule & Cases',
  patient: 'Personal Health Portal',
  manager: 'Practice Overview & Reports',
  admin: 'Account & Role Governance',
};

const ALL_ROLES: UserRole[] = ['reception', 'clinician', 'patient', 'manager', 'admin'];

interface WorkspaceShellProps {
  role: UserRole;
  activeView: string;
  onSelectView: (viewId: string) => void;
  searchValue?: string;
  onSearchChange?: (q: string) => void;
  searchPlaceholder?: string;
  pendingCount?: number;
  glassTheme?: boolean;
  notificationTitle?: string;
  notificationContent?: ReactNode;
  children: ReactNode;
}

export function WorkspaceShell({
  role,
  activeView,
  onSelectView,
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Search schedule, patient, or clinician...',
  pendingCount = 0,
  glassTheme = false,
  notificationTitle = 'Clinic Activity',
  notificationContent,
  children,
}: WorkspaceShellProps) {
  const { user, switchRolePreview, signOut } = useAuth();
  const { navigate, goBack } = useRouter();
  // Normal expanded sidebar on every page by default (collapsible if desired)
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const viewHistoryRef = useRef<string[]>([activeView]);

  useEffect(() => {
    const history = viewHistoryRef.current;
    if (history[history.length - 1] !== activeView) {
      history.push(activeView);
    }
  }, [activeView]);

  const activeUser = user && user.role === role ? user : DEMO_USERS[role];
  const navItems = ROLE_NAV_ITEMS[role];

  function handleNav(id: string) {
    onSelectView(id);
    setMobileMenuOpen(false);
  }

  function handleBack() {
    const history = viewHistoryRef.current;
    if (history.length > 1) {
      history.pop();
      const prevView = history[history.length - 1];
      if (prevView) {
        onSelectView(prevView);
        return;
      }
    }
    goBack('/');
  }

  return (
    <div className={`mc2-app ${sidebarExpanded ? 'is-expanded' : ''} ${glassTheme ? 'is-glass' : ''} ${role === 'patient' ? 'is-patient' : ''}`}>
      <a href="#mc2-main" className="skip-link">
        Skip to main content
      </a>

      {mobileMenuOpen && (
        <div
          className="mc2-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Slim, Clean Left Sidebar — Logo Only (No clinic name card, no MediClinicTrack text) */}
      <aside
        className={`mc2-sidebar ${sidebarExpanded ? 'is-expanded' : ''} ${
          mobileMenuOpen ? 'is-mobile-open' : ''
        }`}
        aria-label={`${activeUser.roleLabel} navigation`}
      >
        <div className="mc2-sidebar__top">
          {sidebarExpanded ? (
            <button
              type="button"
              className="mc2-brand-btn"
              aria-label="MediTrack Home"
              title="Back to MediTrack Home"
              onClick={() => navigate('/')}
            >
              <MediTrackLogo variant="dark" iconSize={24} fontSize="1.06rem" />
            </button>
          ) : (
            <button
              type="button"
              className="mc2-logo-mark"
              aria-label="MediTrack Home"
              title="Back to MediTrack Home"
              onClick={() => navigate('/')}
            >
              <MediTrackEmblem size={22} color="#ffffff" />
            </button>
          )}

          <button
            type="button"
            className="mc2-collapse-btn"
            aria-label={sidebarExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
            title={sidebarExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
            onClick={() => setSidebarExpanded((v) => !v)}
          >
            {sidebarExpanded ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
          </button>

          <button
            type="button"
            className="mc2-mobile-close"
            aria-label="Close navigation"
            onClick={() => setMobileMenuOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="mc2-nav" aria-label="Primary sections">
          {navItems.map((item) => {
            const IconComp = item.icon;
            const isActive = item.id === activeView;
            return (
              <button
                key={item.id}
                type="button"
                className={`mc2-nav-btn ${isActive ? 'is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                title={item.label}
                onClick={() => handleNav(item.id)}
              >
                <IconComp size={18} strokeWidth={isActive ? 2.2 : 1.85} />
                <span className="mc2-nav-btn__label">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mc2-sidebar__bottom">
          <button
            type="button"
            className="mc2-nav-btn"
            title={role === 'patient' ? 'Account settings' : 'Settings & Switch Persona'}
            onClick={() => setSettingsOpen(true)}
          >
            <Settings size={18} strokeWidth={1.85} />
            <span className="mc2-nav-btn__label">Settings</span>
          </button>

          <button
            type="button"
            className="mc2-nav-btn"
            title="Help Center"
            onClick={() => setHelpOpen(true)}
          >
            <HelpCircle size={18} strokeWidth={1.85} />
            <span className="mc2-nav-btn__label">Help Center</span>
          </button>

          <button
            type="button"
            className="mc2-nav-btn mc2-nav-btn--logout"
            title="Log out"
            onClick={signOut}
          >
            <LogOut size={18} strokeWidth={1.85} />
            <span className="mc2-nav-btn__label">Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="mc2-main-col">
        {/* Ultra-Minimal Topbar: Search on Left, ONLY Bell + Initials Circle on Right */}
        <header className="mc2-topbar">
          <div className="mc2-topbar__left">
            <button
              type="button"
              className="mc2-burger"
              aria-label="Open navigation"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu size={18} />
            </button>

            <button
              type="button"
              className="mc2-back-btn"
              aria-label="Go back"
              title="Back"
              onClick={handleBack}
            >
              <ArrowLeft size={15} strokeWidth={2} />
              <span>Back</span>
            </button>

            <div className="mc2-search">
              <Search size={15} className="mc2-search__icon" />
              <input
                type="search"
                value={searchValue}
                onChange={(e) => onSearchChange?.(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
              />
            </div>
          </div>

          <div className="mc2-topbar__right">
            <button
              type="button"
              className="mc2-icon-circle"
              aria-label="Notifications"
              title="Notifications"
              onClick={() => setNotifOpen(true)}
            >
              <Bell size={17} strokeWidth={1.9} />
              {pendingCount > 0 && <span className="mc2-notif-dot" />}
            </button>

            <button
              type="button"
              className="mc2-initials-btn"
              aria-label={`${activeUser.initials} — ${role === 'patient' ? 'Account settings' : 'Settings & Switch Persona'}`}
              title={role === 'patient'
                ? `${activeUser.fullName} — Account settings`
                : `${activeUser.fullName} (${activeUser.roleLabel}) — click to switch persona or sign out`}
              onClick={() => setSettingsOpen(true)}
            >
              {activeUser.initials}
            </button>
          </div>
        </header>

        <main id="mc2-main" className="mc2-content">
          {children}
        </main>
      </div>

      {/* Patients manage their own account; staff retain the existing preview controls. */}
      <ModalDialog
        open={settingsOpen}
        eyebrow={role === 'patient' ? undefined : 'SETTINGS & PERSONA'}
        title={`${activeUser.fullName} (${activeUser.roleLabel})`}
        onClose={() => setSettingsOpen(false)}
      >
        {role === 'patient' ? (
          <>
            <button
              type="button"
              className="mc2-persona-row"
              onClick={() => {
                setSettingsOpen(false);
                handleNav('profile');
              }}
            >
              <UserCheck size={22} aria-hidden="true" />
              <div>
                <strong>Profile &amp; Alerts</strong>
              </div>
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </>
        ) : (
          <>
            <p>Switch between user roles to preview each tailored interface:</p>
            <div className="mc2-persona-list">
              {ALL_ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`mc2-persona-row ${r === role ? 'is-active' : ''}`}
                  onClick={() => {
                    setSettingsOpen(false);
                    switchRolePreview(r);
                  }}
                >
                  <span className="mc2-persona-row__badge">{DEMO_USERS[r].initials}</span>
                  <div>
                    <strong>{DEMO_USERS[r].roleLabel}</strong>
                    <span>{ROLE_SUBTITLES[r]}</span>
                  </div>
                  <ChevronRight size={15} />
                </button>
              ))}
            </div>
          </>
        )}

        <button
          type="button"
          className="mc2-signout-btn"
          onClick={() => {
            setSettingsOpen(false);
            signOut();
          }}
        >
          <LogOut size={15} />
          <span>Log out</span>
        </button>
      </ModalDialog>

      {/* Notifications Modal */}
      <ModalDialog
        open={notifOpen}
        eyebrow={role === 'patient' ? undefined : 'NOTIFICATIONS'}
        title={notificationTitle}
        className={role === 'patient' ? 'patient-notification-island' : undefined}
        footer={role === 'patient' ? null : undefined}
        onClose={() => setNotifOpen(false)}
      >
        {notificationContent ?? (
          <p>
            Signed in as <strong>{activeUser.roleLabel}</strong>.{' '}
            {pendingCount > 0
              ? `${pendingCount} pending appointment request${pendingCount === 1 ? '' : 's'} in the queue.`
              : 'All scheduled appointments are up to date.'}
          </p>
        )}
      </ModalDialog>

      {/* Help Modal */}
      <ModalDialog
        open={helpOpen}
        eyebrow={role === 'patient' ? undefined : 'HELP CENTER'}
        title={role === 'patient' ? 'Using your patient portal' : 'Schedule Shortcuts'}
        onClose={() => setHelpOpen(false)}
      >
        {role === 'patient' ? (
          <>
            <p>
              <strong>Book Visit:</strong> Choose your clinic, clinician, date and time,
              review the details, then confirm your request. Reception confirms the appointment.
            </p>
            <p>
              <strong>Overview:</strong> Find your upcoming visits and pending requests.
              Use Reschedule to change a visit's date or time, or cancel it.
            </p>
            <p>
              <strong>Profile &amp; Alerts:</strong> Update your contact details and choose
              dashboard or email reminders.
            </p>
          </>
        ) : (
          <>
            <p>
              <strong>Drag &amp; Drop:</strong> Drag any appointment block to another time
              slot or doctor column to reschedule immediately.
            </p>
            <p>
              <strong>Click Empty Slot:</strong> Click any open cell on the calendar to
              schedule a new appointment directly into that time.
            </p>
            <p>
              <strong>Click or Remove:</strong> Click a block to inspect details, update
              status, or remove it from the calendar.
            </p>
          </>
        )}
      </ModalDialog>
    </div>
  );
}
