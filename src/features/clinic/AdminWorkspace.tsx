import { useEffect, useState, type FormEvent } from 'react';
import { UserPlus, X, ShieldCheck } from 'lucide-react';
import { ClinicalAvatar } from '../../components/ClinicalAvatar';
import { ModalDialog } from '../../components/ModalDialog';
import { WorkspaceShell } from '../../components/WorkspaceShell';
import { ALL_DEPARTMENTS, useClinicStore, type StaffAccount } from './clinicStore';
import './staff.css';
import './management.css';

export function AdminWorkspace() {
  const { user, demo, staffAccounts, createStaff, resendInvitation, setStaffActive, clinics: CLINICS, audit } = useClinicStore();
  const [view, setView] = useState('staff');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [addOpen, setAddOpen] = useState(false);
  const [target, setTarget] = useState<StaffAccount | null>(null);
  const [inviting, setInviting] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const needsPassword = !demo && !email.trim().toLowerCase().endsWith('@gmail.com');
  const [role, setRole] = useState<StaffAccount['role']>('Reception');
  const [department, setDepartment] = useState<string>('General Care');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);
  const filteredStaff = staffAccounts.filter(
    (entry) =>
      `${entry.fullName} ${entry.email} ${entry.role}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()) &&
      (roleFilter === 'all' || entry.role === roleFilter) &&
      (statusFilter === 'all' ||
        (statusFilter === 'active' ? entry.active : !entry.active)),
  );
  const permissions = [
    ['Patient', 'Own appointments', 'Restricted', 'None'],
    ['Reception', 'Bookings and check-in', 'Restricted', 'Daily counts'],
    [
      'Health care specialist',
      'Assigned appointments',
      'Patient records',
      'Own patients',
    ],
    ['Manager', 'Health care specialist roster', 'Restricted', 'Clinic reports'],
    ['Administrator', 'Account access', 'Restricted', 'Staff accounts'],
  ];

  function openAdd() {
    setFullName('');
    setEmail('');
    setPassword('');
    setRole('Reception');
    setDepartment('General Care');
    setError('');
    setAddOpen(true);
  }

  async function handleAddStaff(event: FormEvent) {
    event.preventDefault();
    if (busy || !fullName.trim() || !email.trim() || (needsPassword && password.length < 8)) return;
    if (
      staffAccounts.some(
        (entry) => entry.email.toLowerCase() === email.trim().toLowerCase(),
      )
    ) {
      setError('An account already uses this email.');
      return;
    }
    setBusy(true);
    setError('');
    const apiRole = {
      Reception: 'reception',
      'Health care specialist': 'clinician',
      Manager: 'manager',
      Administrator: 'admin',
    } as const;
    try {
      const invitation = await createStaff({
        fullName: fullName.trim(),
        email: email.trim(),
        role: apiRole[role],
        department,
        ...(needsPassword && { password }),
      });
      setAddOpen(false);
      setPassword('');
      setToast(demo ? 'Demo staff added.' : invitation === 'sent'
        ? 'Account created. Invitation sent.'
        : 'Account created. Email not sent. Use Resend invite.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create the account.');
    } finally {
      setBusy(false);
    }
  }

  async function confirmStaffAction() {
    if (!target || busy) return;
    setBusy(true);
    setError('');
    try {
      if (inviting) {
        const result = await resendInvitation(target.id);
        if (result !== 'sent') {
          setError(result === 'unavailable' ? 'Email is not configured.' : 'Email not sent. Check EmailJS.');
          return;
        }
        setToast('Invitation sent.');
        setTarget(null);
        return;
      }
      await setStaffActive(target.id, !target.active);
      setTarget(null);
      setToast(target.active ? 'Account deactivated.' : 'Account reactivated.');
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not deactivate the account.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <WorkspaceShell
      role="admin"
      activeView={view}
      onSelectView={(next) => {
        setView(next);
        setSearch('');
      }}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder={view === 'staff' ? 'Search staff' : 'Search roles'}
      glassTheme
      notificationTitle="Accounts"
      notificationContent={
        <p>{staffAccounts.filter((entry) => !entry.active).length} inactive accounts</p>
      }
    >
      {toast && (
        <div className="cal-toast" role="status">
          <span>{toast}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToast('')}
          >
            <X size={15} />
          </button>
        </div>
      )}
      <section className="reception-page management-page">
        <div className="reception-page-heading">
          <h1>{view === 'security' ? 'Access Control' : 'Staff Accounts'}</h1>
          {view === 'staff' ? (
            <button type="button" className="cal-btn-dark" onClick={openAdd}>
              <UserPlus size={15} /> Add staff
            </button>
          ) : (
            <span className="management-reference">
              <ShieldCheck size={14} /> Role reference
            </span>
          )}
        </div>
        {view === 'staff' ? (
          <>
            <div className="management-staff-toolbar">
              <div
                className="reception-view-tabs"
                role="group"
                aria-label="Account status"
              >
                {[
                  ['all', 'All', staffAccounts.length],
                  [
                    'active',
                    'Active',
                    staffAccounts.filter((entry) => entry.active).length,
                  ],
                  [
                    'inactive',
                    'Inactive',
                    staffAccounts.filter((entry) => !entry.active).length,
                  ],
                ].map(([value, label, count]) => (
                  <button
                    type="button"
                    key={value}
                    aria-pressed={statusFilter === value}
                    className={statusFilter === value ? 'is-active' : ''}
                    onClick={() => setStatusFilter(String(value))}
                  >
                    {label} <span>{count}</span>
                  </button>
                ))}
              </div>
              <select
                className="management-role-filter"
                aria-label="Filter by role"
                value={roleFilter}
                onChange={(event) => setRoleFilter(event.target.value)}
              >
                <option value="all">All roles</option>
                {['Reception', 'Health care specialist', 'Manager', 'Administrator'].map(
                  (value) => (
                    <option key={value}>{value}</option>
                  ),
                )}
              </select>
            </div>
            <div className="management-staff-list">
              {filteredStaff.map((entry) => (
                <article key={entry.id} className="management-staff-row">
                  <div className="management-person">
                    <ClinicalAvatar
                      portrait={entry.portrait}
                      initials={entry.initials}
                      name={entry.fullName}
                      size={44}
                    />
                    <div>
                      <h2>{entry.fullName}</h2>
                      <span>{entry.email}</span>
                    </div>
                  </div>
                  <div className="management-staff-role">
                    <strong>{entry.role}</strong>
                    <span>
                      {entry.role === 'Health care specialist'
                        ? entry.department
                        : CLINICS[0]}
                    </span>
                  </div>
                  <span
                    className={`reception-status ${entry.active ? 'is-completed' : 'is-cancelled'}`}
                  >
                    {entry.active ? 'Active' : 'Inactive'}
                  </span>
                  {!demo && entry.active && entry.id !== user.id && (
                    <button className="cal-btn-outline" type="button" onClick={() => {
                      setError('');
                      setInviting(true);
                      setTarget(entry);
                    }}>Resend invite</button>
                  )}
                  <button
                    type="button"
                    className="cal-btn-outline"
                    disabled={entry.id === user?.id}
                    onClick={() => {
                      setError('');
                      setInviting(false);
                      setTarget(entry);
                    }}
                  >
                    {entry.active ? 'Deactivate' : 'Reactivate'}
                  </button>
                </article>
              ))}
            </div>
            {!filteredStaff.length && (
              <p className="reception-empty">No matching staff.</p>
            )}
          </>
        ) : (
          <div className="management-panel management-table-scroll">
            <table className="management-table management-permissions">
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Appointments</th>
                  <th>Clinical records</th>
                  <th>Reports</th>
                </tr>
              </thead>
              <tbody>
                {permissions
                  .filter((row) => row[0].toLowerCase().includes(search.toLowerCase()))
                  .map((row) => (
                    <tr key={row[0]}>
                      {row.map((cell, index) => (
                        <td key={index}>
                          {index === 0 ? (
                            <strong>{cell}</strong>
                          ) : cell === 'Restricted' ? (
                            <span className="management-restricted">Restricted</span>
                          ) : (
                            cell
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
              </tbody>
            </table>
            {!permissions.some((row) =>
              row[0].toLowerCase().includes(search.toLowerCase()),
            ) && <p className="reception-empty">No matching roles.</p>}
            <h2>Access history</h2>
            {audit.map((item) => (
              <p key={item.id}>
                {new Date(item.date).toLocaleString()} · {item.actor} · {item.action} ·{' '}
                {item.target}
              </p>
            ))}
          </div>
        )}
      </section>
      <ModalDialog
        open={addOpen}
        title="Add staff"
        footer={null}
        onClose={() => {
          if (!busy) setAddOpen(false);
        }}
      >
        <form className="reception-detail-stack" onSubmit={handleAddStaff}>
          <label className="hb-modal-field">
            Full name
            <input
              autoComplete="off"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              required
            />
          </label>
          <label className="hb-modal-field">
            Email
            <input
              type="email"
              value={email}
              autoComplete="off"
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          {needsPassword && <label className="hb-modal-field">
            Initial password
            <input
              type="password"
              value={password}
              autoComplete="new-password"
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              required
            />
          </label>}
          <div className="hb-two-col">
            <label className="hb-modal-field">
              Role
              <select
                value={role}
                onChange={(event) => setRole(event.target.value as StaffAccount['role'])}
              >
                {['Reception', 'Health care specialist', 'Manager', 'Administrator'].map(
                  (value) => (
                    <option key={value}>{value}</option>
                  ),
                )}
              </select>
            </label>
            <label className="hb-modal-field">
              {role === 'Health care specialist' ? 'Department' : 'Clinic'}
              {role === 'Health care specialist' ? (
                <select
                  value={department}
                  onChange={(event) => setDepartment(event.target.value)}
                >
                  {ALL_DEPARTMENTS.map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              ) : (
                <input readOnly value={CLINICS[0]} />
              )}
            </label>
          </div>
          {error && (
            <p className="reception-error" role="alert">
              {error}
            </p>
          )}
          <div className="reception-dialog-actions">
            <button
              type="button"
              className="cal-btn-outline"
              disabled={busy}
              onClick={() => setAddOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cal-btn-dark"
              disabled={busy || !fullName.trim() || !email.trim() || (needsPassword && password.length < 8)}
            >
              {busy ? 'Creating…' : demo ? 'Add demo staff' : 'Create and invite'}
            </button>
          </div>
        </form>
      </ModalDialog>
      <ModalDialog
        open={Boolean(target)}
        title={inviting ? 'Resend invitation?' : target?.active ? 'Deactivate account?' : 'Reactivate account?'}
        footer={null}
        onClose={() => {
          if (!busy) setTarget(null);
        }}
      >
        {target && (
          <div className="reception-detail-stack">
            <div className="management-confirm-person">
              <strong>{target.fullName}</strong>
              <span>{target.email}</span>
            </div>
            {error && (
              <p role="alert" className="reception-error">
                {error}
              </p>
            )}
            <div className="reception-dialog-actions">
              <button
                type="button"
                className="cal-btn-outline"
                disabled={busy}
                onClick={() => setTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="cal-btn-dark"
                disabled={busy}
                onClick={confirmStaffAction}
              >
                {busy ? 'Working…' : inviting ? 'Send invitation' : target.active ? 'Deactivate' : 'Reactivate'}
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </WorkspaceShell>
  );
}
