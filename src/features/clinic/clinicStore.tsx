import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { PortraitSlot } from '../../components/ClinicalAvatar';
import { getAppointments, saveAppointment } from './clinicApi';

export type Department =
  | 'Cardiology'
  | 'General Care'
  | 'Pediatrics'
  | 'Orthopedics'
  | 'Neurology'
  | 'Internal Medicine';

export const ALL_DEPARTMENTS: Department[] = [
  'Cardiology',
  'General Care',
  'Pediatrics',
  'Orthopedics',
  'Neurology',
  'Internal Medicine',
];

export const CLINIC_TIME_SLOTS = [
  '09:00 AM',
  '09:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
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
  portrait: PortraitSlot;
  department: Department;
  specialty: string;
  room: string;
  dutyStatus: 'On Duty' | 'In Consultation' | 'Available';
}

export interface PatientRecord {
  id: string;
  roomCode: string;
  fullName: string;
  initials: string;
  portrait: PortraitSlot;
  email: string;
  phone: string;
  age: number;
  dateOfBirth: string;
  nationalId: string;
  diagnosis: string; // Strictly visible ONLY to Clinician role!
  careStage: 'Consultation' | 'Checked In' | 'Follow-up' | 'Recovered';
  reminderChannel: 'Email' | 'SMS';
}

export type AppointmentStatus =
  | 'Scheduled'
  | 'Completed'
  | 'Pending'
  | 'Checked In'
  | 'Cancelled';

export interface ClinicAppointment {
  id: string;
  patientId: string;
  patientName: string;
  patientPortrait: PortraitSlot;
  patientInitials: string;
  doctorId: string;
  department: Department;
  roomCode: string;
  date: string; // YYYY-MM-DD
  timeSlot: TimeSlot;
  timeRangeLabel: string;
  visitType: string;
  clinicalDiagnosis?: string; // Clinician-only!
  clinicalNotes?: string;     // Clinician-only!
  reminderChannel: 'Email' | 'SMS';
  status: AppointmentStatus;
}

export interface FollowUpTask {
  id: string;
  patientId: string;
  patientName: string;
  patientPortrait: PortraitSlot;
  doctorName: string;
  department: Department;
  actionSummary: string;
  dueDate: string;
  completed: boolean;
}

export interface StaffAccount {
  id: string;
  fullName: string;
  initials: string;
  portrait: PortraitSlot;
  email: string;
  role: 'Reception' | 'Clinician' | 'Manager' | 'Administrator';
  department: string;
  active: boolean;
}

export const ACTIVE_WEEK_DATES = [
  { short: 'Mon', dayNum: 19, label: 'Mon 19', iso: '2026-10-19' },
  { short: 'Tue', dayNum: 20, label: 'Tue 20', iso: '2026-10-20' },
  { short: 'Wed', dayNum: 21, label: 'Wed 21', iso: '2026-10-21', isToday: true },
  { short: 'Thu', dayNum: 22, label: 'Thu 22', iso: '2026-10-22' },
  { short: 'Fri', dayNum: 23, label: 'Fri 23', iso: '2026-10-23' },
];

export const TODAY_ISO = '2026-10-21';

export const INITIAL_DOCTORS: DoctorProfile[] = [
  {
    id: 'doc-dube',
    name: 'Dr. Kabelo Dube',
    initials: 'KD',
    portrait: 'q1',
    department: 'Cardiology',
    specialty: 'Cardiologist',
    room: 'H00104',
    dutyStatus: 'On Duty',
  },
  {
    id: 'doc-moagi',
    name: 'Dr. Lerato Moagi',
    initials: 'LM',
    portrait: 'q2',
    department: 'Pediatrics',
    specialty: 'Pediatrician',
    room: 'H00108',
    dutyStatus: 'In Consultation',
  },
  {
    id: 'doc-molefe',
    name: 'Dr. Thabo Molefe',
    initials: 'TM',
    portrait: 'q4',
    department: 'Orthopedics',
    specialty: 'Orthopedic Surgeon',
    room: 'H00202',
    dutyStatus: 'On Duty',
  },
  {
    id: 'doc-ndlovu',
    name: 'Dr. Amara Ndlovu',
    initials: 'AN',
    portrait: 'hero',
    department: 'General Care',
    specialty: 'Family Physician',
    room: 'H00101',
    dutyStatus: 'Available',
  },
];

