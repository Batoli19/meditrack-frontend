import type { AppointmentStatus, Department, TimeSlot } from './clinicStore';

export interface AppointmentRecord {
  id: string;
  patientId: string;
  patientName: string;
  patientInitials: string;
  doctorId: string;
  department: Department;
  roomCode: string;
  date: string;
  timeSlot: TimeSlot;
  visitType: string;
  reminderChannel: 'Email' | 'SMS';
  status: Extract<AppointmentStatus, 'Scheduled' | 'Pending'>;
}

export interface CreateAppointmentRequest {
  patientId: string;
  patientName: string;
  patientInitials: string;
  doctorId: string;
  department: Department;
  roomCode: string;
  date: string;
  timeSlot: TimeSlot;
  visitType: string;
  reminderChannel: 'Email' | 'SMS';
  requireApproval: boolean;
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
