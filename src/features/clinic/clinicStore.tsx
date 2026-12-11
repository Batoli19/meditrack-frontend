import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { PortraitSlot } from '../../components/ClinicalAvatar';
import { getAppointments, saveAppointment } from './clinicApi';
import { dateKey } from './calendarDates';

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
  '12:00 PM',
  '01:00 PM',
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
  dutyStatus: 'On Duty' | 'In Consultation' | 'Available' | 'On Leave' | 'Afternoon Only';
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
  dashboardRemindersEnabled?: boolean;
  emailRemindersEnabled?: boolean;
}

export type AppointmentStatus =
  | 'Scheduled'
  | 'Completed'
  | 'Pending'
  | 'Checked In'
  | 'Cancelled';

export const CLINICS = [
  'Central Community Clinic',
  'Gaborone West Clinic',
  'Broadhurst Health Post',
] as const;

export type ClinicName = (typeof CLINICS)[number];

export interface ClinicAppointment {
  id: string;
  patientId: string;
  patientName: string;
  patientPortrait: PortraitSlot;
  patientInitials: string;
  doctorId: string;
  department: Department;
  roomCode: string;
  clinicName?: string;
  bookingChannel?: 'Online' | 'Phone' | 'Walk-in';
  date: string; // YYYY-MM-DD
  timeSlot: TimeSlot;
  timeRangeLabel: string;
  visitType: string;
  reasonForRequest?: string;
  declineReason?: string;
  cancellationReason?: string;
  isLateCancellation?: boolean;
  linkedFollowUpId?: string;
  clinicalDiagnosis?: string; // Clinician-only!
  clinicalNotes?: string;     // Clinician-only!
  reminderChannel: 'Email' | 'SMS' | 'Call';
  status: AppointmentStatus;
}

export interface FollowUpTask {
  id: string;
  patientId: string;
  patientName: string;
  patientPortrait: PortraitSlot;
  doctorName: string;
  department: Department;
  followUpType?: 'Review visit' | 'Test' | 'Phone call';
  assignedTo?: string;
  requiresAppointment?: boolean;
  actionSummary: string;
  dueDate: string;
  completed: boolean;
}

export interface ClinicalRecordEntry {
  id: string;
  patientId: string;
  authorName: string;
  category: 'History' | 'Diagnosis' | 'Test Result';
  content: string;
  createdAt: string;
}