export const INITIAL_PATIENTS: PatientRecord[] = [
  {
    id: 'PT-2026-001',
    roomCode: 'H00104',
    fullName: 'Naledi Mokoena',
    initials: 'NM',
    portrait: 'q3',
    email: 'naledi.mokoena@mediclinic.bw',
    phone: '+267 7123 4567',
    age: 34,
    dateOfBirth: '1992-02-02',
    nationalId: '920202114',
    diagnosis: 'Essential Hypertension (Controlled)',
    careStage: 'Checked In',
    reminderChannel: 'Email',
  },
  {
    id: 'PT-2026-002',
    roomCode: 'H00108',
    fullName: 'Kagiso Matlou',
    initials: 'KM',
    portrait: 'q4',
    email: 'kagiso.matlou@thuto.bw',
    phone: '+267 7319 4022',
    age: 41,
    dateOfBirth: '1985-11-19',
    nationalId: '851119331',
    diagnosis: 'Type 2 Diabetes Glycemic Review',
    careStage: 'Consultation',
    reminderChannel: 'SMS',
  },
  {
    id: 'PT-2026-003',
    roomCode: 'H00202',
    fullName: 'Boitumelo Tau',
    initials: 'BT',
    portrait: 'q2',
    email: 'boitumelo.tau@mail.bw',
    phone: '+267 7488 1290',
    age: 28,
    dateOfBirth: '1998-04-08',
    nationalId: '980408512',
    diagnosis: 'Seasonal Allergic Rhinitis',
    careStage: 'Recovered',
    reminderChannel: 'Email',
  },
  {
    id: 'PT-2026-004',
    roomCode: 'H00101',
    fullName: 'Thato Kgosi',
    initials: 'TK',
    portrait: 'q1',
    email: 'thato.kgosi@mail.bw',
    phone: '+267 7511 3348',
    age: 46,
    dateOfBirth: '1980-09-27',
    nationalId: '800927108',
    diagnosis: 'Lumbar Disc Rehabilitation',
    careStage: 'Follow-up',
    reminderChannel: 'SMS',
  },
  {
    id: 'PT-2026-005',
    roomCode: 'H00105',
    fullName: 'Lesedi Molefe',
    initials: 'LM',
    portrait: 'q3',
    email: 'lesedi.molefe@mail.bw',
    phone: '+267 7620 9941',
    age: 31,
    dateOfBirth: '1995-06-14',
    nationalId: '950614407',
    diagnosis: 'Migraine Tension Observation',
    careStage: 'Consultation',
    reminderChannel: 'Email',
  },
  {
    id: 'PT-2026-006',
    roomCode: 'H00206',
    fullName: 'Mpho Rasebotsa',
    initials: 'MR',
    portrait: 'q4',
    email: 'mpho.rasebotsa@mail.bw',
    phone: '+267 7244 8810',
    age: 52,
    dateOfBirth: '1974-03-11',
    nationalId: '740311209',
    diagnosis: 'Osteoarthritis Knee Follow-up',
    careStage: 'Recovered',
    reminderChannel: 'Email',
  },
];

const INITIAL_STAFF: StaffAccount[] = [
  {
    id: 'STF-101',
    fullName: 'Dr. Kabelo Dube',
    initials: 'KD',
    portrait: 'q1',
    email: 'dr.dube@mediclinic.bw',
    role: 'Clinician',
    department: 'Cardiology',
    active: true,
  },
  {
    id: 'STF-102',
    fullName: 'Sarah Molefe',
    initials: 'SM',
    portrait: 'q3',
    email: 'sarah.molefe@mediclinic.bw',
    role: 'Reception',
    department: 'Front Desk',
    active: true,
  },
  {
    id: 'STF-103',
    fullName: 'Dr. Lerato Moagi',
    initials: 'LM',
    portrait: 'q2',
    email: 'dr.moagi@mediclinic.bw',
    role: 'Clinician',
    department: 'Pediatrics',
    active: true,
  },
  {
    id: 'STF-104',
    fullName: 'Neo Phiri',
    initials: 'NP',
    portrait: 'q4',
    email: 'neo.phiri@mediclinic.bw',
    role: 'Manager',
    department: 'Clinic Operations',
    active: true,
  },
  {
    id: 'STF-105',
    fullName: 'Emily Mokoena',
    initials: 'EM',
    portrait: 'hero',
    email: 'admin@mediclinic.bw',
    role: 'Administrator',
    department: 'IT & Access Security',
    active: true,
  },
];

