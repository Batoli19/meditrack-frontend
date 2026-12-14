// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/App';
import { setSession } from '../src/features/clinic/clinicApi';
import { ROLE_ROUTES, type UserRole } from '../src/features/auth/authTypes';

const clinicName = 'Test Community Clinic';
const doctor = {
  id: 'provider',
  name: 'Test Provider',
  department: 'General Care',
  specialty: 'General Care',
  clinicName,
  dutyStatus: 'Available',
};
let requests: { path: string; body: any }[];
let current: UserRole;
let visits: any[];
beforeEach(() => {
  window.history.replaceState(null, '', '/admin');
  current = 'patient';
  visits = [];
  requests = [];
  window.scrollTo = vi.fn();
  HTMLElement.prototype.scrollIntoView = vi.fn();
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: string, options: RequestInit) => {
      const path = new URL(input).pathname.replace(/^\/api/, '');
      const body = options.body ? JSON.parse(String(options.body)) : null;
      requests.push({ path, body });
      if (path === '/auth/login') {
        return Response.json({
          token: 'local-test',
          user: {
            id: 'self',
            fullName: 'Casey Example',
            role: current,
            clinicName,
            email: 'case@example.test',
          },
        });
      }
      if (path === '/auth/register')
        return Response.json({ message: 'Registration received' });
      expect((options.headers as Record<string, string>).Authorization).toBe(
        'Bearer local-test',
      );
      if (path === '/appointments')
        return Response.json({
          clinics: [clinicName],
          doctors: [doctor],
          patients: [
            {
              id: 'self',
              fullName: 'Casey Example',
              phone: '+26771000000',
              email: 'case@example.test',
            },
          ],
          appointments: visits,
          mailEnabled: false,
        });
      if (path === '/appointments/book') {
        visits.push({ ...body, status: 'Pending', id: 'request-one' });
        return Response.json({ id: 'request-one' });
      }
      if (path === '/admin/staff') return Response.json({ user: { id: 'staff' } });
      throw Error('Unexpected API request');
    }),
  );
});
afterEach(() => {
  cleanup();
  setSession('');
  vi.unstubAllGlobals();
});
async function enter(role: UserRole) {
  current = role;
  const user = userEvent.setup();
  render(<App />);
  expect(screen.queryByText('Staff Accounts')).toBeNull();
  expect(screen.queryByText('Preview')).toBeNull();
  await user.type(screen.getByLabelText('Email'), 'case@example.test');
  await user.type(screen.getByLabelText('Password'), 'Sample-test-only{Enter}');
  await waitFor(() => expect(location.pathname).toBe(ROLE_ROUTES[role]));
  await waitFor(() => expect(screen.queryByText('Loading…')).toBeNull());
  return user;
}
it('registers a patient without a writable role', async () => {
  window.history.replaceState(null, '', '/register');
  const user = userEvent.setup();
  render(<App />);
  await user.type(screen.getByLabelText(/full name/i), 'Casey Example');
  await user.type(screen.getByLabelText(/email/i), 'case@example.test');
  await user.type(screen.getByLabelText(/phone/i), '71234567');
  await user.type(screen.getByLabelText(/ID number/i), 'test-0001');
  await user.type(screen.getByLabelText('Date of birth'), '1999-05-01');
  await user.type(screen.getByLabelText('Password'), 'Temporary-test-only');
  await user.click(screen.getByRole('checkbox'));
  await user.click(screen.getByRole('button', { name: 'Create Account' }));
  expect(requests[0].body).toMatchObject({
    acceptedPrivacy: true,
    dateOfBirth: '1999-05-01',
    patientId: 'test-0001',
  });
  expect(requests[0].body.role).toBeUndefined();
});
it('uses the keyboard calendar and waits for confirmation before posting a request', async () => {
  const user = await enter('patient');
  await user.click(screen.getByRole('button', { name: 'Book Visit' }));
  const today = document.querySelector<HTMLButtonElement>('button[aria-current="date"]')!;
  today.focus();
  await user.keyboard('{ArrowRight}{Enter}');
  expect(document.activeElement).not.toBe(today);
  await user.click(screen.getByRole('button', { name: '11:00 AM' }));
  await user.click(screen.getByRole('button', { name: 'Review appointment' }));
  expect(visits.length).toBe(0);
  const dialog = within(screen.getByRole('dialog'));
  await user.click(dialog.getByRole('button', { name: 'Confirm booking request' }));
  await screen.findByText('Awaiting confirmation');
  expect(visits.length).toBe(1);
  expect(visits[0]).toMatchObject({
    patientId: 'self',
    doctorId: 'provider',
    timeSlot: '11:00 AM',
  });
});
it('submits the staff role selected by an administrator', async () => {
  const user = await enter('admin');
  await user.click(screen.getByRole('button', { name: 'Add staff' }));
  const dialog = within(screen.getByRole('dialog'));
  await user.type(dialog.getByLabelText('Full name'), 'Test Provider');
  await user.type(dialog.getByLabelText(/email/i), 'specialist@example.test');
  await user.type(dialog.getByLabelText('Initial password'), 'Temporary-test-only');
  await user.selectOptions(dialog.getByLabelText(/Role/), 'Health care specialist');
  await user.click(dialog.getByRole('button', { name: 'Create account' }));
  expect(requests.find((r) => r.path === '/admin/staff')?.body.role).toBe('clinician');
});
it.each(['reception', 'clinician', 'manager'] as const)(
  'opens the assigned %s workspace',
  async (role) => {
    await enter(role);
    await waitFor(() => expect(document.querySelector('.is-' + role)).not.toBeNull());
    expect(screen.queryByText('Switch persona')).toBeNull();
  },
);