export interface ReminderLogEntry {
  id: string;
  appointmentId: string;
  patientName: string;
  contactTarget: string;
  subject: string;
  channel: 'SMS' | 'Email' | 'Call';
  status: 'Delivered' | 'Answered' | 'Sent' | 'Logged';
  sentAt: string;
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
    portrait: '/assets/people/doc-dube.jpg',
    department: 'Cardiology',
    specialty: 'Cardiologist',
    room: 'H00104',
    dutyStatus: 'On Duty',
  },
  {
    id: 'doc-moagi',
    name: 'Dr. Lerato Moagi',
    initials: 'LM',
    portrait: '/assets/people/doc-moagi.jpg',
    department: 'Pediatrics',
    specialty: 'Pediatrician',
    room: 'H00108',
    dutyStatus: 'In Consultation',
  },
  {
    id: 'doc-molefe',
    name: 'Dr. Thabo Molefe',
    initials: 'TM',
    portrait: '/assets/people/doc-molefe.jpg',
    department: 'Orthopedics',
    specialty: 'Orthopedic Surgeon',
    room: 'H00202',
    dutyStatus: 'On Duty',
  },
  {
    id: 'doc-ndlovu',
    name: 'Dr. Amara Ndlovu',
    initials: 'AN',
    portrait: '/assets/people/doc-ndlovu.jpg',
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
    portrait: '/assets/people/pat-naledi.jpg',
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
    portrait: '/assets/people/pat-kagiso.jpg',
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
    portrait: '/assets/people/pat-boitumelo.jpg',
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
    portrait: '/assets/people/pat-thato.jpg',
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
    portrait: '/assets/people/pat-lesedi.jpg',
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
    portrait: '/assets/people/pat-mpho.jpg',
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
    portrait: '/assets/people/doc-dube.jpg',
    email: 'dr.dube@mediclinic.bw',
    role: 'Clinician',
    department: 'Cardiology',
    active: true,
  },
  {
    id: 'STF-102',
    fullName: 'Sarah Molefe',
    initials: 'SM',
    portrait: '/assets/people/staff-sarah.jpg',
    email: 'sarah.molefe@mediclinic.bw',
    role: 'Reception',
    department: 'Front Desk',
    active: true,
  },
  {
    id: 'STF-103',
    fullName: 'Dr. Lerato Moagi',
    initials: 'LM',
    portrait: '/assets/people/doc-moagi.jpg',
    email: 'dr.moagi@mediclinic.bw',
    role: 'Clinician',
    department: 'Pediatrics',
    active: true,
  },
  {
    id: 'STF-104',
    fullName: 'Neo Phiri',
    initials: 'NP',
    portrait: '/assets/people/staff-neo.jpg',
    email: 'neo.phiri@mediclinic.bw',
    role: 'Manager',
    department: 'Clinic Operations',
    active: true,
  },
  {
    id: 'STF-105',
    fullName: 'Emily Mokoena',
    initials: 'EM',
    portrait: '/assets/people/pat-lesedi.jpg',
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
    '12:00 PM': '12:00 PM - 12:30 PM',
    '01:00 PM': '01:00 PM - 01:30 PM',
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
    patientPortrait: '/assets/people/pat-boitumelo.jpg',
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
    patientPortrait: '/assets/people/pat-kagiso.jpg',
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
    patientPortrait: '/assets/people/pat-thato.jpg',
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
    patientPortrait: '/assets/people/pat-mpho.jpg',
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
    patientPortrait: '/assets/people/pat-naledi.jpg',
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
    patientPortrait: '/assets/people/pat-lesedi.jpg',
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
    patientPortrait: '/assets/people/pat-kagiso.jpg',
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
    patientPortrait: '/assets/people/pat-naledi.jpg',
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
    patientPortrait: '/assets/people/pat-thato.jpg',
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
    patientPortrait: '/assets/people/pat-mpho.jpg',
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
    patientPortrait: '/assets/people/pat-boitumelo.jpg',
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
    patientPortrait: '/assets/people/pat-naledi.jpg',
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
    patientPortrait: '/assets/people/pat-kagiso.jpg',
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
    patientPortrait: '/assets/people/pat-mpho.jpg',
    doctorName: 'Dr. Amara Ndlovu',
    department: 'General Care',
    actionSummary: 'Send email reminder ahead of physiotherapy review',
    dueDate: '2026-10-24',
    completed: true,
  },
];

const INITIAL_REMINDER_LOGS: ReminderLogEntry[] = [
  {
    id: 'REM-101',
    appointmentId: 'APT-101',
    patientName: 'Naledi Mokoena',
    contactTarget: '+267 71 234 567',
    subject: '24-hour SMS reminder for Routine Heart Checkup (09:00 AM)',
    channel: 'SMS',
    status: 'Delivered',
    sentAt: '08:15 AM',
  },
  {
    id: 'REM-102',
    appointmentId: 'APT-102',
    patientName: 'Kagiso Matlou',
    contactTarget: '+267 72 881 402',
    subject: 'Phone confirmation for Diabetes & Cardiac Review (10:00 AM)',
    channel: 'Call',
    status: 'Answered',
    sentAt: '08:30 AM',
  },
  {
    id: 'REM-103',
    appointmentId: 'APT-103',
    patientName: 'Boitumelo Tau',
    contactTarget: 'boitumelo.tau@mail.bw',
    subject: 'Appointment confirmation — Follow-up Screening with Dr. Moagi',
    channel: 'Email',
    status: 'Delivered',
    sentAt: '08:42 AM',
  },
  {
    id: 'REM-104',
    appointmentId: 'APT-104',
    patientName: 'Lesedi Molefe',
    contactTarget: 'lesedi.molefe@mail.bw',
    subject: 'Reminder: Family Wellness Consultation at 10:00 AM',
    channel: 'Email',
    status: 'Delivered',
    sentAt: '09:05 AM',
  },
  {
    id: 'REM-105',
    appointmentId: 'APT-106',
    patientName: 'Mpho Rasebotsa',
    contactTarget: '+267 74 510 229',
    subject: 'SMS arrival reminder for Annual Wellness Check (11:00 AM)',
    channel: 'SMS',
    status: 'Delivered',
    sentAt: '09:20 AM',
  },
];