function slotRange(slot: TimeSlot): string {
  const ranges: Record<TimeSlot, string> = {
    '09:00 AM': '09:00 AM - 09:30 AM',
    '09:30 AM': '09:30 AM - 10:00 AM',
    '10:00 AM': '10:00 AM - 10:30 AM',
    '10:30 AM': '10:30 AM - 11:00 AM',
    '11:00 AM': '11:00 AM - 11:30 AM',
    '11:30 AM': '11:30 AM - 12:00 PM',
    '02:00 PM': '02:00 PM - 02:30 PM',
    '02:30 PM': '02:30 PM - 03:00 PM',
    '03:00 PM': '03:00 PM - 03:30 PM',
    '03:30 PM': '03:30 PM - 04:00 PM',
  };
  return ranges[slot];
}

const INITIAL_APPOINTMENTS: ClinicAppointment[] = [
  {
    id: 'APT-201',
    patientId: 'PT-2026-003',
    patientName: 'Boitumelo Tau',
    patientPortrait: 'q2',
    patientInitials: 'BT',
    doctorId: 'doc-ndlovu',
    department: 'General Care',
    roomCode: 'H00101',
    date: '2026-10-19',
    timeSlot: '09:00 AM',
    timeRangeLabel: '09:00 AM - 09:30 AM',
    visitType: 'Seasonal Allergy Checkup',
    clinicalDiagnosis: 'Mild seasonal allergic rhinitis — antihistamine prescribed.',
    reminderChannel: 'Email',
    status: 'Completed',
  },
  {
    id: 'APT-202',
    patientId: 'PT-2026-002',
    patientName: 'Kagiso Matlou',
    patientPortrait: 'q4',
    patientInitials: 'KM',
    doctorId: 'doc-dube',
    department: 'Cardiology',
    roomCode: 'H00104',
    date: '2026-10-19',
    timeSlot: '10:00 AM',
    timeRangeLabel: '10:00 AM - 10:30 AM',
    visitType: 'Diabetes & Cardiac Review',
    clinicalDiagnosis: 'HbA1c improving (6.8%), BP 124/80.',
    reminderChannel: 'SMS',
    status: 'Completed',
  },
  {
    id: 'APT-203',
    patientId: 'PT-2026-004',
    patientName: 'Thato Kgosi',
    patientPortrait: 'q1',
    patientInitials: 'TK',
    doctorId: 'doc-molefe',
    department: 'Orthopedics',
    roomCode: 'H00202',
    date: '2026-10-20',
    timeSlot: '10:00 AM',
    timeRangeLabel: '10:00 AM - 10:30 AM',
    visitType: 'Joint Mobility Assessment',
    reminderChannel: 'SMS',
    status: 'Cancelled',
  },
  {
    id: 'APT-204',
    patientId: 'PT-2026-006',
    patientName: 'Mpho Rasebotsa',
    patientPortrait: 'q4',
    patientInitials: 'MR',
    doctorId: 'doc-molefe',
    department: 'Orthopedics',
    roomCode: 'H00202',
    date: '2026-10-20',
    timeSlot: '02:00 PM',
    timeRangeLabel: '02:00 PM - 02:30 PM',
    visitType: 'Osteoarthritis Follow-Up',
    clinicalDiagnosis: 'Range of motion improved by 15 degrees.',
    reminderChannel: 'Email',
    status: 'Completed',
  },
  {
    id: 'APT-205',
    patientId: 'PT-2026-001',
    patientName: 'Naledi Mokoena',
    patientPortrait: 'q3',
    patientInitials: 'NM',
    doctorId: 'doc-dube',
    department: 'Cardiology',
    roomCode: 'H00104',
    date: '2026-10-21',
    timeSlot: '09:00 AM',
    timeRangeLabel: '09:00 AM - 09:30 AM',
    visitType: 'Routine Heart Checkup',
    clinicalDiagnosis: 'Resting ECG normal; continue low-sodium guidance.',
    reminderChannel: 'Email',
    status: 'Checked In',
  },
  {
    id: 'APT-206',
    patientId: 'PT-2026-005',
    patientName: 'Lesedi Molefe',
    patientPortrait: 'q3',
    patientInitials: 'LM',
    doctorId: 'doc-moagi',
    department: 'Pediatrics',
    roomCode: 'H00108',
    date: '2026-10-21',
    timeSlot: '10:00 AM',
    timeRangeLabel: '10:00 AM - 10:30 AM',
    visitType: 'Family Wellness Consultation',
    reminderChannel: 'Email',
    status: 'Scheduled',
  },
  {
    id: 'APT-207',
    patientId: 'PT-2026-002',
    patientName: 'Kagiso Matlou',
    patientPortrait: 'q4',
    patientInitials: 'KM',
    doctorId: 'doc-molefe',
    department: 'Orthopedics',
    roomCode: 'H00202',
    date: '2026-10-21',
    timeSlot: '11:00 AM',
    timeRangeLabel: '11:00 AM - 11:30 AM',
    visitType: 'Specialist Referral Request',
    reminderChannel: 'SMS',
    status: 'Pending',
  },
  {
    id: 'APT-208',
    patientId: 'PT-2026-001',
    patientName: 'Naledi Mokoena',
    patientPortrait: 'q3',
    patientInitials: 'NM',
    doctorId: 'doc-ndlovu',
    department: 'General Care',
    roomCode: 'H00101',
    date: '2026-10-21',
    timeSlot: '02:00 PM',
    timeRangeLabel: '02:00 PM - 02:30 PM',
    visitType: 'Preventive Lab Review',
    reminderChannel: 'Email',
    status: 'Pending',
  },
  {
    id: 'APT-209',
    patientId: 'PT-2026-004',
    patientName: 'Thato Kgosi',
    patientPortrait: 'q1',
    patientInitials: 'TK',
    doctorId: 'doc-dube',
    department: 'Cardiology',
    roomCode: 'H00104',
    date: '2026-10-22',
    timeSlot: '10:00 AM',
    timeRangeLabel: '10:00 AM - 10:30 AM',
    visitType: 'Blood Pressure Observation',
    reminderChannel: 'SMS',
    status: 'Scheduled',
  },
  {
    id: 'APT-210',
    patientId: 'PT-2026-006',
    patientName: 'Mpho Rasebotsa',
    patientPortrait: 'q4',
    patientInitials: 'MR',
    doctorId: 'doc-ndlovu',
    department: 'General Care',
    roomCode: 'H00101',
    date: '2026-10-22',
    timeSlot: '11:00 AM',
    timeRangeLabel: '11:00 AM - 11:30 AM',
    visitType: 'Annual Wellness Check',
    reminderChannel: 'Email',
    status: 'Scheduled',
  },
  {
    id: 'APT-211',
    patientId: 'PT-2026-003',
    patientName: 'Boitumelo Tau',
    patientPortrait: 'q2',
    patientInitials: 'BT',
    doctorId: 'doc-moagi',
    department: 'Pediatrics',
    roomCode: 'H00108',
    date: '2026-10-23',
    timeSlot: '09:00 AM',
    timeRangeLabel: '09:00 AM - 09:30 AM',
    visitType: 'Follow-up Screening',
    reminderChannel: 'Email',
    status: 'Scheduled',
  },
];

