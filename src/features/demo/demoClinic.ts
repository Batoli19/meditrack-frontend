import { getInitials, labels, type ClinicUser, type UserRole } from '../auth/authTypes';
import { dateKey } from '../clinic/calendarDates';
import type {
  BookInput, Change, ClinicAppointment, DoctorProfile, PatientRecord,
  QuickPatientInput, Snapshot, StaffAccount, StaffInput,
} from '../clinic/clinicStore';

const clinicName = 'Central Community Clinic';
const names: Record<UserRole, string> = {
  patient: 'Naledi Mokoena', reception: 'Sarah Molefe', clinician: 'Dr Kabelo Dube',
  manager: 'Neo Phiri', admin: 'Emily Mokoena',
};
const email = (id: string) => id + '@example.test';
function day(offset: number) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return dateKey(date);
}
function patient(id: string, input: QuickPatientInput): PatientRecord {
  return {
    ...input, id, email: input.email ?? '', initials: getInitials(input.fullName),
    portrait: id === 'patient' ? 'q3' : '', diagnosis: '', careStage: 'Consultation',
    age: new Date().getFullYear() - Number(input.dateOfBirth.slice(0, 4)) -
      Number(day(0).slice(5) < input.dateOfBirth.slice(5)),
    reminderChannel: 'Email', dashboardRemindersEnabled: true, emailRemindersEnabled: false,
    roomCode: '01',
  };
}
function required<T>(value: T | undefined): T {
  if (!value) throw new Error('Select an available record.');
  return value;
}
const reserved = (visit: ClinicAppointment) => !['Cancelled', 'Missed'].includes(visit.status);

// One instance per demo visit. No API, credentials or persistent records.
export class DemoClinic {
  private sequence = 0;
  private nextId() { return 'demo-' + ++this.sequence; }
  private doctors: DoctorProfile[] = [
    { id: 'clinician', name: names.clinician, clinicName, initials: 'KD', portrait: 'q1',
      department: 'General Care', specialty: 'General Care', room: '01', dutyStatus: 'Available' },
    { id: 'second', name: 'Dr Amantle Moagi', clinicName, initials: 'AM', portrait: 'q2',
      department: 'Cardiology', specialty: 'Cardiology', room: '02', dutyStatus: 'On Duty' },
  ];
  private patients = [
    patient('patient', { fullName: names.patient, email: email('patient'), phone: '00000001',
      dateOfBirth: '1997-08-04', nationalId: 'DEMO-01' }),
    patient('other', { fullName: 'Tumi Keba', email: email('tumi'), phone: '00000002',
      dateOfBirth: '1988-02-12', nationalId: 'DEMO-02' }),
  ];
  private appointments: ClinicAppointment[] = [];
  private staff: StaffAccount[] = [];
  private records: Snapshot['clinicalRecords'] = [];
  private tasks: Snapshot['followUps'] = [];
  private logs: Snapshot['reminderLogs'] = [];
  private audit: Snapshot['audit'] = [];

  constructor() {
    for (const role of ['admin', 'manager', 'reception', 'clinician'] as const) {
      this.staff.push({ id: role, role: labels[role] as StaffAccount['role'], fullName: names[role],
        email: email(role), initials: getInitials(names[role]), active: true, department: 'General Care', portrait: '' });
    }
    this.staff.push({ id: 'second', role: 'Health care specialist', fullName: this.doctors[1].name,
      email: email('second'), initials: 'AM', active: true, department: 'Cardiology', portrait: 'q2' });
    const base = { doctorId: 'clinician', patientId: 'patient', reminderChannel: 'Email',
      bookingChannel: 'Online', visitType: 'General Consultation' } as const;
    this.book({ ...base, date: day(1), timeSlot: '10:00 AM' }, 'Scheduled');
    this.book({ ...base, date: day(2), timeSlot: '02:30 PM', visitType: 'Follow-up' }, 'Pending');
    this.book({ ...base, patientId: 'other', date: day(0), timeSlot: '09:30 AM' }, 'Checked In');
    this.book({ ...base, doctorId: 'second', patientId: 'other', date: day(0), timeSlot: '03:00 PM' }, 'Scheduled');
    this.book({ ...base, date: day(-1), timeSlot: '11:00 AM' }, 'Completed');
    this.change(this.user('clinician'), 'followUp', {
      patientId: 'patient', content: 'Arrange a review visit', dueDate: day(3), requiresAppointment: true,
    });
  }

  user(role: UserRole): ClinicUser {
    return { id: role, fullName: names[role], role, roleLabel: labels[role],
      identifier: email(role), initials: getInitials(names[role]), workspaceName: clinicName, clinicName };
  }

  snapshot(role: UserRole): Snapshot {
    const visits = this.appointments.filter(a => {
      if (role === 'patient') return a.patientId === role;
      if (role === 'clinician') return a.doctorId === role;
      return role === 'manager' || role === 'reception';
    });
    const patients = this.patients.filter(p => role === 'reception' ||
      (role === 'patient' && p.id === role) ||
      (role === 'clinician' && visits.some(a => a.patientId === p.id)));
    return {
      clinics: [clinicName], doctors: this.doctors.filter(d => this.staff.some(s => s.id === d.id && s.active)),
      patients: role === 'clinician' ? patients.map(p => ({
        ...p, diagnosis: this.records.find(r => r.patientId === p.id && r.category === 'Diagnosis')?.content ?? '',
      })) : patients,
      appointments: role === 'clinician' ? visits.map(a => ({
        ...a, clinicalDiagnosis: this.records.find(r => r.appointmentId === a.id && r.category === 'Diagnosis')?.content,
      })) : role === 'manager' ? visits.map(a => ({
        ...a, patientName: '', patientId: '', patientInitials: '', patientPortrait: '', reasonForRequest: undefined,
      })) : visits,
      reservations: this.appointments.filter(reserved).map(({ doctorId, date, timeSlot }) => ({ doctorId, date, timeSlot })),
      staffAccounts: role === 'admin' ? this.staff : [],
      audit: role === 'admin' || role === 'manager' ? this.audit : [],
      clinicalRecords: role === 'clinician' ? this.records : [],
      reminderLogs: role === 'reception' ? this.logs : [],
      followUps: role === 'reception' ? this.tasks : role === 'clinician'
        ? this.tasks.filter(t => t.assignedId === role) : [],
      mailEnabled: false,
    };
  }

