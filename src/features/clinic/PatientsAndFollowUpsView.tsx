import { useState, type FormEvent } from 'react';
import { Check, Plus, Search } from 'lucide-react';
import { ClinicalAvatar } from '../../components/ClinicalAvatar';
import { ModalDialog } from '../../components/ModalDialog';
import type { UserRole } from '../auth/authTypes';
import { TODAY_ISO, useClinicStore } from './clinicStore';

export function PatientsDirectoryView({ role }: { role: UserRole }) {
  const { patients, startBookingFlow, addPatient } = useClinicStore();
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('1992-08-15');
  const [phone, setPhone] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const visiblePatients = patients.filter((p) => {
    if (role === 'patient') return p.id === 'PT-2026-001';
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      p.fullName.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q) ||
      p.phone.toLowerCase().includes(q) ||
      p.nationalId.toLowerCase().includes(q)
    );
  });

  function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const res = addPatient({
      fullName,
      dateOfBirth: dob,
      phone,
      nationalId,
      reminderChannel: 'Email',
    });
    if (!res.ok) {
      setError(res.error ?? 'Duplicate or invalid patient record.');
      return;
    }
    setFullName('');
    setPhone('');
    setNationalId('');
    setModalOpen(false);
  }

  return (
    <div>
      <div className="mc-doctors-topbar">
        <div>
          <h1 className="mc-page-title">
            {role === 'patient' ? 'My Patient Profile' : 'Patient Records'}
          </h1>
          <p className="mc-page-subtitle">
            {role === 'patient'
              ? 'Your registered community clinic identity and reminder preferences.'
              : 'Search existing patient profiles before registering to prevent duplicate records.'}
          </p>
        </div>

        {role !== 'patient' && (
          <div className="mc-header-btns">
            <div className="mc-doctors-search">
              <Search size={15} />
              <input
                type="search"
                placeholder="Search by name, ID or phone..."
                aria-label="Search patients"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <button
              type="button"
              className="mc-btn-dark"
              onClick={() => {
                setError(null);
                setModalOpen(true);
              }}
            >
              <Plus size={15} />
              <span>Add Patient</span>
            </button>
          </div>
        )}
      </div>

      <section className="mc-card" style={{ padding: 20 }}>
        <div className="mc-table-wrap">
          <table className="mc-table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Patient ID</th>
                <th>Date of Birth</th>
                <th>Phone</th>
                <th>Reminder</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {visiblePatients.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <ClinicalAvatar initials={p.initials} tone="emerald" size={32} />
                      <strong>{p.fullName}</strong>
                    </div>
                  </td>
                  <td>{p.id}</td>
                  <td>{p.dateOfBirth}</td>
                  <td>{p.phone}</td>
                  <td>{p.reminderChannel}</td>
                  <td>
                    <button
                      type="button"
                      className="mc-mini-btn"
                      onClick={() => startBookingFlow({ date: TODAY_ISO })}
                    >
                      Book Visit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ModalDialog
        open={modalOpen}
        eyebrow="DUPLICATE-SAFE REGISTRATION"
        title="Register Patient Record"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleCreate}>
          {error && <div className="mc-banner mc-banner--error">{error}</div>}
          <div className="mc-field">
            <label htmlFor="dir-name">Full Name</label>
            <input
              id="dir-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div className="mc-grid-2">
            <div className="mc-field">
              <label htmlFor="dir-dob">Date of Birth</label>
              <input
                id="dir-dob"
                type="date"
                required
                value={dob}
                onChange={(e) => setDob(e.target.value)}
              />
            </div>
            <div className="mc-field">
              <label htmlFor="dir-id">National ID</label>
              <input
                id="dir-id"
                type="text"
                required
                value={nationalId}
                onChange={(e) => setNationalId(e.target.value)}
              />
            </div>
          </div>
          <div className="mc-field">
            <label htmlFor="dir-phone">Phone Number</label>
            <input
              id="dir-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <button
            type="submit"
            className="mc-btn-emerald"
            style={{ width: '100%', justifyContent: 'center' }}
          >
            Create Record
          </button>
        </form>
      </ModalDialog>
    </div>
  );
}

export function FollowUpsView({ role }: { role: UserRole }) {
  const { followUps, patients, addFollowUp, toggleFollowUp, startBookingFlow } =
    useClinicStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [patientId, setPatientId] = useState(patients[0]?.id ?? 'PT-2026-001');
  const [summary, setSummary] = useState('');
  const [dueDate, setDueDate] = useState('2026-11-05');

  const visibleFollowUps = followUps.filter((f) =>
    role === 'patient' ? f.patientId === 'PT-2026-001' : true,
  );

  function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!summary.trim()) return;
    addFollowUp(patientId, 'Dr. Kabelo Dube', summary, dueDate);
    setSummary('');
    setModalOpen(false);
  }

  return (
    <div>
      <div className="mc-doctors-topbar">
        <div>
          <h1 className="mc-page-title">Follow-up Care Tracker</h1>
          <p className="mc-page-subtitle">
            Clinicians record required follow-ups; reception coordinates booking and completion.
          </p>
        </div>

        {role === 'clinician' && (
          <button
            type="button"
            className="mc-btn-dark"
            onClick={() => setModalOpen(true)}
          >
            <Plus size={15} />
            <span>Record Follow-up</span>
          </button>
        )}
      </div>

      <section className="mc-card" style={{ padding: 20 }}>
        <div className="mc-table-wrap">
          <table className="mc-table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Operational Follow-up Action</th>
                <th>Recorded By</th>
                <th>Due Date</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {visibleFollowUps.map((f) => (
                <tr key={f.id}>
                  <td>
                    <strong>{f.patientName}</strong>
                    <span className="mc-table-sub">{f.patientId}</span>
                  </td>
                  <td>{f.actionSummary}</td>
                  <td>{f.doctorName}</td>
                  <td>{f.dueDate}</td>
                  <td>
                    <span
                      className={`mc-status-badge ${
                        f.completed ? 'mc-status-badge--confirmed' : 'mc-status-badge--pending'
                      }`}
                    >
                      {f.completed ? 'Completed' : 'Outstanding'}
                    </span>
                  </td>
                  <td>
                    <div className="mc-row-actions">
                      <button
                        type="button"
                        className="mc-mini-btn"
                        onClick={() => startBookingFlow({ date: f.dueDate })}
                      >
                        Schedule
                      </button>
                      {role !== 'patient' && (
                        <button
                          type="button"
                          className="mc-mini-btn mc-mini-btn--approve"
                          onClick={() => toggleFollowUp(f.id)}
                        >
                          <Check size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                          {f.completed ? 'Reopen' : 'Mark Done'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ModalDialog
        open={modalOpen}
        eyebrow="CLINICIAN FOLLOW-UP (US5)"
        title="Record Follow-up Requirement"
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave}>
          <div className="mc-field">
            <label htmlFor="fu-pat">Patient</label>
            <select
              id="fu-pat"
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({p.id})
                </option>
              ))}
            </select>
          </div>
          <div className="mc-field">
            <label htmlFor="fu-due">Target Due Date</label>
            <input
              id="fu-due"
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
          <div className="mc-field">
            <label htmlFor="fu-sum">Operational Action Summary (Reception-safe)</label>
            <textarea
              id="fu-sum"
              required
              placeholder="e.g. Contact patient to book 2-week review consultation"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </div>
          <button
            type="submit"
            className="mc-btn-emerald"
            style={{ width: '100%', justifyContent: 'center' }}
          >
            Save Follow-up Task
          </button>
        </form>
      </ModalDialog>
    </div>
  );
}
