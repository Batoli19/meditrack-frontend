import { createContext, useContext, useState, type ReactNode } from 'react';

export type Department =
  | 'General Checkup'
  | 'Cardiology'
  | 'Dental'
  | 'Orthopedic'
  | 'Neurology'
  | 'Pediatrics';

export const ALL_DEPARTMENTS: Department[] = [
  'General Checkup',
  'Cardiology',
  'Dental',
  'Orthopedic',
  'Neurology',
  'Pediatrics',
];

export const CLINIC_TIME_SLOTS = [
  '09:00 AM',
  '09:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '01:00 PM',
  '01:30 PM',
  '02:00 PM',
  '02:30 PM',
  '03:00 PM',
  '03:30 PM',
] as const;

export type TimeSlot = (typeof CLINIC_TIME_SLOTS)[number];

export interface DoctorProfile {
  id: string;
  name: string;
  initials: string;
  department: Department;
  specialty: string;
  dutyStatus: 'On Duty' | 'In Clinic' | 'Rota Active';
  room: string;
  availableHoursLabel: string;
  tone: 'emerald' | 'blue' | 'indigo' | 'teal' | 'slate' | 'amber';
  activeDaysOfWeek: number[]; // 1=Mon .. 6=Sat
  shiftWindow: string;
}

export interface PatientRecord {
  id: string;
  fullName: string;
  initials: string;
  dateOfBirth: string;
  phone: string;
  nationalId: string;
  reminderChannel: 'Email' | 'SMS';
}

export type AppointmentStatus = 'Confirmed' | 'Pending' | 'Checked In' | 'Cancelled';

export type EventColorTone = 'green' | 'purple' | 'blue' | 'yellow' | 'neutral';

export interface ClinicAppointment {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  department: Department;
  date: string; // YYYY-MM-DD
  timeSlot: TimeSlot;
  endTimeLabel: string;
  visitType: string;
  reminderChannel: 'Email' | 'SMS' | 'Phone Call';
  reason: string;
  clinicalNote?: string;
  status: AppointmentStatus;
  colorTone: EventColorTone;
  isBlock?: boolean;
}

export interface FollowUpTask {
  id: string;
  patientId: string;
  patientName: string;
  doctorName: string;
  actionSummary: string;
  dueDate: string;
  completed: boolean;
}

export type PortalSection = 'dashboard' | 'patients' | 'appointments' | 'doctors' | 'followups';

export const TODAY_ISO = '2026-10-23'; // Friday, Oct 23, 2026

