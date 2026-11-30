export type UserRole = 'patient' | 'reception' | 'clinician' | 'manager' | 'admin';

export interface MockUser {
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

export const DEMO_USERS: Record<UserRole, MockUser> = {
  patient: {
    id: 'MC-001',
    fullName: 'Naledi Mokoena',
    initials: 'NM',
    role: 'patient',
    roleLabel: 'Patient',
    workspaceName: 'My patient portal',
    clinicName: 'Central Community Clinic',
    identifier: '7123 4567',
  },
  reception: {
    id: 'STF-102',
    fullName: 'Sarah Molefe',
    initials: 'SM',
    role: 'reception',
    roleLabel: 'Reception',
    workspaceName: 'Central Community Clinic',
    clinicName: 'Central Community Clinic',
    identifier: 'reception.sample',
  },
  clinician: {
    id: 'STF-204',
    fullName: 'Dr Kabelo Dube',
    initials: 'KD',
    role: 'clinician',
    roleLabel: 'Clinician',
    workspaceName: 'Central Community Clinic',
    clinicName: 'Central Community Clinic',
    identifier: 'clinician.sample',
  },
  manager: {
    id: 'STF-301',
    fullName: 'Neo Phiri',
    initials: 'NP',
    role: 'manager',
    roleLabel: 'Manager',
    workspaceName: 'Central Community Clinic',
    clinicName: 'Central Community Clinic',
    identifier: 'manager.sample',
  },
  admin: {
    id: 'STF-001',
    fullName: 'Emily Mokoena',
    initials: 'EM',
    role: 'admin',
    roleLabel: 'Administrator',
    workspaceName: 'Central Community Clinic',
    clinicName: 'Central Community Clinic',
    identifier: 'admin@mediclinic.bw',
  },
};

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
