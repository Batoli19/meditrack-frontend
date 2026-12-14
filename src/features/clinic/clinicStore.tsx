import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { PortraitSlot } from '../../components/ClinicalAvatar';
import { api, explain } from './clinicApi';
import { dateKey, weekDates } from './calendarDates';
import { getInitials, labels, type UserRole } from '../auth/authTypes';
import type { ClinicUser } from '../auth/authTypes';
import type { DemoClinic } from '../demo/demoClinic';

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
  clinicName: string;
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
  diagnosis: string; // Strictly visible ONLY to Health care specialist role!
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
  | 'Missed'
  | 'Cancelled';

export type ClinicName = string;

export interface ClinicAppointment {
  servedKey?: number;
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
  clinicalDiagnosis?: string; // Health care specialist-only!
  clinicalNotes?: string; // Health care specialist-only!
  reminderChannel: 'Email' | 'SMS' | 'Call';
  status: AppointmentStatus;
}

export interface FollowUpTask {
  referral?: boolean;
  assignedId?: string;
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
  appointmentId: string;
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
  status: 'Queued' | 'Sending' | 'Failed' | 'Sent' | 'Logged';
  sentAt: string;
}

export interface StaffAccount {
  id: string;
  fullName: string;
  initials: string;
  portrait: PortraitSlot;
  email: string;
  role: 'Reception' | 'Health care specialist' | 'Manager' | 'Administrator';
  department: string;
  active: boolean;
}

export const TODAY_ISO = dateKey(new Date());
export const ACTIVE_WEEK_DATES = weekDates(TODAY_ISO).map((iso) => {
  const date = new Date(iso + 'T12:00:00');
  const short = date.toLocaleDateString('en-GB', { weekday: 'short' });
  return {
    iso,
    short,
    dayNum: date.getDate(),
    label: short + ' ' + date.getDate(),
    isToday: iso === TODAY_ISO,
  };
});