export const INITIAL_DOCTORS: DoctorProfile[] = [
  {
    id: 'doc-dube',
    name: 'Dr. Kabelo Dube',
    initials: 'KD',
    department: 'Cardiology',
    specialty: 'Cardiologist',
    dutyStatus: 'On Duty',
    room: 'Suite 104',
    availableHoursLabel: '4h',
    tone: 'emerald',
    activeDaysOfWeek: [1, 2, 3, 4, 5],
    shiftWindow: '09:00 AM - 03:30 PM',
  },
  {
    id: 'doc-moagi',
    name: 'Dr. Lerato Moagi',
    initials: 'LM',
    department: 'Pediatrics',
    specialty: 'Pediatrician',
    dutyStatus: 'On Duty',
    room: 'Suite 108',
    availableHoursLabel: '4.5h',
    tone: 'blue',
    activeDaysOfWeek: [1, 2, 4, 5],
    shiftWindow: '09:00 AM - 03:00 PM',
  },
  {
    id: 'doc-molefe',
    name: 'Dr. Thabo Molefe',
    initials: 'TM',
    department: 'Orthopedic',
    specialty: 'Orthopedic Specialist',
    dutyStatus: 'On Duty',
    room: 'Suite 202',
    availableHoursLabel: '3.5h',
    tone: 'indigo',
    activeDaysOfWeek: [1, 3, 4, 5],
    shiftWindow: '09:30 AM - 03:30 PM',
  },
  {
    id: 'doc-ndlovu',
    name: 'Dr. Amara Ndlovu',
    initials: 'AN',
    department: 'General Checkup',
    specialty: 'General Practitioner',
    dutyStatus: 'On Duty',
    room: 'Suite 101',
    availableHoursLabel: '5h',
    tone: 'teal',
    activeDaysOfWeek: [1, 2, 3, 4, 5, 6],
    shiftWindow: '09:00 AM - 03:30 PM',
  },
  {
    id: 'doc-carter',
    name: 'Dr. Emily Carter',
    initials: 'EC',
    department: 'Neurology',
    specialty: 'Neurologist',
    dutyStatus: 'In Clinic',
    room: 'Suite 210',
    availableHoursLabel: '4h',
    tone: 'slate',
    activeDaysOfWeek: [2, 3, 5],
    shiftWindow: '10:00 AM - 03:30 PM',
  },
  {
    id: 'doc-kgosi',
    name: 'Dr. Daniel Kgosi',
    initials: 'DK',
    department: 'Dental',
    specialty: 'Dental Surgeon',
    dutyStatus: 'On Duty',
    room: 'Suite 115',
    availableHoursLabel: '4h',
    tone: 'amber',
    activeDaysOfWeek: [1, 2, 3, 5],
    shiftWindow: '09:00 AM - 02:30 PM',
  },
  {
    id: 'doc-tau',
    name: 'Dr. Boitumelo Tau',
    initials: 'BT',
    department: 'General Checkup',
    specialty: 'Family Physician',
    dutyStatus: 'On Duty',
    room: 'Suite 102',
    availableHoursLabel: '4.5h',
    tone: 'emerald',
    activeDaysOfWeek: [1, 2, 3, 4, 5],
    shiftWindow: '09:00 AM - 03:30 PM',
  },
  {
    id: 'doc-phiri',
    name: 'Dr. Neo Phiri',
    initials: 'NP',
    department: 'Cardiology',
    specialty: 'Clinical Cardiologist',
    dutyStatus: 'Rota Active',
    room: 'Suite 105',
    availableHoursLabel: '3h',
    tone: 'blue',
    activeDaysOfWeek: [1, 3, 5],
    shiftWindow: '09:30 AM - 02:30 PM',
  },
  {
    id: 'doc-rasebotsa',
    name: 'Dr. Mpho Rasebotsa',
    initials: 'MR',
    department: 'Orthopedic',
    specialty: 'Rehabilitation Lead',
    dutyStatus: 'On Duty',
    room: 'Suite 204',
    availableHoursLabel: '5h',
    tone: 'indigo',
    activeDaysOfWeek: [2, 4, 5],
    shiftWindow: '09:00 AM - 03:30 PM',
  },
];

export const INITIAL_PATIENTS: PatientRecord[] = [
  {
    id: 'PT-2026-001',
    fullName: 'Naledi Mokoena',
    initials: 'NM',
    dateOfBirth: '1990-02-02',
    phone: '7123 4567',
    nationalId: '900202114',
    reminderChannel: 'Email',
  },
  {
    id: 'PT-2026-002',
    fullName: 'Dianne Russell',
    initials: 'DR',
    dateOfBirth: '1988-06-14',
    phone: '7244 8810',
    nationalId: '880614209',
    reminderChannel: 'Email',
  },
  {
    id: 'PT-2026-003',
    fullName: 'Kagiso Matlou',
    initials: 'KM',
    dateOfBirth: '1984-11-19',
    phone: '7319 4022',
    nationalId: '841119331',
    reminderChannel: 'SMS',
  },
  {
    id: 'PT-2026-004',
    fullName: 'Thato Kgosi',
    initials: 'TK',
    dateOfBirth: '1995-04-08',
    phone: '7488 1290',
    nationalId: '950408512',
    reminderChannel: 'Email',
  },
  {
    id: 'PT-2026-005',
    fullName: 'Lesedi Molefe',
    initials: 'LM',
    dateOfBirth: '1979-09-27',
    phone: '7511 3348',
    nationalId: '790927108',
    reminderChannel: 'SMS',
  },
  {
    id: 'PT-2026-006',
    fullName: 'Wade Warren',
    initials: 'WW',
    dateOfBirth: '1986-03-11',
    phone: '7620 9941',
    nationalId: '860311407',
    reminderChannel: 'Email',
  },
];

function computeEndSlot(slot: TimeSlot): string {
  const map: Record<TimeSlot, string> = {
    '09:00 AM': '09:30 AM',
    '09:30 AM': '10:00 AM',
    '10:00 AM': '10:30 AM',
    '10:30 AM': '11:00 AM',
    '11:00 AM': '11:30 AM',
    '11:30 AM': '12:00 PM',
    '01:00 PM': '01:30 PM',
    '01:30 PM': '02:00 PM',
    '02:00 PM': '02:30 PM',
    '02:30 PM': '03:00 PM',
    '03:00 PM': '03:30 PM',
    '03:30 PM': '04:00 PM',
  };
  return map[slot];
}

