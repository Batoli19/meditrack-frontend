// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/App';
import { api, hasSession, setSession } from '../src/features/clinic/clinicApi';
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
let invitation: 'sent' | 'failed';
let savedStaff: object[];
beforeEach(() => {
  invitation = 'sent';
  savedStaff = [];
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
      const headers = new Headers(options.headers);
      const tag = headers.get('X-Clinic-Session');
      if (body?.rememberMe || tag) {
        expect(new URL(input).origin).toBe(location.origin);
        expect(options.credentials).toBe('same-origin');
        expect(headers.has('Authorization')).toBe(false);
        if (tag) expect(tag).toBe('public-tag');
      } else expect(options.credentials).toBe('omit');
      if (path === '/auth/google' && !body)
        return Response.json(googleFlow === 'off' ? { clientId: null } : {
          clientId: 'test.apps.googleusercontent.com', nonce: 'one-use',
        });
      if (path === '/auth/google' && googleFlow === 'new')
        return Response.json({ registration: 'one-time', fullName: 'Test Patient', email: 'case@example.test' });
      if (path === '/auth/me') expect(tag).toBe('public-tag');
      if (path === '/auth/me' || path === '/auth/login' || path === '/auth/google' || path === '/auth/google/register') {
        return Response.json({
          ...(path === '/auth/me' ? {} : body?.rememberMe ? { sessionTag: 'public-tag' } : { token: 'local-test' }),
          expiresAt: new Date(Date.now() + (body?.rememberMe || tag ? 168 : 1) * 3_600_000).toISOString(),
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
      if (!tag) expect(headers.get('Authorization')).toBe('Bearer local-test');
      if (path === '/auth/logout') return new Response(null, { status: 204 });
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
          staffAccounts: savedStaff,
          mailEnabled: false,
        });
      if (path === '/appointments/book') {
        visits.push({ ...body, status: 'Pending', id: 'request-one' });
        return Response.json({ id: 'request-one' });
      }
      if (path === '/admin/staff') {
        savedStaff.push({ id: 'staff', active: true, fullName: body.fullName, email: body.email, role: body.role });
        return Response.json({ user: { id: 'staff' }, invitation });
      }
      if (path === '/admin/staff/staff/invitation') return Response.json({ invitation });
      throw Error('Unexpected API request');
    }),
  );
});
afterEach(() => {
  cleanup();
  for (const name of ['meditrack_choice', 'meditrack_sidebar']) {
    document.cookie = name + '=; Max-Age=0; Path=/';
  }
  setSession('');
  localStorage.removeItem('clinic-session-tag');
  vi.unstubAllGlobals();
});
async function enter(role: UserRole, remember = false) {
  current = role;
  const user = userEvent.setup();
  render(<App />);
  expect(screen.queryByText('Staff Accounts')).toBeNull();
  expect(screen.queryByText('Preview')).toBeNull();
  const checkbox = screen.getByRole('checkbox', { name: 'Keep me signed in for 7 days' }) as HTMLInputElement;
  expect(checkbox.checked).toBe(false);
  if (remember) await user.click(checkbox);
  await user.type(screen.getByLabelText('Email'), 'case@example.test');
  await user.type(screen.getByLabelText('Password'), 'Sample-test-only{Enter}');
  await waitFor(() => expect(location.pathname).toBe(ROLE_ROUTES[role]));
  await waitFor(() => expect(screen.queryByText('Loading…')).toBeNull());
  return user;
}
async function startGoogle(flow: 'existing' | 'new', remember = false) {
  googleFlow = flow;
  const initialize = vi.fn();
  const renderButton = vi.fn();
  vi.stubGlobal('google', { accounts: { id: { initialize, renderButton } } });
  render(<App />);
  await waitFor(() => expect(renderButton).toHaveBeenCalledOnce());
  expect(renderButton.mock.calls[0][1].text).toBe('continue_with');
  const { callback, nonce } = initialize.mock.calls[0][0];
  if (remember) await userEvent.click(screen.getByLabelText(/keep me signed in/i));
  await act(async () => callback({ credential: 'test-token' }));
  expect(requests.find(r => r.path === '/auth/google' && r.body)?.body)
    .toEqual({ credential: 'test-token', nonce, ...(remember && { rememberMe: true }) });
}
it('keeps default login in the current tab only', async () => {
  await enter('patient');
  expect(sessionStorage.getItem('clinic-session')).toBe('local-test');
  expect(localStorage.getItem('clinic-session-tag')).toBeNull();
  expect(requests.find(r => r.path === '/auth/login')?.body.rememberMe).toBeUndefined();
});
it('restores an opted-in admin through the server and clears access on logout', async () => {
  const user = await enter('admin', true);
  expect(requests.find(r => r.path === '/auth/login')?.body.rememberMe).toBe(true);
  expect(sessionStorage.getItem('clinic-session')).toBeNull();
  expect(localStorage.getItem('clinic-session-tag')).toBe('public-tag');
  cleanup();
  sessionStorage.clear();
  requests = [];
  render(<App />);
  await screen.findByRole('button', { name: 'Add staff' });
  expect(requests[0].path).toBe('/auth/me');
  await user.click(screen.getAllByRole('button', { name: 'Log out' })[0]);
  await screen.findByLabelText('Password');
  expect(requests.some(r => r.path === '/auth/logout')).toBe(true);
  expect(localStorage.getItem('clinic-session-tag')).toBeNull();
  expect(hasSession()).toBe(false);
});
it('ends a remembered Google session when another tab changes account', async () => {
  current = 'admin';
  await startGoogle('existing', true);
  await screen.findByRole('button', { name: 'Add staff' });
  expect(sessionStorage.getItem('clinic-session')).toBeNull();
  expect(localStorage.getItem('clinic-session-tag')).toBe('public-tag');
  localStorage.setItem('clinic-session-tag', 'another-tab');
  act(() => { window.dispatchEvent(new StorageEvent('storage', { key: 'clinic-session-tag' })); });
  await screen.findByLabelText('Password');
  expect(localStorage.getItem('clinic-session-tag')).toBe('another-tab');
  expect(hasSession()).toBe(false);
});
it('rejects an expired cookie and discards its tag', async () => {
  setSession('', 'public-tag');
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({ error: 'Session expired' }, { status: 401 }));
  await expect(api('/auth/me')).rejects.toThrow('Session expired');
  expect(hasSession()).toBe(false);
  expect(localStorage.getItem('clinic-session-tag')).toBeNull();
});
it('closes an idle dashboard when returning after the original deadline', async () => {
  await enter('admin', true);
  const now = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 8 * 86_400_000);
  try {
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    expect(screen.queryByRole('button', { name: 'Add staff' })).toBeNull();
    expect(hasSession()).toBe(false);
  } finally {
    now.mockRestore();
  }
});
it('preserves the sign-in choice on a service outage without exposing a dashboard', async () => {
  setSession('', 'public-tag');
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({ error: 'Offline' }, { status: 503 }));
  render(<App />);
  await screen.findByRole('button', { name: 'Retry' });
  expect(screen.queryByRole('button', { name: 'Add staff' })).toBeNull();
  expect(localStorage.getItem('clinic-session-tag')).toBe('public-tag');
});
it('resizes the Google button without requesting another challenge', async () => {
  googleFlow = 'existing';
  const initialize = vi.fn();
  const renderButton = vi.fn();
  vi.stubGlobal('google', { accounts: { id: { initialize, renderButton } } });
  let resized: () => void;
  const disconnect = vi.fn();
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: () => void) { resized = callback; }
    observe() {}
    disconnect = disconnect;
  });
  const view = render(<App />);
  await waitFor(() => expect(renderButton).toHaveBeenCalledOnce());
  const target = document.querySelector('.google-login')!;
  Object.defineProperty(target, 'clientWidth', { value: 256 });
  resized!();
  await waitFor(() => expect(renderButton).toHaveBeenLastCalledWith(target, expect.objectContaining({width: 256})));
  expect(initialize).toHaveBeenCalledOnce();
  expect(requests.filter(r => r.path === '/auth/google')).toHaveLength(1);
  view.unmount();
  expect(disconnect).toHaveBeenCalledOnce();
});
it('uses the role returned by the server for Google login', async () => {
  current = 'admin';
  await startGoogle('existing');
  await screen.findByRole('button', { name: 'Add staff' });
  expect(location.pathname).toBe('/admin');
});
it('places the Google button before the password form and opens the demo without signing in', async () => {
  const user = userEvent.setup();
  window.history.replaceState(null, '', '/login');
  render(<App />);
  const google = document.querySelector('.google-login')!;
  expect(google.compareDocumentPosition(screen.getByLabelText('Email')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  await user.click(screen.getByRole('link', { name: 'Try demo' }));
  await screen.findByLabelText('Demo role', {}, { timeout: 5000 });
  expect(location.pathname).toBe('/demo');
  expect(requests.every(r => r.path === '/auth/google' && !r.body)).toBe(true);
  expect(sessionStorage.getItem('clinic-session')).toBeNull();
});
it('remembers the layout only after opt-in and erases it when withdrawn', async () => {
  const user = userEvent.setup();
  window.history.replaceState(null, '', '/demo');
  const view = render(<App />);
  await user.click(await screen.findByLabelText('Collapse sidebar'));
  expect(document.cookie).toBe('');
  await user.click(screen.getByRole('button', { name: 'Allow preferences' }));
  expect(document.cookie).toContain('meditrack_sidebar=collapsed');
  view.unmount();
  render(<App />);
  expect(screen.getByLabelText('Expand sidebar')).toBeTruthy();
  expect(screen.queryByRole('complementary', { name: 'Cookies' })).toBeNull();
  await user.click(screen.getByTitle('Account settings'));
  await user.click(screen.getByText('Cookie preferences'));
  await user.click(screen.getByLabelText(/Sidebar layout/));
  await user.click(screen.getByText('Save preferences'));
  expect(document.cookie).toBe('meditrack_choice=essential');
  expect(requests).toEqual([]);
});
it('isolates all five demos, including admin changes, from a real stored session', async () => {
  setSession('existing-session');
  const user = userEvent.setup();
  window.history.replaceState(null, '', '/demo');
  render(<App />);
  await user.click(screen.getByRole('button', { name: 'Essential only' }));
  expect(document.cookie).toBe('meditrack_choice=essential');
  for (const role of ['reception', 'clinician', 'manager', 'admin']) {
    await user.selectOptions(await screen.findByLabelText('Demo role'), role);
    expect(document.querySelector('.is-' + role)).toBeTruthy();
  }
  await user.click(screen.getByRole('button', { name: 'Add staff' }));
  const dialog = within(screen.getByRole('dialog'));
  expect(dialog.queryByLabelText('Initial password')).toBeNull();
  await user.type(dialog.getByLabelText('Full name'), 'Demo Staff');
  await user.type(dialog.getByLabelText('Email'), 'demo@example.test');
  await user.click(dialog.getByText('Add demo staff'));
  await screen.findByText('Demo Staff');
  window.dispatchEvent(new Event('focus'));
  expect(requests).toEqual([]);
  expect(sessionStorage.getItem('clinic-session')).toBe('existing-session');
});
it('passes a fictional booking from patient to reception and clears it in a new demo', async () => {
  const { DemoClinic } = await import('../src/features/demo/demoClinic');
  const demo = new DemoClinic();
  const id = demo.change(demo.user('patient'), 'book', {
    doctorId: 'clinician', patientId: 'patient', visitType: 'Test visit',
    date: '2099-12-01', timeSlot: '11:00 AM', reminderChannel: 'Email',
  });
  expect(demo.snapshot('reception').appointments.find(a => a.id === id)?.status).toBe('Pending');
  demo.change(demo.user('reception'), 'status', { id, status: 'Scheduled' });
  expect(demo.snapshot('patient').appointments.find(a => a.id === id)?.status).toBe('Scheduled');
  expect(new DemoClinic().snapshot('patient').appointments.some(a => a.id === id)).toBe(false);
  expect(requests).toEqual([]);
});
it.each([false, true])('completes a first Google profile with persistence %s', async (remember) => {
  await startGoogle('new', remember);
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
    dateOfBirth: '1998-03-17', acceptedPrivacy: true, registration: 'one-time',
    ...(remember && { rememberMe: true }) });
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
  await user.click(dialog.getByRole('button', { name: 'Create and invite' }));
  expect(requests.find((r) => r.path === '/admin/staff')?.body.role).toBe('clinician');
  await screen.findByText('Account created. Invitation sent.');
});
it('creates a Gmail administrator without typing or emailing a password', async () => {
  invitation = 'failed';
  const user = await enter('admin');
  await user.click(screen.getByRole('button', { name: 'Add staff' }));
  const dialog = within(screen.getByRole('dialog'));
  await user.type(dialog.getByLabelText('Full name'), 'Example Admin');
  await user.type(dialog.getByLabelText(/email/i), 'unit-example@gmail.com');
  expect(dialog.queryByLabelText('Initial password')).toBeNull();
  await user.selectOptions(dialog.getByLabelText(/Role/), 'Administrator');
  await user.click(dialog.getByRole('button', { name: 'Create and invite' }));
  const sent = requests.find(r => r.path === '/admin/staff')?.body;
  expect(sent).toMatchObject({ role: 'admin', sendInvitation: true, email: 'unit-example@gmail.com' });
  expect(sent.password).toBeUndefined();
  await screen.findByText(/Account created. Email not sent/);
  await user.click(screen.getByRole('button', { name: 'Resend invite' }));
  const confirmation = within(screen.getByRole('dialog'));
  expect(confirmation.getByText('unit-example@gmail.com')).toBeTruthy();
  expect(requests.some(r => r.path.endsWith('/invitation'))).toBe(false);
  invitation = 'sent';
  await user.click(confirmation.getByRole('button', { name: 'Send invitation' }));
  await screen.findByText('Invitation sent.');
  expect(requests.filter(r => r.path === '/admin/staff')).toHaveLength(1);
  expect(requests.find(r => r.path.endsWith('/invitation'))?.body).toEqual({});
});
it.each(['reception', 'clinician', 'manager'] as const)(
  'opens the assigned %s workspace',
  async (role) => {
    await enter(role);
    await waitFor(() => expect(document.querySelector('.is-' + role)).not.toBeNull());
    expect(screen.queryByText('Switch persona')).toBeNull();
  },
);
