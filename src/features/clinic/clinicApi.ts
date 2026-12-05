import type { AppointmentStatus, Department, TimeSlot } from './clinicStore';

export interface AppointmentRecord {
  id: string;
  patientId: string;
  patientName: string;
  patientInitials: string;
  doctorId: string;
  department: Department;
  roomCode: string;
  clinicName?: string;
  bookingChannel?: 'Online' | 'Phone' | 'Walk-in';
  date: string;
  timeSlot: TimeSlot;
  visitType: string;
  reasonForRequest?: string;
  reminderChannel: 'Email' | 'SMS' | 'Call';
  status: Extract<AppointmentStatus, 'Scheduled' | 'Pending'>;
}

export interface CreateAppointmentRequest {
  patientId: string;
  patientName: string;
  patientInitials: string;
  doctorId: string;
  department: Department;
  roomCode: string;
  clinicName?: string;
  bookingChannel?: 'Online' | 'Phone' | 'Walk-in';
  date: string;
  timeSlot: TimeSlot;
  visitType: string;
  reasonForRequest?: string;
  reminderChannel: 'Email' | 'SMS';
  requireApproval: boolean;
}

export interface CreateFollowUpPayload {
  patientId: string;
  appointmentId?: string;
  followUpType: 'Review visit' | 'Test' | 'Phone call';
  actionSummary: string;
  dueDate: string;
  assignedTo: string;
  requiresAppointment: boolean;
}

export interface CreateClinicalRecordPayload {
  patientId: string;
  category: 'History' | 'Diagnosis' | 'Test Result';
  content: string;
}

export interface CreateReminderPayload {
  appointmentId: string;
  channel: 'SMS' | 'Email' | 'Call';
}

export interface CreateStaffPayload {
  fullName: string;
  email: string;
  role: 'Reception' | 'Clinician' | 'Manager' | 'Administrator';
  clinicName: string;
  department: string;
  initialPassword?: string;
}

const apiBaseUrl =
  (import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:3000/api').replace(/\/+$/, '');

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...init?.headers,
      },
    });
  } catch {
    throw new Error('Could not reach the booking API. Check that the backend is running.');
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error =
      typeof payload === 'object' &&
      payload !== null &&
      'error' in payload &&
      typeof payload.error === 'string'
        ? payload.error
        : 'The booking API returned an unexpected response.';
    throw new Error(error);
  }
  return payload as T;
}

/* ---------- Live Appointments API (wired by Backend Lead) ---------- */

export async function getAppointments(): Promise<AppointmentRecord[]> {
  const result = await request<{ appointments: AppointmentRecord[] }>('/appointments');
  return result.appointments;
}

export async function saveAppointment(
  input: CreateAppointmentRequest,
): Promise<AppointmentRecord> {
  const result = await request<{ appointment: AppointmentRecord }>('/appointments', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return result.appointment;
}

/* ---------- Ready-to-wire Backend Contracts (ERD aligned) ---------- */

export async function updateAppointmentStatusApi(
  id: string,
  status: AppointmentStatus,
  declineReason?: string,
): Promise<void> {
  await request(`/appointments/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, declineReason }),
  });
}

export async function rescheduleAppointmentApi(
  id: string,
  doctorId: string,
  date: string,
  timeSlot: TimeSlot,
): Promise<void> {
  await request(`/appointments/${encodeURIComponent(id)}/reschedule`, {
    method: 'PATCH',
    body: JSON.stringify({ doctorId, date, timeSlot }),
  });
}

export async function createFollowUpApi(payload: CreateFollowUpPayload): Promise<void> {
  await request('/follow-ups', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function saveClinicalRecordApi(payload: CreateClinicalRecordPayload): Promise<void> {
  await request('/clinical-records', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function dispatchReminderApi(payload: CreateReminderPayload): Promise<void> {
  await request('/reminders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function createStaffAccountApi(payload: CreateStaffPayload): Promise<void> {
  await request('/admin/staff', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