function seedInitialAppointments(): ClinicAppointment[] {
  const seeded: ClinicAppointment[] = [
    // Week of Oct 19 - Oct 25, 2026 (matches Screenshot 2 & 4 rich schedule)
    {
      id: 'APT-1001',
      patientId: 'PT-2026-001',
      patientName: 'Naledi Mokoena',
      doctorId: 'doc-dube',
      department: 'Cardiology',
      date: '2026-10-19',
      timeSlot: '09:00 AM',
      endTimeLabel: '09:30 AM',
      visitType: 'Routine Checkup',
      reminderChannel: 'Email',
      reason: 'Annual cardiovascular screening and blood pressure review.',
      clinicalNote: 'BP 118/76 mmHg. Resting ECG normal sinus rhythm.',
      status: 'Confirmed',
      colorTone: 'green',
    },
    {
      id: 'APT-1002',
      patientId: 'PT-2026-006',
      patientName: 'Wade Warren',
      doctorId: 'doc-dube',
      department: 'Cardiology',
      date: '2026-10-20',
      timeSlot: '10:00 AM',
      endTimeLabel: '10:30 AM',
      visitType: 'ECG Review',
      reminderChannel: 'Email',
      reason: 'Follow-up review of ambulatory ECG trace.',
      clinicalNote: 'No arrhythmia detected; continue current regimen.',
      status: 'Confirmed',
      colorTone: 'purple',
    },
    {
      id: 'APT-1003',
      patientId: 'PT-2026-002',
      patientName: 'Dianne Russell',
      doctorId: 'doc-dube',
      department: 'Cardiology',
      date: '2026-10-21',
      timeSlot: '10:30 AM',
      endTimeLabel: '11:00 AM',
      visitType: 'Follow-up Checkup',
      reminderChannel: 'Email',
      reason: 'Medication tolerance check after clinic consultation.',
      status: 'Confirmed',
      colorTone: 'blue',
    },
    {
      id: 'APT-1004',
      patientId: 'BLOCK-1',
      patientName: 'Medical Board',
      doctorId: 'doc-dube',
      department: 'Cardiology',
      date: '2026-10-22',
      timeSlot: '09:30 AM',
      endTimeLabel: '10:00 AM',
      visitType: 'Clinic Rota Meeting',
      reminderChannel: 'Email',
      reason: 'Weekly multidisciplinary clinic handover.',
      status: 'Confirmed',
      colorTone: 'neutral',
      isBlock: true,
    },
    {
      id: 'APT-1005',
      patientId: 'PT-2026-001',
      patientName: 'Naledi Mokoena',
      doctorId: 'doc-dube',
      department: 'Cardiology',
      date: '2026-10-23',
      timeSlot: '09:00 AM',
      endTimeLabel: '09:30 AM',
      visitType: 'General Consultation',
      reminderChannel: 'Email',
      reason: 'Scheduled morning review at Central Community Clinic.',
      clinicalNote: 'Patient progressing well; schedule 3-month check.',
      status: 'Checked In',
      colorTone: 'green',
    },
    {
      id: 'APT-1006',
      patientId: 'PT-2026-006',
      patientName: 'Wade Warren',
      doctorId: 'doc-dube',
      department: 'Cardiology',
      date: '2026-10-23',
      timeSlot: '10:30 AM',
      endTimeLabel: '11:00 AM',
      visitType: 'ECG Review',
      reminderChannel: 'SMS',
      reason: 'Diagnostic review session.',
      status: 'Confirmed',
      colorTone: 'blue',
    },
    {
      id: 'APT-1007',
      patientId: 'PT-2026-002',
      patientName: 'Dianne Russell',
      doctorId: 'doc-dube',
      department: 'Cardiology',
      date: '2026-10-23',
      timeSlot: '02:00 PM',
      endTimeLabel: '02:30 PM',
      visitType: 'Post-Procedure Review',
      reminderChannel: 'Email',
      reason: 'Routine post-procedure wound and recovery check.',
      status: 'Pending',
      colorTone: 'yellow',
    },
    {
      id: 'APT-1008',
      patientId: 'PT-2026-003',
      patientName: 'Kagiso Matlou',
      doctorId: 'doc-molefe',
      department: 'Orthopedic',
      date: '2026-10-23',
      timeSlot: '11:00 AM',
      endTimeLabel: '11:30 AM',
      visitType: 'Specialist Request',
      reminderChannel: 'SMS',
      reason: 'Left knee mobility assessment during regular walks.',
      status: 'Pending',
      colorTone: 'yellow',
    },
    {
      id: 'APT-1009',
      patientId: 'PT-2026-004',
      patientName: 'Thato Kgosi',
      doctorId: 'doc-ndlovu',
      department: 'General Checkup',
      date: '2026-10-23',
      timeSlot: '09:30 AM',
      endTimeLabel: '10:00 AM',
      visitType: 'General Checkup',
      reminderChannel: 'Email',
      reason: 'Preventive wellness screening.',
      status: 'Confirmed',
      colorTone: 'green',
    },
    {
      id: 'APT-1010',
      patientId: 'PT-2026-005',
      patientName: 'Lesedi Molefe',
      doctorId: 'doc-moagi',
      department: 'Pediatrics',
      date: '2026-10-23',
      timeSlot: '01:00 PM',
      endTimeLabel: '01:30 PM',
      visitType: 'Follow-up Checkup',
      reminderChannel: 'SMS',
      reason: ' Immunisation schedule review.',
      status: 'Pending',
      colorTone: 'purple',
    },
  ];

  // Add realistic weekday baseline appointments across Oct 2026 so the Monthly Calendar shows accurate live counts
  const octDays = [1, 2, 5, 6, 7, 8, 9, 12, 13, 14, 15, 16, 26, 27, 28, 29, 30];
  octDays.forEach((dayNum, idx) => {
    const iso = `2026-10-${String(dayNum).padStart(2, '0')}`;
    const doc = INITIAL_DOCTORS[idx % INITIAL_DOCTORS.length];
    const pat = INITIAL_PATIENTS[idx % INITIAL_PATIENTS.length];
    const slot = CLINIC_TIME_SLOTS[idx % 6];
    seeded.push({
      id: `APT-SEED-${dayNum}-A`,
      patientId: pat.id,
      patientName: pat.fullName,
      doctorId: doc.id,
      department: doc.department,
      date: iso,
      timeSlot: slot,
      endTimeLabel: computeEndSlot(slot),
      visitType: 'General Consultation',
      reminderChannel: pat.reminderChannel,
      reason: 'Scheduled outpatient clinic visit.',
      status: 'Confirmed',
      colorTone: idx % 2 === 0 ? 'blue' : 'green',
    });
    const doc2 = INITIAL_DOCTORS[(idx + 2) % INITIAL_DOCTORS.length];
    const pat2 = INITIAL_PATIENTS[(idx + 1) % INITIAL_PATIENTS.length];
    const slot2 = CLINIC_TIME_SLOTS[(idx + 3) % 8];
    seeded.push({
      id: `APT-SEED-${dayNum}-B`,
      patientId: pat2.id,
      patientName: pat2.fullName,
      doctorId: doc2.id,
      department: doc2.department,
      date: iso,
      timeSlot: slot2,
      endTimeLabel: computeEndSlot(slot2),
      visitType: 'Follow-up Checkup',
      reminderChannel: pat2.reminderChannel,
      reason: 'Scheduled follow-up consultation.',
      status: 'Confirmed',
      colorTone: 'purple',
    });
  });

  return seeded;
}