export interface BookInput {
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

export interface QuickPatientInput {
  fullName: string;
  phone: string;
  dateOfBirth: string;
  nationalId: string;
  email?: string;
}

export interface Snapshot {
  clinics: string[];
  doctors: DoctorProfile[];
  appointments: ClinicAppointment[];
  patients: PatientRecord[];
  clinicalRecords: ClinicalRecordEntry[];
  staffAccounts: StaffAccount[];
  followUps: FollowUpTask[];
  reminderLogs: ReminderLogEntry[];
  reservations: Pick<ClinicAppointment, 'doctorId' | 'date' | 'timeSlot'>[];
  audit: { id: string; actor: string; target: string; action: string; date: string }[];
  mailEnabled: boolean;
}
function normalize(raw: Snapshot): Snapshot {
  const clinicalRecords = raw.clinicalRecords ?? [];
  const appointments = (raw.appointments ?? []).map((a) => ({
    ...a,
    clinicalDiagnosis: clinicalRecords.find(
      (e) => e.appointmentId === a.id && e.category === 'Diagnosis',
    )?.content,
  }));
  return {
    ...raw,
    appointments,
    clinicalRecords,
    clinics: raw.clinics ?? [],
    doctors: (raw.doctors ?? []).map((d) => ({ ...d, initials: getInitials(d.name) })),
    patients: (raw.patients ?? []).map((p) => ({
      ...p,
      initials: getInitials(p.fullName),
      diagnosis:
        clinicalRecords.find((e) => e.patientId === p.id && e.category === 'Diagnosis')
          ?.content ?? '',
      careStage: appointments.some(
        (a) => a.patientId === p.id && a.status === 'Checked In',
      )
        ? 'Checked In'
        : 'Consultation',
    })),
    followUps: raw.followUps ?? [],
    reminderLogs: raw.reminderLogs ?? [],
    reservations: raw.reservations ?? [],
    audit: raw.audit ?? [],
    staffAccounts: (raw.staffAccounts ?? []).map((a) => ({
      ...a,
      initials: getInitials(a.fullName),
      role: labels[a.role as unknown as UserRole] as StaffAccount['role'],
    })),
  };
}
type Result = {
  ok: boolean;
  error?: string;
  appointment?: ClinicAppointment;
  patient?: PatientRecord;
};
export type InvitationStatus = 'sent' | 'failed' | 'unavailable';
export type StaffInput = {
  fullName: string;
  email: string;
  role: Exclude<UserRole, 'patient'>;
  department: string;
  password?: string;
};
export type Change =
  | ['book', BookInput]
  | ['reschedule', { id: string; doctorId?: string; date?: string; timeSlot: TimeSlot }]
  | ['status', { id: string; status: AppointmentStatus; reason?: string; doctorId?: string }]
  | ['duty', { id: string; dutyStatus: DoctorProfile['dutyStatus'] }]
  | ['profile', Partial<PatientRecord>]
  | ['record', { id?: string; patientId?: string; content: string; category: ClinicalRecordEntry['category'] }]
  | ['followUp' | 'refer', Partial<FollowUpTask> & { patientId: string; content: string; dueDate: string }]
  | ['finish', { id: string }]
  | ['contact', { id: string; channel: ReminderLogEntry['channel'] }]
  | ['walkIn', QuickPatientInput];

interface Workspace {
  user: ClinicUser;
  signOut: () => void;
  demo?: { clinic: DemoClinic; selectRole: (role: UserRole) => void };
}

function useData({ user, signOut, demo }: Workspace) {
  const [error, setError] = useState('');
  const [snapshot, setSnapshot] = useState<Snapshot | null>(() => demo?.clinic.snapshot(user.role) ?? null);
  const generation = useRef(0);
  async function refresh() {
    const version = ++generation.current;
    const next = demo ? demo.clinic.snapshot(user.role) : normalize(await api<Snapshot>('/appointments'));
    if (version === generation.current) setSnapshot(next);
    return next;
  }
  useEffect(() => {
    if (demo) return;
    const reload = () => {
      if (!document.hidden) refresh().catch((err) => setError(explain(err)));
    };
    reload();
    window.addEventListener('focus', reload);
    document.addEventListener('visibilitychange', reload);
    const timer = window.setInterval(reload, 30000);
    return () => {
      generation.current++;
      clearInterval(timer);
      window.removeEventListener('focus', reload);
      document.removeEventListener('visibilitychange', reload);
    };
  }, []);
  async function change(...args: Change): Promise<Result> {
    setError('');
    try {
      const id = demo
        ? demo.clinic.change(user, ...args)
        : (await api<{ id: string }>('/appointments/' + args[0], args[1])).id;
      const data = await refresh();
      return {
        ok: true,
        appointment: data.appointments.find((a) => a.id === id),
        patient: data.patients.find((p) => p.id === id),
      };
    } catch (err) {
      const message = explain(err);
      setError(message);
      void refresh().catch(() => undefined);
      return { ok: false, error: message };
    }
  }
  function isSlotTaken(
    doctorId: string,
    date: string,
    timeSlot: TimeSlot,
    excludeId?: string,
  ) {
    const provider = snapshot?.doctors.find((d) => d.id === doctorId);
    if (
      !provider ||
      provider.dutyStatus === 'On Leave' ||
      (provider.dutyStatus === 'Afternoon Only' && timeSlot.endsWith('AM'))
    )
      return true;
    const match = (a: Snapshot['reservations'][number]) =>
      a.doctorId === doctorId && a.date === date && a.timeSlot === timeSlot;
    if (excludeId && snapshot?.appointments.some((a) => a.id === excludeId && match(a)))
      return false;
    return Boolean(snapshot?.reservations.some(match));
  }
  const updateAppointmentStatus = (
    id: string,
    status: AppointmentStatus,
    reason?: string,
  ) => change('status', { id, status, reason });
  const value = snapshot && {
    ...snapshot,
    user, signOut, demo,
    async createStaff(input: StaffInput) {
      if (demo) {
        demo.clinic.addStaff(input);
        await refresh();
        return;
      }
      const result = await api<{ invitation: InvitationStatus }>('/admin/staff',
        { ...input, sendInvitation: true });
      await refresh().catch(() => setError('Account created. Refresh the staff list.'));
      return result.invitation;
    },
    async resendInvitation(id: string) {
      if (demo) return;
      const result = await api<{ invitation: InvitationStatus }>('/admin/staff/' + id + '/invitation', {});
      return result.invitation;
    },
    async setStaffActive(id: string, active: boolean) {
      if (demo) demo.clinic.setStaffActive(id, active);
      else await api('/admin/staff/' + id + '/' + (active ? 'activate' : 'deactivate'), {});
      await refresh();
    },
    isSlotTaken,
    appointmentsError: error || null,
    bookAppointment: (input: BookInput) => change('book', input),
    rescheduleAppointment: (
      id: string,
      target: { doctorId?: string; date?: string; timeSlot: TimeSlot },
    ) => change('reschedule', { id, ...target }),
    removeAppointment: (id: string) => updateAppointmentStatus(id, 'Cancelled'),
    updateAppointmentStatus,
    cancelAppointment: (id: string, reason: string, _late: boolean) =>
      updateAppointmentStatus(id, 'Cancelled', reason),
    approveRequest: (id: string, doctorId?: string) =>
      change('status', { id, status: 'Scheduled', doctorId }),
    updateDoctorDutyStatus: (id: string, dutyStatus: DoctorProfile['dutyStatus']) =>
      change('duty', { id, dutyStatus }),
    updatePatientProfile: (_id: string, patch: Partial<PatientRecord>) =>
      change('profile', patch),
    saveClinicalNote: (id: string, content: string) =>
      change('record', { id, content, category: 'Diagnosis' }),
    addClinicalRecord: (
      patientId: string,
      _name: string,
      category: ClinicalRecordEntry['category'],
      content: string,
    ) => change('record', { patientId, category, content }),
    addFollowUp: (
      patientId: string,
      _name: string,
      _dept: Department,
      content: string,
      dueDate: string,
      meta?: Partial<FollowUpTask>,
    ) => {
      const referral =
        user?.role === 'clinician' && meta?.assignedTo && meta.assignedTo !== user.id;
      return change(referral ? 'refer' : 'followUp', {
        patientId,
        content,
        dueDate,
        ...meta,
        assignedId: meta?.assignedTo,
      });
    },
    toggleFollowUp: (id: string) => change('finish', { id }),
    logReminder: (
      id: string,
      channel: ReminderLogEntry['channel'],
      _note?: Partial<ReminderLogEntry>,
    ) => change('contact', { id, channel }),
    registerQuickPatient: (input: QuickPatientInput) => change('walkIn', input),
  };
  return { value, error, setError, refresh };
}
const Context = createContext<ReturnType<typeof useData>['value']>(null);
export function ClinicStoreProvider({ children, ...workspace }: Workspace & { children: ReactNode }) {
  const { value, error, setError, refresh } = useData(workspace);
  if (!value)
    return (
      <main style={{ padding: '3rem' }}>
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button
              onClick={() => {
                setError('');
                void refresh().catch((err) => setError(explain(err)));
              }}
            >
              Retry
            </button>
            <button onClick={workspace.signOut}>Log out</button>
          </>
        ) : (
          <p role="status">Loading…</p>
        )}
      </main>
    );
  return (
    <Context.Provider value={value}>
      {children}
      {error && (
        <button
          role="alert"
          onClick={() => setError('')}
          style={{
            position: 'fixed',
            top: 12,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 99999,
            background: '#222',
            color: 'white',
            borderRadius: 20,
            padding: '1rem',
          }}
        >
          {error} ×
        </button>
      )}
    </Context.Provider>
  );
}
export function useClinicStore() {
  const store = useContext(Context);
  if (!store) throw new Error('ClinicStoreProvider is missing.');
  return store;
}
