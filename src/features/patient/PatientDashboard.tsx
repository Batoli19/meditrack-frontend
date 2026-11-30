import { BentoDashboard, type RoleBentoConfig } from '../../components/BentoDashboard';

const PATIENT_CONFIG: RoleBentoConfig = {
  role: 'patient',
  topTabs: [
    { id: 'dashboard', label: 'Dashboard', icon: 'calendar' },
    { id: 'visits', label: 'Appointments', icon: 'users' },
    { id: 'reminders', label: 'Reminders', icon: 'flag' },
  ],
  primaryActionLabel: 'Book Appointment',
  primaryModalTitle: 'Request an Appointment',
  primaryItemFieldLabel: 'Consultation or visit reason',
  teamCountLabel: '4+',
  timelineTitle: 'Planned Visits & Care',
  peopleColumnLabel: 'Care Team',
  rows: [
    {
      id: 'dr-dube',
      name: 'Dr. Kabelo Dube',
      subtitle: 'General Practitioner',
      persona: 'ethan',
      bars: [
        {
          id: 'p-1',
          label: 'Annual Checkup',
          statusLabel: 'Confirmed',
          variant: 'green',
          icon: 'check',
          startCol: 14,
          endCol: 17,
          details: 'Central Community Clinic · Room 04 · Bring identity card.',
        },
      ],
    },
    {
      id: 'dr-moagi',
      name: 'Dr. Lerato Moagi',
      subtitle: 'Family Care Lead',
      persona: 'liam',
      bars: [
        {
          id: 'p-2',
          label: 'General Consultation',
          statusLabel: 'Confirmed',
          variant: 'purple',
          icon: 'arrowRight',
          startCol: 2,
          endCol: 6,
          details: 'Confirmed 30-minute consultation slot.',
        },
      ],
    },
    {
      id: 'dr-molefe',
      name: 'Dr. Thabo Molefe',
      subtitle: 'Specialist Clinic',
      persona: 'noah',
      bars: [
        {
          id: 'p-3',
          label: 'Specialist Request',
          statusLabel: 'Pending',
          variant: 'sky',
          icon: 'heart',
          startCol: 8,
          endCol: 12,
          details: 'Awaiting reception verification of specialist availability.',
        },
      ],
    },
    {
      id: 'nurse-ava',
      name: 'Boitumelo Tau',
      subtitle: 'Triage & Wellness',
      persona: 'ava',
      bars: [
        {
          id: 'p-4',
          label: 'Wellness Screening',
          statusLabel: 'Confirmed',
          variant: 'green',
          icon: 'palm',
          startCol: 1,
          endCol: 5,
        },
      ],
    },
    {
      id: 'sarah-rec',
      name: 'Sarah Molefe',
      subtitle: 'Patient Coordination',
      persona: 'mia',
      bars: [
        {
          id: 'p-5',
          label: 'Follow-up Booking',
          statusLabel: 'Confirmed',
          variant: 'purple',
          icon: 'arrowRight',
          startCol: 14,
          endCol: 17,
        },
      ],
    },
  ],
  eventsTitle: 'Upcoming Visits',
  events: [
    {
      id: 'ev-1',
      title: 'General Consultation',
      description: 'Central Community Clinic · Dr. Kabelo Dube',
      timeRange: '10:00 - 10:30',
      dateLabel: 'December, 5',
      badge: 'In 15 min',
      extraCount: '2+',
      featured: true,
    },
    {
      id: 'ev-2',
      title: 'Follow-up Blood Pressure Review',
      description: 'Routine review scheduled with your community care nurse',
      timeRange: '14:00 - 14:30',
      dateLabel: 'December, 9',
      extraCount: '3+',
    },
  ],
  peekEvent: {
    title: 'Community Wellness Screening',
    subtitle: 'Preventive checkup and reminder preferences review',
  },
  quadTitle: 'Care Checklist',
  quadItems: [
    {
      id: 'q-1',
      name: 'Dr. Kabelo Dube',
      subtitle: 'Primary Clinician',
      persona: 'sophia',
      done: 2,
      total: 3,
      unitLabel: 'steps done',
    },
    {
      id: 'q-2',
      name: 'Sarah Molefe',
      subtitle: 'Reception Desk',
      persona: 'lucas',
      done: 3,
      total: 3,
      unitLabel: 'verified',
    },
    {
      id: 'q-3',
      name: 'Dr. Thabo Molefe',
      subtitle: 'Specialist Referral',
      persona: 'mason',
      done: 1,
      total: 3,
      unitLabel: 'pending',
    },
    {
      id: 'q-4',
      name: 'SMS & Email Alerts',
      subtitle: 'Reminder Channel',
      persona: 'justin',
      done: 2,
      total: 2,
      unitLabel: 'active',
    },
  ],
  quickActions: [
    { id: 'primary', label: 'Book a visit', icon: 'userPlus' },
    { id: 'reminders', label: 'Reminders', icon: 'flag', targetTab: 'reminders' },
    { id: 'visits', label: 'My visits', icon: 'users', targetTab: 'visits' },
  ],
  reportSummary: [
    { metric: 'Confirmed Visits', value: '03', note: 'Scheduled at Central Community Clinic' },
    { metric: 'Pending Requests', value: '01', note: 'Reception checking clinician availability' },
    { metric: 'Reminder Channel', value: 'Email', note: 'Simulated reminder notifications enabled' },
  ],
};

export function PatientDashboard() {
  return <BentoDashboard config={PATIENT_CONFIG} />;
}
