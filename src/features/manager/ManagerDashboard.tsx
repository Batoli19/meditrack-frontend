import { BentoDashboard, type RoleBentoConfig } from '../../components/BentoDashboard';

const MANAGER_CONFIG: RoleBentoConfig = {
  role: 'manager',
  topTabs: [
    { id: 'dashboard', label: 'Dashboard', icon: 'calendar' },
    { id: 'employees', label: 'Departments', icon: 'users' },
    { id: 'reports', label: 'Reports', icon: 'flag' },
  ],
  primaryActionLabel: 'Add Schedule Block',
  primaryModalTitle: 'Add Clinic Capacity Block',
  primaryItemFieldLabel: 'Shift or Leave Label',
  teamCountLabel: '12+',
  timelineTitle: 'Planned Absences & Shifts',
  peopleColumnLabel: 'Clinic Leads',
  rows: [
    {
      id: 'mg-1',
      name: 'Dr. Kabelo Dube',
      subtitle: 'General Care Lead',
      persona: 'ethan',
      bars: [
        {
          id: 'm-1',
          label: 'Annual Leave',
          statusLabel: 'Approved',
          variant: 'green',
          icon: 'palm',
          startCol: 14,
          endCol: 17,
          details: 'Rota updated so reception cannot book overlapping slots.',
        },
      ],
    },
    {
      id: 'mg-2',
      name: 'Dr. Lerato Moagi',
      subtitle: 'Outpatient Lead',
      persona: 'liam',
      bars: [
        {
          id: 'm-2',
          label: 'Conference Leave',
          statusLabel: 'Approved',
          variant: 'purple',
          icon: 'arrowRight',
          startCol: 2,
          endCol: 6,
        },
      ],
    },
    {
      id: 'mg-3',
      name: 'Dr. Thabo Molefe',
      subtitle: 'Specialist Services',
      persona: 'noah',
      bars: [
        {
          id: 'm-3',
          label: 'Sick Leave',
          statusLabel: 'Pending',
          variant: 'sky',
          icon: 'heart',
          startCol: 8,
          endCol: 12,
          details: 'Reassign affected bookings with reception before confirming.',
        },
      ],
    },
    {
      id: 'mg-4',
      name: 'Dr. Amara Ndlovu',
      subtitle: 'Community Health',
      persona: 'ava',
      bars: [
        {
          id: 'm-4',
          label: 'Clinic Rotation',
          statusLabel: 'Approved',
          variant: 'green',
          icon: 'palm',
          startCol: 1,
          endCol: 5,
        },
      ],
    },
    {
      id: 'mg-5',
      name: 'Sarah Molefe',
      subtitle: 'Reception Lead',
      persona: 'mia',
      bars: [
        {
          id: 'm-5',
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
  eventsTitle: 'Clinic Reviews',
  events: [
    {
      id: 'mev-1',
      title: 'Weekly Capacity & Attendance Review',
      description: 'Aggregate slot utilisation (74%) & no-show reduction review',
      timeRange: '14:00 - 15:00',
      dateLabel: 'December, 5',
      badge: 'In 15 min',
      extraCount: '8+',
      featured: true,
    },
    {
      id: 'mev-2',
      title: 'North & Central Clinic Rota Sync',
      description: 'Align clinician working hours, breaks and leave templates',
      timeRange: '15:30 - 16:30',
      dateLabel: 'December, 5',
      extraCount: '6+',
    },
  ],
  peekEvent: {
    title: 'Monthly Service Quality Audit',
    subtitle: 'Aggregate operational metrics only — patient clinical notes excluded',
  },
  quadTitle: 'Unit Utilisation',
  quadItems: [
    {
      id: 'mq-1',
      name: 'General Care',
      subtitle: 'Central Clinic',
      persona: 'sophia',
      done: 8,
      total: 10,
      unitLabel: 'slots filled',
    },
    {
      id: 'mq-2',
      name: 'Pediatrics',
      subtitle: 'Central Clinic',
      persona: 'lucas',
      done: 7,
      total: 10,
      unitLabel: 'slots filled',
    },
    {
      id: 'mq-3',
      name: 'Specialist Unit',
      subtitle: 'North Clinic',
      persona: 'mason',
      done: 6,
      total: 10,
      unitLabel: 'slots filled',
    },
    {
      id: 'mq-4',
      name: 'Follow-up Desk',
      subtitle: 'Reception Team',
      persona: 'justin',
      done: 9,
      total: 10,
      unitLabel: 'completed',
    },
  ],
  quickActions: [
    { id: 'primary', label: 'Add rota block', icon: 'userPlus' },
    { id: 'reports', label: 'Get reports', icon: 'flag', targetTab: 'reports' },
    { id: 'employees', label: 'Manage units', icon: 'users', targetTab: 'employees' },
  ],
  reportSummary: [
    { metric: 'Appointments Booked', value: '240', note: 'Aggregate monthly clinic volume' },
    { metric: 'Attendance Rate', value: '86%', note: '206 attended · 18 no-shows · 16 cancelled' },
    { metric: 'Slot Utilisation', value: '74%', note: 'Patient names and diagnoses excluded' },
  ],
};

export function ManagerDashboard() {
  return <BentoDashboard config={MANAGER_CONFIG} />;
}
