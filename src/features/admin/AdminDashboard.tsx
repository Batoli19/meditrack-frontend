import { BentoDashboard, type RoleBentoConfig } from '../../components/BentoDashboard';

const ADMIN_CONFIG: RoleBentoConfig = {
  role: 'admin',
  topTabs: [
    { id: 'dashboard', label: 'Dashboard', icon: 'calendar' },
    { id: 'employees', label: 'Employees', icon: 'users' },
    { id: 'reports', label: 'Reports', icon: 'flag' },
  ],
  primaryActionLabel: 'Add Employee',
  primaryModalTitle: 'Create Staff Account',
  primaryItemFieldLabel: 'Role assignment or leave window',
  teamCountLabel: '8+',
  timelineTitle: 'Planned Absences',
  peopleColumnLabel: 'Employees',
  rows: [
    {
      id: 'ad-1',
      name: 'Dr. Kabelo Dube',
      subtitle: 'Senior Clinician',
      persona: 'ethan',
      bars: [
        {
          id: 'a-1',
          label: 'Vacation',
          statusLabel: 'Approved',
          variant: 'green',
          icon: 'palm',
          startCol: 14,
          endCol: 17,
        },
      ],
    },
    {
      id: 'ad-2',
      name: 'Sarah Molefe',
      subtitle: 'Lead Receptionist',
      persona: 'liam',
      bars: [
        {
          id: 'a-2',
          label: 'Paid Leave',
          statusLabel: 'Approved',
          variant: 'purple',
          icon: 'arrowRight',
          startCol: 2,
          endCol: 6,
        },
      ],
    },
    {
      id: 'ad-3',
      name: 'Dr. Thabo Molefe',
      subtitle: 'Resident Clinician',
      persona: 'noah',
      bars: [
        {
          id: 'a-3',
          label: 'Sick Leave',
          statusLabel: 'Pending',
          variant: 'sky',
          icon: 'heart',
          startCol: 8,
          endCol: 12,
          details: 'Temporary account rota pause — click Approve to confirm.',
        },
      ],
    },
    {
      id: 'ad-4',
      name: 'Dr. Lerato Moagi',
      subtitle: 'Family Clinician',
      persona: 'ava',
      bars: [
        {
          id: 'a-4',
          label: 'Vacation',
          statusLabel: 'Approved',
          variant: 'green',
          icon: 'palm',
          startCol: 1,
          endCol: 5,
        },
      ],
    },
    {
      id: 'ad-5',
      name: 'Neo Phiri',
      subtitle: 'Clinic Manager',
      persona: 'mia',
      bars: [
        {
          id: 'a-5',
          label: 'Paid Leave',
          statusLabel: 'Approved',
          variant: 'purple',
          icon: 'arrowRight',
          startCol: 14,
          endCol: 17,
        },
      ],
    },
  ],
  eventsTitle: 'Future Events',
  events: [
    {
      id: 'aev-1',
      title: 'RBAC & Privacy Security Review',
      description: 'Verify role boundaries across reception, clinician and admin',
      timeRange: '14:00 - 15:00',
      dateLabel: 'December, 5',
      badge: 'In 15 min',
      extraCount: '8+',
      featured: true,
    },
    {
      id: 'aev-2',
      title: 'Clinic Staff Portal Training',
      description: 'A practical session focused on modern clinic scheduling workflows',
      timeRange: '14:00 - 15:00',
      dateLabel: 'December, 5',
      extraCount: '12+',
    },
  ],
  peekEvent: {
    title: 'Data Protection & Lockout Audit',
    subtitle: 'Review 5-attempt lockout rules and session expiry settings',
  },
  quadTitle: 'Onboarding',
  quadItems: [
    {
      id: 'aq-1',
      name: 'Dr. Amara Ndlovu',
      subtitle: 'Clinician Account',
      persona: 'sophia',
      done: 5,
      total: 10,
      unitLabel: 'tasks done',
    },
    {
      id: 'aq-2',
      name: 'Tumelo Kgosi',
      subtitle: 'Reception Desk',
      persona: 'lucas',
      done: 5,
      total: 10,
      unitLabel: 'tasks done',
    },
    {
      id: 'aq-3',
      name: 'Boitumelo Tau',
      subtitle: 'Triage Nurse',
      persona: 'mason',
      done: 5,
      total: 10,
      unitLabel: 'tasks done',
    },
    {
      id: 'aq-4',
      name: 'Kabelo Rasebotsa',
      subtitle: 'Records Support',
      persona: 'justin',
      done: 5,
      total: 10,
      unitLabel: 'tasks done',
    },
  ],
  quickActions: [
    { id: 'primary', label: 'Create a profile', icon: 'userPlus' },
    { id: 'reports', label: 'Get reports', icon: 'flag', targetTab: 'reports' },
    { id: 'employees', label: 'Manage users', icon: 'users', targetTab: 'employees' },
  ],
  reportSummary: [
    { metric: 'Active Staff Accounts', value: '12', note: 'Each assigned one verified clinic role' },
    { metric: 'Active Clinicians', value: '04', note: 'Authorised for clinical records access' },
    { metric: 'Access Roles', value: '04', note: 'Reception · Clinician · Manager · Admin' },
  ],
};

export function AdminDashboard() {
  return <BentoDashboard config={ADMIN_CONFIG} />;
}