const INITIAL_FOLLOWUPS: FollowUpTask[] = [
  {
    id: 'FU-201',
    patientId: 'PT-2026-001',
    patientName: 'Naledi Mokoena',
    patientPortrait: 'q3',
    doctorName: 'Dr. Kabelo Dube',
    department: 'Cardiology',
    actionSummary: 'Schedule 2-week ambulatory blood pressure review',
    dueDate: '2026-11-04',
    completed: false,
  },
  {
    id: 'FU-202',
    patientId: 'PT-2026-002',
    patientName: 'Kagiso Matlou',
    patientPortrait: 'q4',
    doctorName: 'Dr. Thabo Molefe',
    department: 'Orthopedics',
    actionSummary: 'Confirm specialist referral slot with patient by phone',
    dueDate: '2026-10-26',
    completed: false,
  },
  {
    id: 'FU-203',
    patientId: 'PT-2026-006',
    patientName: 'Mpho Rasebotsa',
    patientPortrait: 'q4',
    doctorName: 'Dr. Amara Ndlovu',
    department: 'General Care',
    actionSummary: 'Send email reminder ahead of physiotherapy review',
    dueDate: '2026-10-24',
    completed: true,
  },
];

interface BookInput {
  patientId: string;
  doctorId: string;
  date: string;
  timeSlot: TimeSlot;
  visitType: string;
  reminderChannel: 'Email' | 'SMS';
  requireApproval?: boolean;
}