const INITIAL_FOLLOWUPS: FollowUpTask[] = [
  {
    id: 'FU-101',
    patientId: 'PT-2026-001',
    patientName: 'Naledi Mokoena',
    doctorName: 'Dr. Kabelo Dube',
    actionSummary: 'Arrange 2-week blood pressure review appointment',
    dueDate: '2026-11-06',
    completed: false,
  },
  {
    id: 'FU-102',
    patientId: 'PT-2026-003',
    patientName: 'Kagiso Matlou',
    doctorName: 'Dr. Thabo Molefe',
    actionSummary: 'Confirm orthopedic imaging slot with reception',
    dueDate: '2026-10-28',
    completed: false,
  },
  {
    id: 'FU-103',
    patientId: 'PT-2026-002',
    patientName: 'Dianne Russell',
    doctorName: 'Dr. Kabelo Dube',
    actionSummary: 'Send email reminder for post-procedure check',
    dueDate: '2026-10-25',
    completed: true,
  },
];

interface BookAppointmentInput {
  patientId: string;
  doctorId: string;
  department: Department;
  date: string;
  timeSlot: TimeSlot;
  visitType: string;
  reminderChannel: 'Email' | 'SMS' | 'Phone Call';
  reason: string;
  requireApproval?: boolean;
}

