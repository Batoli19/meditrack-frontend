import { BentoDashboard, type RoleBentoConfig } from '../../components/BentoDashboard';

const RECEPTION_CONFIG: RoleBentoConfig = {
  role: 'reception',
  topTabs: [
    { id: 'dashboard', label: 'Dashboard', icon: 'calendar' },
    { id: 'clinicians', label: 'Clinicians', icon: 'users' },
    { id: 'requests', label: 'Requests', icon: 'flag' },
  ],
  primaryActionLabel: 'Book Appointment',
  primaryModalTitle: 'Book for a Patient',
  primaryItemFieldLabel: 'Patient name & consultation type',
  teamCountLabel: '8+',
  timelineTitle: 'Clinic Schedule & Rota',
  peopleColumnLabel: 'Clinicians',
  rows: [
    {
      id: 'rec-1',
      name: 'Dr. Kabelo Dube',
      subtitle: 'General Practitioner',
      persona: 'ethan',
      bars: [
        {
          id: 'r-1',
          label: 'Outpatient Clinic',
          statusLabel: 'Confirmed',
          variant: 'green',
          icon: 'palm',
          startCol: 14,
          endCol: 17,
          details: 'Standard 30-minute consultation slots open.',
        },
      ],
    },
    {
      id: 'rec-2',
      name: 'Dr. Lerato Moagi',
      subtitle: 'Family Medicine',
      persona: 'liam',
      bars: [
        {
          id: 'r-2',
          label: 'Morning Consults',
          statusLabel: 'Approved',
          variant: 'purple',
          icon: 'arrowRight',
          startCol: 2,
          endCol: 6,
          details: '6 patients booked; zero double-booking conflicts.',
        },
      ],
    },
    {
      id: 'rec-3',
      name: 'Dr. Thabo Molefe',
      subtitle: 'Specialist Care',
      persona: 'noah',
      bars: [
        {
          id: 'r-3',
          label: 'Naledi M. · Request',
          statusLabel: 'Pending',
          variant: 'sky',
          icon: 'heart',
          startCol: 8,
          endCol: 12,
          details: 'Patient requested specialist visit — click Approve & Confirm after checking rota.',
        },
      ],
    },
    {
      id: 'rec-4',
      name: 'Dr. Amara Ndlovu',
      subtitle: 'Maternal & Child Care',
      persona: 'ava',
      bars: [
        {
          id: 'r-4',
          label: 'Checked-in Rota',
          statusLabel: 'Approved',
          variant: 'green',
          icon: 'palm',
          startCol: 1,
          endCol: 5,
        },
      ],
    },
    {
      id: 'rec-5',
      name: 'Nurse Keneilwe',
      subtitle: 'Triage & Follow-ups',
      persona: 'mia',
      bars: [
        {
          id: 'r-5',
          label: 'Walk-in Triage',
          statusLabel: 'Approved',
          variant: 'purple',
          icon: 'arrowRight',
          startCol: 14,
          endCol: 17,
        },
      ],
    },
  ],
  eventsTitle: 'Arrivals & Queue',
  events: [
    {
      id: 'rev-1',
      title: 'Naledi Mokoena · Check-in',
      description: 'General Consultation with Dr. Kabelo Dube (MC-001)',
      timeRange: '10:00 - 10:30',
      dateLabel: 'December, 5',
      badge: 'In 15 min',
      extraCount: '8+',
      featured: true,
    },
    {
      id: 'rev-2',
      title: 'Pending Booking Approvals',
      description: 'Verify clinician availability for online and phone requests',
      timeRange: '14:00 - 15:00',
      dateLabel: 'December, 5',
      extraCount: '12+',
    },
  ],
  peekEvent: {
    title: 'Afternoon Walk-in Triage Slot',
    subtitle: 'Search existing patient records before creating new profiles',
  },
  quadTitle: 'Follow-up Actions',
  quadItems: [
    {
      id: 'rq-1',
      name: 'Naledi Mokoena',
      subtitle: 'Review Visit · MC-001',
      persona: 'sophia',
      done: 5,
      total: 10,
      unitLabel: 'tasks done',
    },
    {
      id: 'rq-2',
      name: 'Kagiso Matlou',
      subtitle: 'Phone Confirmation',
      persona: 'lucas',
      done: 5,
      total: 10,
      unitLabel: 'tasks done',
    },
    {
      id: 'rq-3',
      name: 'Thato Kgosi',
      subtitle: 'Lab Booking · MC-015',
      persona: 'mason',
      done: 5,
      total: 10,
      unitLabel: 'tasks done',
    },
    {
      id: 'rq-4',
      name: 'Lesedi Molefe',
      subtitle: 'Reminder Call · MC-021',
      persona: 'justin',
      done: 5,
      total: 10,
      unitLabel: 'tasks done',
    },
  ],
  quickActions: [
    { id: 'primary', label: 'Book patient', icon: 'userPlus' },
    { id: 'requests', label: 'Review queue', icon: 'flag', targetTab: 'requests' },
    { id: 'clinicians', label: 'Clinician rota', icon: 'users', targetTab: 'clinicians' },
  ],
  reportSummary: [
    { metric: 'Appointments Today', value: '18', note: 'Across 4 clinicians on duty' },
    { metric: 'Checked In', value: '07', note: 'Operational details only (no medical notes)' },
    { metric: 'Pending Requests', value: '03', note: 'Click any Pending bar on Dashboard to approve' },
  ],
};

export function ReceptionDashboard() {
  return <BentoDashboard config={RECEPTION_CONFIG} />;
}