interface ClinicStoreValue {
  doctors: DoctorProfile[];
  patients: PatientRecord[];
  appointments: ClinicAppointment[];
  appointmentsError: string | null;
  followUps: FollowUpTask[];
  staffAccounts: StaffAccount[];
  isSlotTaken: (doctorId: string, date: string, slot: TimeSlot, excludeId?: string) => boolean;
  bookAppointment: (input: BookInput) => Promise<{ ok: boolean; error?: string; appointment?: ClinicAppointment }>;
  rescheduleAppointment: (
    id: string,
    target: { doctorId?: string; date?: string; timeSlot: TimeSlot },
  ) => { ok: boolean; error?: string };
  removeAppointment: (id: string) => void;
  updateAppointmentStatus: (id: string, status: AppointmentStatus) => void;
  saveClinicalNote: (aptId: string, diagnosis: string) => void;
  addFollowUp: (patientId: string, doctorName: string, department: Department, summary: string, dueDate: string) => void;
  toggleFollowUp: (id: string) => void;
  addStaffMember: (fullName: string, email: string, role: StaffAccount['role'], department: string) => void;
  toggleStaffActive: (id: string) => void;
}

const ClinicStoreContext = createContext<ClinicStoreValue | null>(null);

export function ClinicStoreProvider({ children }: { children: ReactNode }) {
  const [doctors] = useState<DoctorProfile[]>(INITIAL_DOCTORS);
  const [patients] = useState<PatientRecord[]>(INITIAL_PATIENTS);
  const [appointments, setAppointments] = useState<ClinicAppointment[]>(INITIAL_APPOINTMENTS);
  const [appointmentsError, setAppointmentsError] = useState<string | null>(null);
  const [followUps, setFollowUps] = useState<FollowUpTask[]>(INITIAL_FOLLOWUPS);
  const [staffAccounts, setStaffAccounts] = useState<StaffAccount[]>(INITIAL_STAFF);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    let active = true;

    getAppointments()
      .then((records) => {
        if (!active) return;
        const loaded = records.map((record): ClinicAppointment => {
          const patient = patients.find((item) => item.id === record.patientId);
          return {
            ...record,
            patientPortrait: patient?.portrait ?? 'q1',
            timeRangeLabel: slotRange(record.timeSlot),
          };
        });
        const loadedIds = new Set(loaded.map((appointment) => appointment.id));
        setAppointments((current) => [
          ...loaded,
          ...current.filter((appointment) => !loadedIds.has(appointment.id)),
        ]);
        setAppointmentsError(null);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setAppointmentsError(
          error instanceof Error ? error.message : 'Could not load appointments from the database.',
        );
      });

    return () => {
      active = false;
    };
  }, [patients]);

  function isSlotTaken(
    doctorId: string,
    date: string,
    slot: TimeSlot,
    excludeId?: string,
  ): boolean {
    return appointments.some(
      (a) =>
        a.id !== excludeId &&
        a.doctorId === doctorId &&
        a.date === date &&
        a.timeSlot === slot &&
        a.status !== 'Cancelled',
    );
  }

  function rescheduleAppointment(
    id: string,
    target: { doctorId?: string; date?: string; timeSlot: TimeSlot },
  ) {
    const existing = appointments.find((a) => a.id === id);
    if (!existing) return { ok: false, error: 'Appointment not found.' };

    const nextDocId = target.doctorId ?? existing.doctorId;
    const nextDate = target.date ?? existing.date;
    const nextSlot = target.timeSlot;

    if (isSlotTaken(nextDocId, nextDate, nextSlot, id)) {
      return {
        ok: false,
        error: 'Target time slot is already occupied for that clinician.',
      };
    }

    const doc = doctors.find((d) => d.id === nextDocId);
    setAppointments((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              doctorId: nextDocId,
              department: doc?.department ?? a.department,
              roomCode: doc?.room ?? a.roomCode,
              date: nextDate,
              timeSlot: nextSlot,
              timeRangeLabel: slotRange(nextSlot),
            }
          : a,
      ),
    );
    return { ok: true };
  }

  function removeAppointment(id: string) {
    setAppointments((prev) => prev.filter((a) => a.id !== id));
  }

  async function bookAppointment(input: BookInput) {
    if (!import.meta.env.DEV) {
      return {
        ok: false,
        error: 'Preview bookings are disabled in production. Sign in with a clinic account to book.',
      };
    }

    if (isSlotTaken(input.doctorId, input.date, input.timeSlot)) {
      return {
        ok: false,
        error: 'Double-booking prevented: that clinician slot is already occupied.',
      };
    }

    const pat = patients.find((p) => p.id === input.patientId) ?? patients[0];
    const doc = doctors.find((d) => d.id === input.doctorId) ?? doctors[0];
    const pending =
      Boolean(input.requireApproval) ||
      input.visitType.toLowerCase().includes('specialist');

    try {
      const record = await saveAppointment({
        patientId: pat.id,
        patientName: pat.fullName,
        patientInitials: pat.initials,
        doctorId: doc.id,
        department: doc.department,
        roomCode: doc.room,
        date: input.date,
        timeSlot: input.timeSlot,
        visitType: input.visitType,
        reminderChannel: input.reminderChannel,
        requireApproval: pending,
      });
      const created: ClinicAppointment = {
        ...record,
        patientPortrait: pat.portrait,
        timeRangeLabel: slotRange(record.timeSlot),
      };

      setAppointments((prev) => [created, ...prev]);
      setAppointmentsError(null);
      return { ok: true, appointment: created };
    } catch (error: unknown) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Could not save appointment to the database.',
      };
    }
  }

  function updateAppointmentStatus(id: string, status: AppointmentStatus) {
    setAppointments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status } : a)),
    );
  }

  function saveClinicalNote(aptId: string, diagnosis: string) {
    setAppointments((prev) =>
      prev.map((a) => (a.id === aptId ? { ...a, clinicalDiagnosis: diagnosis } : a)),
    );
  }

  function addFollowUp(
    patientId: string,
    doctorName: string,
    department: Department,
    summary: string,
    dueDate: string,
  ) {
    const pat = patients.find((p) => p.id === patientId) ?? patients[0];
    setFollowUps((prev) => [
      {
        id: `FU-${210 + prev.length}`,
        patientId: pat.id,
        patientName: pat.fullName,
        patientPortrait: pat.portrait,
        doctorName,
        department,
        actionSummary: summary.trim(),
        dueDate,
        completed: false,
      },
      ...prev,
    ]);
  }

  function toggleFollowUp(id: string) {
    setFollowUps((prev) =>
      prev.map((f) => (f.id === id ? { ...f, completed: !f.completed } : f)),
    );
  }

  function addStaffMember(
    fullName: string,
    email: string,
    role: StaffAccount['role'],
    department: string,
  ) {
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : fullName.slice(0, 2).toUpperCase();

    setStaffAccounts((prev) => [
      ...prev,
      {
        id: `STF-${106 + prev.length}`,
        fullName: fullName.trim(),
        initials,
        portrait: role === 'Clinician' ? 'q1' : 'q3',
        email: email.trim(),
        role,
        department,
        active: true,
      },
    ]);
  }

  function toggleStaffActive(id: string) {
    setStaffAccounts((prev) =>
      prev.map((s) => (s.id === id ? { ...s, active: !s.active } : s)),
    );
  }

  return (
    <ClinicStoreContext.Provider
      value={{
        doctors,
        patients,
        appointments,
        appointmentsError,
        followUps,
        staffAccounts,
        isSlotTaken,
        bookAppointment,
        rescheduleAppointment,
        removeAppointment,
        updateAppointmentStatus,
        saveClinicalNote,
        addFollowUp,
        toggleFollowUp,
        addStaffMember,
        toggleStaffActive,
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
