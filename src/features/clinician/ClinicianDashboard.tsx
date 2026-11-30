import { BentoDashboard, type RoleBentoConfig } from '../../components/BentoDashboard';

const CLINICIAN_CONFIG: RoleBentoConfig = {
  role: 'clinician',
  topTabs: [
    { id: 'dashboard', label: 'Dashboard', icon: 'calendar' },
    { id: 'patients', label: 'Patients', icon: 'users' },
    { id: 'followups', label: 'Follow-ups', icon: 'flag' },
  ],
  primaryActionLabel: 'Add Follow-up',
  primaryModalTitle: 'Record Patient Follow-up',
  primaryItemFieldLabel: 'Follow-up care action',
  teamCountLabel: '6+',
  timelineTitle: 'Assigned Consultations',
  peopleColumnLabel: 'Assigned Patients',
  rows: [
    {
      id: 'cl-1',
      name: 'Naledi Mokoena',
      subtitle: 'MC-001 · General Care',
      persona: 'ava',
      bars: [
        {
          id: 'c-1',
          label: 'Review Visit',
          statusLabel: 'Confirmed',
          variant: 'green',
          icon: 'check',
          startCol: 14,
          endCol: 17,
          details: 'Authorised clinical summary: vitals stable, arrange 2-week follow-up.',
        },
      ],
    },
    {
      id: 'cl-2',
      name: 'Kagiso Matlou',
      subtitle: 'MC-008 · Hypertension',
      persona: 'liam',
      bars: [
        {
          id: 'c-2',
          label: 'Consultation & Labs',
          statusLabel: 'Approved',
          variant: 'purple',
          icon: 'arrowRight',
          startCol: 2,
          endCol: 6,
          details: 'Confidential clinical record — visible only to authorised clinicians.',
        },
      ],
    },
    {
      id: 'cl-3',
      name: 'Thato Kgosi',
      subtitle: 'MC-015 · Specialist Review',
      persona: 'noah',
      bars: [
        {
          id: 'c-3',
          label: 'Follow-up Due',
          statusLabel: 'Pending',
          variant: 'sky',
          icon: 'heart',
          startCol: 8,
          endCol: 12,
          details: 'Awaiting repeat blood test booking by reception.',
        },
      ],
    },
    {
      id: 'cl-4',
      name: 'Lesedi Molefe',
      subtitle: 'MC-021 · Routine Check',
      persona: 'ethan',
      bars: [
        {
          id: 'c-4',
          label: 'Checked In',
          statusLabel: 'Approved',
          variant: 'green',
          icon: 'palm',
          startCol: 1,
          endCol: 5,
        },
      ],
    },
    {
      id: 'cl-5',
      name: 'Mpho Tau',
      subtitle: 'MC-029 · Post-care',
      persona: 'mia',
      bars: [
        {
          id: 'c-5',
          label: 'Care Plan Review',
          statusLabel: 'Approved',
          variant: 'purple',
          icon: 'arrowRight',
          startCol: 14,
          endCol: 17,
        },
      ],
    },
  ],
  eventsTitle: 'Today’s Consultations',
  events: [
    {
      id: 'cev-1',
      title: 'Naledi Mokoena · Room 04',
      description: 'Checked in · Medical history & previous visit notes ready',
      timeRange: '10:00 - 10:30',
      dateLabel: 'December, 5',
      badge: 'In 15 min',
      extraCount: '3+',
      featured: true,
    },
    {
      id: 'cev-2',
      title: 'Multidisciplinary Case Handover',
      description: 'Review outstanding clinical follow-ups and home-access schedule',
      timeRange: '14:00 - 15:00',
      dateLabel: 'December, 5',
      extraCount: '5+',
    },
  ],
  peekEvent: {
    title: 'Remote Schedule Review',
    subtitle: 'Clinicians can safely check upcoming appointments from home',
  },
  quadTitle: 'Patient Follow-ups',
  quadItems: [
    {
      id: 'cq-1',
      name: 'Naledi Mokoena',
      subtitle: '2-Week Review',
      persona: 'sophia',
      done: 4,
      total: 5,
      unitLabel: 'checks done',
    },
    {
      id: 'cq-2',
      name: 'Kagiso Matlou',
      subtitle: 'Repeat Lab Panel',
      persona: 'lucas',
      done: 2,
      total: 4,
      unitLabel: 'checks done',
    },
    {
      id: 'cq-3',
      name: 'Thato Kgosi',
      subtitle: 'Referral Notes',
      persona: 'mason',
      done: 3,
      total: 5,
      unitLabel: 'checks done',
    },
    {
      id: 'cq-4',
      name: 'Lesedi Molefe',
      subtitle: 'Discharge Care',
      persona: 'justin',
      done: 5,
      total: 5,
      unitLabel: 'completed',
    },
  ],
  quickActions: [
    { id: 'primary', label: 'Add follow-up', icon: 'userPlus' },
    { id: 'followups', label: 'Follow-up list', icon: 'flag', targetTab: 'followups' },
    { id: 'patients', label: 'Patient records', icon: 'users', targetTab: 'patients' },
  ],
  reportSummary: [
    { metric: 'Assigned Patients', value: '08', note: 'Full clinical record access authorised' },
    { metric: 'Open Follow-ups', value: '04', note: 'Operational summary shared with reception' },
    { metric: 'Completed Today', value: '05', note: 'Consultation notes saved in preview' },
  ],
};

export function ClinicianDashboard() {
  return <BentoDashboard config={CLINICIAN_CONFIG} />;
}
