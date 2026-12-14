export type UserRole = 'patient' | 'reception' | 'clinician' | 'manager' | 'admin';

export interface ClinicUser {
  id: string;
  fullName: string;
  initials: string;
  role: UserRole;
  roleLabel: string;
  workspaceName: string;
  clinicName: string;
  identifier: string;
}

export const ROLE_ROUTES: Record<UserRole, string> = {
  patient: '/patient',
  reception: '/reception',
  clinician: '/clinician',
  manager: '/manager',
  admin: '/admin',
};

export const labels: Record<UserRole, string> = {
  patient: 'Patient',
  reception: 'Reception',
  clinician: 'Health care specialist',
  manager: 'Manager',
  admin: 'Administrator',
};

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
