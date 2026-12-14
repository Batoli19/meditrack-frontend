// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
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
let googleFlow: 'existing' | 'new' | 'off';
beforeEach(() => {
  window.history.replaceState(null, '', '/admin');
  current = 'patient';
  googleFlow = 'off';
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
      if (path === '/auth/google' && !body)
        return Response.json(googleFlow === 'off' ? { clientId: null } : {
          clientId: 'test.apps.googleusercontent.com', nonce: 'one-use',
        });
      if (path === '/auth/google' && googleFlow === 'new')
        return Response.json({ registration: 'one-time', fullName: 'Test Patient', email: 'case@example.test' });
      if (path === '/auth/login' || path === '/auth/google' || path === '/auth/google/register') {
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
async function startGoogle(flow: 'existing' | 'new') {
  googleFlow = flow;
  const initialize = vi.fn();
  const renderButton = vi.fn();
  vi.stubGlobal('google', { accounts: { id: { initialize, renderButton } } });
  render(<App />);
  await waitFor(() => expect(renderButton).toHaveBeenCalledOnce());
  expect(renderButton.mock.calls[0][1].text).toBe('continue_with');
  const { callback, nonce } = initialize.mock.calls[0][0];
  await act(async () => callback({ credential: 'test-token' }));
  expect(requests.find(r => r.path === '/auth/google' && r.body)?.body)
    .toEqual({ credential: 'test-token', nonce });
}
it('uses the role returned by the server for Google login', async () => {
  current = 'admin';
  await startGoogle('existing');
  await screen.findByRole('button', { name: 'Add staff' });
  expect(location.pathname).toBe('/admin');
});
it('requires a completed patient profile after the first Google sign-in', async () => {
  await startGoogle('new');
  expect((screen.getByLabelText('Email') as HTMLInputElement).readOnly).toBe(true);
  expect(screen.queryByLabelText('Password')).toBeNull();
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Phone Number'), '71234567');
  await user.type(screen.getByLabelText('ID Number'), 'test-0002');
  await user.type(screen.getByLabelText('Date of birth'), '1998-03-17');
  await user.click(screen.getByRole('button', { name: 'Create Account' }));
  expect(requests.some(r => r.path === '/auth/google/register')).toBe(false);
  await user.click(screen.getByRole('checkbox'));
  await user.click(screen.getByRole('button', { name: 'Create Account' }));
  const sent = requests.find(r => r.path === '/auth/google/register')?.body;
  expect(sent).toEqual({ fullName: 'Test Patient', phone: '71234567', patientId: 'test-0002',
    dateOfBirth: '1998-03-17', acceptedPrivacy: true, registration: 'one-time' });
  await waitFor(() => expect(location.pathname).toBe('/patient'));
});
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