const INITIAL_CLINICAL_RECORDS: ClinicalRecordEntry[] = [
  {
    id: 'CR-401',
    patientId: 'PT-2026-001',
    authorName: 'Dr. Kabelo Dube',
    category: 'Diagnosis',
    content: 'Stage 1 essential hypertension — responding well to lifestyle adjustments and morning checkups.',
    createdAt: '2026-10-12',
  },
  {
    id: 'CR-402',
    patientId: 'PT-2026-001',
    authorName: 'Dr. Kabelo Dube',
    category: 'Test Result',
    content: 'Resting ECG sinus rhythm normal; ambulatory BP average 128/80 mmHg.',
    createdAt: '2026-10-19',
  },
  {
    id: 'CR-403',
    patientId: 'PT-2026-002',
    authorName: 'Dr. Thabo Molefe',
    category: 'History',
    content: 'Type 2 diabetes mellitus (diet + metformin) — referred for annual cardiac and mobility review.',
    createdAt: '2026-10-15',
  },
];

interface BookInput {
  patientId: string;
  doctorId: string;
  clinicName?: string;
  bookingChannel?: 'Online' | 'Phone' | 'Walk-in';
  date: string;
  timeSlot: TimeSlot;
  visitType: string;
  reasonForRequest?: string;
  linkedFollowUpId?: string;
  reminderChannel: 'Email' | 'SMS';
  requireApproval?: boolean;
}

interface QuickPatientInput {
  fullName: string;
  phone: string;
  dateOfBirth: string;
  nationalId: string;
  email?: string;
}

interface ClinicStoreValue {
  doctors: DoctorProfile[];
  patients: PatientRecord[];
  appointments: ClinicAppointment[];
  appointmentsError: string | null;
  followUps: FollowUpTask[];
  clinicalRecords: ClinicalRecordEntry[];
  reminderLogs: ReminderLogEntry[];
  staffAccounts: StaffAccount[];
  isSlotTaken: (doctorId: string, date: string, slot: TimeSlot, excludeId?: string) => boolean;
  bookAppointment: (input: BookInput) => Promise<{ ok: boolean; error?: string; appointment?: ClinicAppointment }>;
  rescheduleAppointment: (
    id: string,
    target: { doctorId?: string; date?: string; timeSlot: TimeSlot },
  ) => { ok: boolean; error?: string };
  removeAppointment: (id: string) => void;
  updateAppointmentStatus: (id: string, status: AppointmentStatus, declineReason?: string) => void;
  cancelAppointment: (id: string, reason: string, isLate: boolean) => void;
  approveRequest: (id: string, doctorId?: string) => { ok: boolean; error?: string };
  updateDoctorDutyStatus: (doctorId: string, dutyStatus: DoctorProfile['dutyStatus']) => void;
  updatePatientProfile: (
    patientId: string,
    patch: Partial<Pick<PatientRecord, 'phone' | 'email' | 'reminderChannel' | 'dashboardRemindersEnabled' | 'emailRemindersEnabled'>>,
  ) => void;
  saveClinicalNote: (aptId: string, diagnosis: string) => void;
  addClinicalRecord: (
    patientId: string,
    authorName: string,
    category: ClinicalRecordEntry['category'],
    content: string,
  ) => void;
  addFollowUp: (
    patientId: string,
    doctorName: string,
    department: Department,
    summary: string,
    dueDate: string,
    meta?: { followUpType?: FollowUpTask['followUpType']; assignedTo?: string; requiresAppointment?: boolean },
  ) => void;
  toggleFollowUp: (id: string) => void;
  logReminder: (
    appointmentId: string,
    channel: ReminderLogEntry['channel'],
    customNote?: { patientName?: string; contactTarget?: string; subject?: string },
  ) => void;
  registerQuickPatient: (input: QuickPatientInput) => { ok: boolean; error?: string; patient?: PatientRecord };
  addStaffMember: (fullName: string, email: string, role: StaffAccount['role'], department: string) => void;
  toggleStaffActive: (id: string) => void;
}

const ClinicStoreContext = createContext<ClinicStoreValue | null>(null);