  private slot(doctorId: string, date: string, timeSlot: string, except?: string) {
    const doctor = required(this.doctors.find(d => d.id === doctorId));
    if (doctor.dutyStatus === 'On Leave' || (doctor.dutyStatus === 'Afternoon Only' && timeSlot.endsWith('AM')) ||
      this.appointments.some(a => a.id !== except && reserved(a) && a.doctorId === doctorId &&
        a.date === date && a.timeSlot === timeSlot)) throw new Error('This time is unavailable.');
    return doctor;
  }

  private book(input: BookInput, status: ClinicAppointment['status']) {
    const p = required(this.patients.find(p => p.id === input.patientId));
    const d = this.slot(input.doctorId, input.date, input.timeSlot);
    const id = this.nextId();
    this.appointments.push({ ...input, id, status, clinicName, servedKey: this.patients.indexOf(p) + 1,
      patientName: p.fullName, patientInitials: p.initials, patientPortrait: p.portrait,
      department: d.department, roomCode: d.room, timeRangeLabel: input.timeSlot });
    return id;
  }

  change(user: ClinicUser, ...[action, data]: Change): string {
    if (action === 'book') return this.book(data, user.role === 'patient' || data.requireApproval ? 'Pending' : 'Scheduled');
    const id = this.nextId();
    switch (action) {
      case 'status':
      case 'reschedule': {
        const visit = required(this.appointments.find(a => a.id === data.id));
        const date = action === 'reschedule' ? data.date ?? visit.date : visit.date;
        const timeSlot = action === 'reschedule' ? data.timeSlot : visit.timeSlot;
        const status = action === 'status' ? data.status : user.role === 'patient' ? 'Pending' : 'Scheduled';
        if (status === 'Cancelled') {
          visit.cancellationReason = action === 'status' ? data.reason : undefined;
        } else if (status === 'Pending' || status === 'Scheduled') {
          const doctor = this.slot(data.doctorId ?? visit.doctorId, date, timeSlot, visit.id);
          Object.assign(visit, { doctorId: doctor.id, department: doctor.department, roomCode: doctor.room,
            date, timeSlot, timeRangeLabel: timeSlot });
        }
        visit.status = status;
        return visit.id;
      }
      case 'duty': {
        const d = required(this.doctors.find(d => d.id === data.id));
        d.dutyStatus = data.dutyStatus;
        this.audit.unshift({ id, date: day(0), actor: user.fullName, target: d.name, action: data.dutyStatus });
        return d.id;
      }
      case 'walkIn':
        this.patients.push(patient(id, data));
        break;
      case 'profile':
        Object.assign(this.patients[0], data);
        break;
      case 'record': {
        const visit = required(this.appointments.find(a => data.id ? a.id === data.id : a.patientId === data.patientId));
        this.records.unshift({ id, patientId: visit.patientId, appointmentId: visit.id, authorName: user.fullName,
          category: data.category, content: data.content, createdAt: new Date().toISOString() });
        break;
      }
      case 'followUp':
      case 'refer': {
        const p = required(this.patients.find(p => p.id === data.patientId));
        const owner = this.doctors.find(d => d.id === data.assignedId);
        this.tasks.push({ ...data, id, patientName: p.fullName, patientPortrait: p.portrait,
          assignedId: owner?.id ?? user.id, assignedTo: owner?.name ?? user.fullName, referral: action === 'refer',
          doctorName: user.fullName, department: owner?.department ?? 'General Care', actionSummary: data.content,
          completed: false });
        break;
      }
      case 'finish':
        required(this.tasks.find(t => t.id === data.id)).completed = true;
        break;
      case 'contact': {
        if (data.channel !== 'Call') throw new Error('Email unavailable in demo.');
        const visit = required(this.appointments.find(a => a.id === data.id));
        const p = required(this.patients.find(p => p.id === visit.patientId));
        this.logs.unshift({ id, patientName: p.fullName, contactTarget: p.phone, appointmentId: visit.id,
          channel: 'Call', subject: 'Phone call', status: 'Logged', sentAt: new Date().toISOString() });
        break;
      }
    }
    return id;
  }

  addStaff({ fullName, email, department, role }: StaffInput) {
    const id = this.nextId();
    const initials = getInitials(fullName);
    this.staff.push({ id, fullName, initials, portrait: '', email, department, role: labels[role] as StaffAccount['role'], active: true });
    if (role === 'clinician') this.doctors.push({ id, name: fullName, clinicName, initials, portrait: '',
      specialty: department, department: department as DoctorProfile['department'], dutyStatus: 'Available',
      room: String(this.doctors.length + 1).padStart(2, '0') });
    this.audit.unshift({ id, date: day(0), actor: names.admin, target: fullName, action: 'Staff added' });
  }

  setStaffActive(id: string, active: boolean) {
    const person = required(this.staff.find(s => s.id === id));
    person.active = active;
    this.audit.unshift({ id: this.nextId(), date: day(0), actor: names.admin, target: person.fullName,
      action: active ? 'Reactivated' : 'Deactivated' });
  }
}
