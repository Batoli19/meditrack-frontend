import { useLayoutEffect, useState, type ComponentType } from 'react';
import { useRouter } from '../../components/router';
import type { UserRole } from '../auth/authTypes';
import { ClinicStoreProvider } from '../clinic/clinicStore';
import { hasSession } from '../clinic/clinicApi';
import { DemoClinic } from './demoClinic';
import './demo.css';

export default function Demo({ workspaces }: { workspaces: Record<UserRole, ComponentType> }) {
  const { navigate } = useRouter();
  const [role, selectRole] = useState<UserRole>('patient');
  const [clinic] = useState(() => new DemoClinic());
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.querySelector<HTMLSelectElement>('.demo-bar select')?.focus({ preventScroll: true });
  }, [role]);
  const Page = workspaces[role];
  return (
    <ClinicStoreProvider key={role} user={clinic.user(role)} demo={{ clinic, selectRole }}
      signOut={() => navigate(hasSession() ? '/' : '/login', { replace: true })}>
      <Page />
    </ClinicStoreProvider>
  );
}