interface AddBlockInput {
  doctorId: string;
  date: string;
  timeSlot: TimeSlot;
  label: string;
}

interface AddPatientInput {
  fullName: string;
  dateOfBirth: string;
  phone: string;
  nationalId: string;
  reminderChannel: 'Email' | 'SMS';
}

interface ClinicStoreValue {
  doctors: DoctorProfile[];
  patients: PatientRecord[];
  appointments: ClinicAppointment[];
  followUps: FollowUpTask[];
  activeSection: PortalSection;
  setActiveSection: (section: PortalSection) => void;
  selectedDoctorId: string | null;
  openDoctorSchedule: (doctorId: string) => void;
  closeDoctorSchedule: () => void;
  bookingDraft: { doctorId?: string; date?: string } | null;
  startBookingFlow: (draft?: { doctorId?: string; date?: string }) => void;
  isSlotTaken: (doctorId: string, date: string, slot: TimeSlot) => boolean;
  bookAppointment: (input: BookAppointmentInput) => { ok: boolean; error?: string; appointment?: ClinicAppointment };
  updateAppointmentStatus: (id: string, status: AppointmentStatus) => void;
  addScheduleBlock: (input: AddBlockInput) => { ok: boolean; error?: string };
  addPatient: (input: AddPatientInput) => { ok: boolean; error?: string; patient?: PatientRecord };
  addFollowUp: (patientId: string, doctorName: string, actionSummary: string, dueDate: string) => void;
  toggleFollowUp: (id: string) => void;
}

const ClinicStoreContext = createContext<ClinicStoreValue | null>(null);