export function ClinicStoreProvider({ children }: { children: ReactNode }) {
  const [doctors, setDoctors] = useState<DoctorProfile[]>(INITIAL_DOCTORS);
  const [patients, setPatients] = useState<PatientRecord[]>(INITIAL_PATIENTS);
  const [appointments, setAppointments] = useState<ClinicAppointment[]>(INITIAL_APPOINTMENTS);
  const [appointmentsError, setAppointmentsError] = useState<string | null>(null);
  const [followUps, setFollowUps] = useState<FollowUpTask[]>(INITIAL_FOLLOWUPS);
  const [clinicalRecords, setClinicalRecords] = useState<ClinicalRecordEntry[]>(INITIAL_CLINICAL_RECORDS);
  const [reminderLogs, setReminderLogs] = useState<ReminderLogEntry[]>(INITIAL_REMINDER_LOGS);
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
      .catch(() => {
        if (!active) return;
        // Silently keep clean local clinic data when local API server is not started
        setAppointmentsError(null);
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

    if (import.meta.env.DEV) {
      try {
        const record = await saveAppointment({
          patientId: pat.id,
          patientName: pat.fullName,
          patientInitials: pat.initials,
          doctorId: doc.id,
          department: doc.department,
          roomCode: doc.room,
          clinicName: input.clinicName ?? CLINICS[0],
          bookingChannel: input.bookingChannel ?? 'Online',
          date: input.date,
          timeSlot: input.timeSlot,
          visitType: input.visitType,
          reasonForRequest: input.reasonForRequest,
          reminderChannel: input.reminderChannel,
          requireApproval: pending,
        });
        const created: ClinicAppointment = {
          ...record,
          clinicName: input.clinicName ?? CLINICS[0],
          bookingChannel: input.bookingChannel ?? 'Online',
          reasonForRequest: input.reasonForRequest,
          patientPortrait: pat.portrait,
          timeRangeLabel: slotRange(record.timeSlot),
        };

        setAppointments((prev) => [created, ...prev]);
        setAppointmentsError(null);
        return { ok: true, appointment: created };
      } catch {
        // Fallback to local prototype state when backend server is offline
      }
    }

    const localCreated: ClinicAppointment = {
      id: `APT-${200 + appointments.length + 1}`,
      patientId: pat.id,
      patientName: pat.fullName,
      patientPortrait: pat.portrait,
      patientInitials: pat.initials,
      doctorId: doc.id,
      department: doc.department,
      roomCode: doc.room,
      clinicName: input.clinicName ?? CLINICS[0],
      bookingChannel: input.bookingChannel ?? 'Online',
      date: input.date,
      timeSlot: input.timeSlot,
      timeRangeLabel: slotRange(input.timeSlot),
      visitType: input.visitType,
      reasonForRequest: input.reasonForRequest,
      linkedFollowUpId: input.linkedFollowUpId,
      reminderChannel: input.reminderChannel,
      status: pending ? 'Pending' : 'Scheduled',
    };
    setAppointments((prev) => [localCreated, ...prev]);
    if (input.linkedFollowUpId) {
      setFollowUps((prev) =>
        prev.map((f) => (f.id === input.linkedFollowUpId ? { ...f, completed: true } : f)),
      );
    }
    return { ok: true, appointment: localCreated };
  }

  function cancelAppointment(id: string, reason: string, isLate: boolean) {
    setAppointments((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              status: 'Cancelled',
              cancellationReason: reason,
              isLateCancellation: isLate,
            }
          : a,
      ),
    );
  }

  function updateDoctorDutyStatus(
    doctorId: string,
    dutyStatus: DoctorProfile['dutyStatus'],
  ) {
    setDoctors((prev) =>
      prev.map((d) => (d.id === doctorId ? { ...d, dutyStatus } : d)),
    );
  }

  function updatePatientProfile(
    patientId: string,
    patch: Partial<Pick<PatientRecord, 'phone' | 'email' | 'reminderChannel' | 'dashboardRemindersEnabled' | 'emailRemindersEnabled'>>,
  ) {
    setPatients((prev) =>
      prev.map((p) => (p.id === patientId ? { ...p, ...patch } : p)),
    );
  }

  function updateAppointmentStatus(
    id: string,
    status: AppointmentStatus,
    declineReason?: string,
  ) {
    setAppointments((prev) =>
      prev.map((a) =>
        a.id === id
          ? { ...a, status, ...(declineReason ? { declineReason } : {}) }
          : a,
      ),
    );
  }

  function approveRequest(id: string, doctorId?: string) {
    const existing = appointments.find((a) => a.id === id);
    if (!existing) return { ok: false, error: 'Request not found.' };
    const nextDocId = doctorId ?? existing.doctorId;
    if (isSlotTaken(nextDocId, existing.date, existing.timeSlot, id)) {
      return {
        ok: false,
        error: 'Conflict detected: that clinician already has a booking at that time.',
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
              status: 'Scheduled',
            }
          : a,
      ),
    );
    return { ok: true };
  }

  function saveClinicalNote(aptId: string, diagnosis: string) {
    setAppointments((prev) =>
      prev.map((a) => (a.id === aptId ? { ...a, clinicalDiagnosis: diagnosis } : a)),
    );
  }

  function addClinicalRecord(
    patientId: string,
    authorName: string,
    category: ClinicalRecordEntry['category'],
    content: string,
  ) {
    const trimmed = content.trim();
    if (!trimmed) return;
    setClinicalRecords((prev) => [
      {
        id: `CR-${410 + prev.length}`,
        patientId,
        authorName,
        category,
        content: trimmed,
        createdAt: dateKey(new Date()),
      },
      ...prev,
    ]);
  }

  function addFollowUp(
    patientId: string,
    doctorName: string,
    department: Department,
    summary: string,
    dueDate: string,
    meta?: {
      followUpType?: FollowUpTask['followUpType'];
      assignedTo?: string;
      requiresAppointment?: boolean;
    },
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
        followUpType: meta?.followUpType ?? 'Review visit',
        assignedTo: meta?.assignedTo ?? 'Sarah Molefe · Reception',
        requiresAppointment: meta?.requiresAppointment ?? true,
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

  function logReminder(
    appointmentId: string,
    channel: ReminderLogEntry['channel'],
    customNote?: { patientName?: string; contactTarget?: string; subject?: string },
  ) {
    const apt = appointments.find((a) => a.id === appointmentId);
    const pat = apt ? patients.find((p) => p.id === apt.patientId) : undefined;
    const target =
      customNote?.contactTarget ??
      (channel === 'Email' ? pat?.email ?? 'patient@mail.bw' : pat?.phone ?? '+267 71 000 000');
    const subject =
      customNote?.subject ??
      `${channel} reminder for ${apt?.visitType ?? 'Clinic Visit'} (${apt?.timeSlot ?? 'Scheduled'})`;

    setReminderLogs((prev) => [
      {
        id: `REM-${110 + prev.length + 1}`,
        appointmentId,
        patientName: customNote?.patientName ?? apt?.patientName ?? 'Clinic Patient',
        contactTarget: target,
        subject,
        channel,
        status: 'Logged',
        sentAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
      ...prev,
    ]);
  }

  function registerQuickPatient(input: QuickPatientInput) {
    const cleanPhone = input.phone.replace(/\s+/g, '');
    const cleanId = input.nationalId.trim();
    const dup = patients.find(
      (p) =>
        p.phone.replace(/\s+/g, '') === cleanPhone ||
        (cleanId && p.nationalId.toLowerCase() === cleanId.toLowerCase()),
    );
    if (dup) {
      return {
        ok: false,
        error: `Possible duplicate detected: ${dup.fullName} (${dup.id}) already matches that phone or ID.`,
      };
    }
    const parts = input.fullName.trim().split(/\s+/).filter(Boolean);
    const initials =
      parts.length >= 2
        ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
        : input.fullName.slice(0, 2).toUpperCase();
    const created: PatientRecord = {
      id: `PT-2026-0${patients.length + 1}`,
      roomCode: `H000${20 + patients.length}`,
      fullName: input.fullName.trim(),
      initials,
      portrait: 'q3',
      email: input.email?.trim() || `${initials.toLowerCase()}@patient.bw`,
      phone: input.phone.trim(),
      age: 32,
      dateOfBirth: input.dateOfBirth || '1994-05-12',
      nationalId: cleanId || `OM-${700000 + patients.length}`,
      diagnosis: 'Initial intake — awaiting clinician consultation',
      careStage: 'Consultation',
      reminderChannel: 'SMS',
    };
    setPatients((prev) => [created, ...prev]);
    return { ok: true, patient: created };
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
        clinicalRecords,
        reminderLogs,
        staffAccounts,
        isSlotTaken,
        bookAppointment,
        rescheduleAppointment,
        removeAppointment,
        updateAppointmentStatus,
        cancelAppointment,
        approveRequest,
        updateDoctorDutyStatus,
        updatePatientProfile,
        saveClinicalNote,
        addClinicalRecord,
        addFollowUp,
        toggleFollowUp,
        logReminder,
        registerQuickPatient,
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