export function ClinicStoreProvider({ children }: { children: ReactNode }) {
  const [doctors] = useState<DoctorProfile[]>(INITIAL_DOCTORS);
  const [patients, setPatients] = useState<PatientRecord[]>(INITIAL_PATIENTS);
  const [appointments, setAppointments] = useState<ClinicAppointment[]>(seedInitialAppointments);
  const [followUps, setFollowUps] = useState<FollowUpTask[]>(INITIAL_FOLLOWUPS);

  const [activeSection, setActiveSection] = useState<PortalSection>('dashboard');
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);
  const [bookingDraft, setBookingDraft] = useState<{ doctorId?: string; date?: string } | null>(
    null,
  );

  function openDoctorSchedule(doctorId: string) {
    setSelectedDoctorId(doctorId);
    setActiveSection('doctors');
  }

  function closeDoctorSchedule() {
    setSelectedDoctorId(null);
  }

  function startBookingFlow(draft?: { doctorId?: string; date?: string }) {
    setBookingDraft(draft ?? null);
    setActiveSection('appointments');
  }

  function isSlotTaken(doctorId: string, date: string, slot: TimeSlot): boolean {
    return appointments.some(
      (apt) =>
        apt.doctorId === doctorId &&
        apt.date === date &&
        apt.timeSlot === slot &&
        apt.status !== 'Cancelled',
    );
  }

  function bookAppointment(input: BookAppointmentInput) {
    if (isSlotTaken(input.doctorId, input.date, input.timeSlot)) {
      return {
        ok: false,
        error: 'This clinician already has an active booking or block in that time slot.',
      };
    }

    const pat = patients.find((p) => p.id === input.patientId);
    const needsApproval =
      Boolean(input.requireApproval) ||
      input.visitType.toLowerCase().includes('specialist');

    const created: ClinicAppointment = {
      id: `APT-${1020 + appointments.length}`,
      patientId: input.patientId,
      patientName: pat ? pat.fullName : 'Clinic Patient',
      doctorId: input.doctorId,
      department: input.department,
      date: input.date,
      timeSlot: input.timeSlot,
      endTimeLabel: computeEndSlot(input.timeSlot),
      visitType: input.visitType,
      reminderChannel: input.reminderChannel,
      reason: input.reason.trim() || 'Scheduled outpatient visit.',
      status: needsApproval ? 'Pending' : 'Confirmed',
      colorTone: needsApproval ? 'yellow' : 'green',
    };

    setAppointments((prev) => [created, ...prev]);
    return { ok: true, appointment: created };
  }

  function updateAppointmentStatus(id: string, status: AppointmentStatus) {
    setAppointments((prev) =>
      prev.map((apt) =>
        apt.id === id
          ? {
              ...apt,
              status,
              colorTone:
                status === 'Confirmed' || status === 'Checked In'
                  ? 'green'
                  : status === 'Pending'
                    ? 'yellow'
                    : 'neutral',
            }
          : apt,
      ),
    );
  }

  function addScheduleBlock({ doctorId, date, timeSlot, label }: AddBlockInput) {
    if (isSlotTaken(doctorId, date, timeSlot)) {
      return { ok: false, error: 'That slot already has a booking or block.' };
    }
    const doc = doctors.find((d) => d.id === doctorId) ?? doctors[0];
    const block: ClinicAppointment = {
      id: `BLK-${Date.now()}`,
      patientId: 'BLOCK',
      patientName: label.trim() || 'Clinic Block / Leave',
      doctorId: doc.id,
      department: doc.department,
      date,
      timeSlot,
      endTimeLabel: computeEndSlot(timeSlot),
      visitType: 'Schedule Block / Leave',
      reminderChannel: 'Email',
      reason: 'Clinician unavailability block.',
      status: 'Confirmed',
      colorTone: 'neutral',
      isBlock: true,
    };
    setAppointments((prev) => [block, ...prev]);
    return { ok: true };
  }

  function addPatient(input: AddPatientInput) {
    const cleanId = input.nationalId.trim();
    const cleanName = input.fullName.trim();
    const duplicate = patients.find(
      (p) =>
        p.nationalId.toLowerCase() === cleanId.toLowerCase() ||
        (p.fullName.toLowerCase() === cleanName.toLowerCase() &&
          p.dateOfBirth === input.dateOfBirth),
    );
    if (duplicate) {
      return {
        ok: false,
        error: `Duplicate patient detected (${duplicate.fullName} · ${duplicate.id}). Select their existing record instead.`,
      };
    }

    const parts = cleanName.split(/\s+/).filter(Boolean);
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : cleanName.slice(0, 2).toUpperCase();

    const created: PatientRecord = {
      id: `PT-2026-00${patients.length + 1}`,
      fullName: cleanName,
      initials,
      dateOfBirth: input.dateOfBirth,
      phone: input.phone.trim(),
      nationalId: cleanId,
      reminderChannel: input.reminderChannel,
    };
    setPatients((prev) => [...prev, created]);
    return { ok: true, patient: created };
  }

  function addFollowUp(
    patientId: string,
    doctorName: string,
    actionSummary: string,
    dueDate: string,
  ) {
    const pat = patients.find((p) => p.id === patientId);
    const created: FollowUpTask = {
      id: `FU-${110 + followUps.length}`,
      patientId,
      patientName: pat?.fullName ?? 'Clinic Patient',
      doctorName,
      actionSummary: actionSummary.trim(),
      dueDate,
      completed: false,
    };
    setFollowUps((prev) => [created, ...prev]);
  }

  function toggleFollowUp(id: string) {
    setFollowUps((prev) =>
      prev.map((f) => (f.id === id ? { ...f, completed: !f.completed } : f)),
    );
  }

  return (
    <ClinicStoreContext.Provider
      value={{
        doctors,
        patients,
        appointments,
        followUps,
        activeSection,
        setActiveSection: (s) => {
          setActiveSection(s);
          if (s !== 'doctors') setSelectedDoctorId(null);
        },
        selectedDoctorId,
        openDoctorSchedule,
        closeDoctorSchedule,
        bookingDraft,
        startBookingFlow,
        isSlotTaken,
        bookAppointment,
        updateAppointmentStatus,
        addScheduleBlock,
        addPatient,
        addFollowUp,
        toggleFollowUp,
      }}
    >
      {children}
    </ClinicStoreContext.Provider>
  );
}

export function useClinicStore(): ClinicStoreValue {
  const ctx = useContext(ClinicStoreContext);
  if (!ctx) {
    throw new Error('useClinicStore must be used inside ClinicStoreProvider');
  }
  return ctx;
}
