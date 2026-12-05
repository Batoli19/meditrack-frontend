import { useState, type FormEvent } from 'react';
import {
  Check,
  Clock,
  Download,
  Lock,
  Plus,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { ModalDialog } from '../../components/ModalDialog';
import { WorkspaceShell } from '../../components/WorkspaceShell';
import { useAuth } from '../auth/AuthContext';
import { DEMO_USERS } from '../auth/authTypes';
import { ScheduleCalendarSection } from './ScheduleCalendarSection';
import {
  ACTIVE_WEEK_DATES,
  ALL_DEPARTMENTS,
  CLINIC_TIME_SLOTS,
  TODAY_ISO,
  useClinicStore,
  type Department,
  type StaffAccount,
  type TimeSlot,
} from './clinicStore';

/* =========================================================
   1. RECEPTION WORKSPACE (/reception)
      Main priority: Full-width Notion-style drag-and-drop Schedule Desk
   ========================================================= */
export function ReceptionWorkspace() {
  const { doctors, appointments, appointmentsError, updateAppointmentStatus, removeAppointment } = useClinicStore();
  const [view, setView] = useState('schedule');
  const [search, setSearch] = useState('');

  const pendingCount = appointments.filter((a) => a.status === 'Pending').length;

  const filteredList = appointments.filter((a) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      a.patientName.toLowerCase().includes(q) ||
      a.visitType.toLowerCase().includes(q) ||
      a.department.toLowerCase().includes(q)
    );
  });

  return (
    <WorkspaceShell
      role="reception"
      activeView={view}
      onSelectView={setView}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search bookings, patients, or clinicians..."
      pendingCount={pendingCount}
    >
      {appointmentsError && (
        <div className="mc2-toast" role="alert">
          <span>Database appointments could not be loaded: {appointmentsError}</span>
        </div>
      )}
      {view === 'schedule' && (
        <ScheduleCalendarSection
          role="reception"
          defaultAxis="doctors"
          searchQuery={search}
        />
      )}

      {view === 'appointments' && (
        <div className="mc2-stack">
          <div className="mc2-page-bar">
            <h1 className="mc2-title">Appointments</h1>
            <button
              type="button"
              className="mc2-btn-black"
              onClick={() => setView('schedule')}
            >
              Open Schedule Grid
            </button>
          </div>

          <section className="mc2-surface">
            <div className="mc2-table-wrap">
              <table className="mc2-table">
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Clinician</th>
                    <th>Date & Slot</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredList.map((apt) => {
                    const doc = doctors.find((d) => d.id === apt.doctorId);
                    return (
                      <tr key={apt.id}>
                        <td>
                          <strong>{apt.patientName}</strong>
                          <span className="mc2-sub">{apt.visitType}</span>
                        </td>
                        <td>{doc?.name ?? 'Clinician'}</td>
                        <td>
                          {apt.date} · {apt.timeSlot}
                        </td>
                        <td>
                          <span className={`mc2-pill mc2-pill--${apt.status.toLowerCase().replace(/\s+/g, '-')}`}>
                            {apt.status}
                          </span>
                        </td>
                        <td>
                          <div className="mc2-row-btns">
                            {apt.status === 'Pending' && (
                              <button
                                type="button"
                                className="mc2-btn-sm-dark"
                                onClick={() => updateAppointmentStatus(apt.id, 'Scheduled')}
                              >
                                Confirm
                              </button>
                            )}
                            {apt.status === 'Scheduled' && (
                              <button
                                type="button"
                                className="mc2-btn-sm-outline"
                                onClick={() => updateAppointmentStatus(apt.id, 'Checked In')}
                              >
                                Check In
                              </button>
                            )}
                            <button
                              type="button"
                              className="mc2-btn-sm-ghost"
                              aria-label="Remove appointment"
                              onClick={() => removeAppointment(apt.id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </WorkspaceShell>
  );
}

/* =========================================================
   2. CLINICIAN WORKSPACE (/clinician)
      Main priority: My Schedule (NOT overview!) + Patient Cases tracking
   ========================================================= */
export function ClinicianWorkspace() {
  const { user } = useAuth();
  const { patients, followUps, appointmentsError, addFollowUp, toggleFollowUp } = useClinicStore();
  const [view, setView] = useState('schedule');
  const [search, setSearch] = useState('');
  const [fuOpen, setFuOpen] = useState(false);
  const [fuPatientId, setFuPatientId] = useState(patients[0]?.id ?? 'PT-2026-001');
  const [fuSummary, setFuSummary] = useState('');
  const [fuDue, setFuDue] = useState('2026-11-04');

  const activeUser = user?.role === 'clinician' ? user : DEMO_USERS.clinician;

  const filteredPatients = patients.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.fullName.toLowerCase().includes(q) ||
      p.diagnosis.toLowerCase().includes(q) ||
      p.roomCode.toLowerCase().includes(q)
    );
  });

  function handleSaveFollowUp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!fuSummary.trim()) return;
    addFollowUp(fuPatientId, activeUser.fullName, 'Cardiology', fuSummary, fuDue);
    setFuSummary('');
    setFuOpen(false);
  }

  return (
    <WorkspaceShell
      role="clinician"
      activeView={view}
      onSelectView={setView}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search assigned patients, cases, or diagnoses..."
    >
      {appointmentsError && (
        <div className="mc2-toast" role="alert">
          <span>Database appointments could not be loaded: {appointmentsError}</span>
        </div>
      )}
      {view === 'schedule' && (
        <ScheduleCalendarSection
          role="clinician"
          defaultAxis="weekdays"
          searchQuery={search}
        />
      )}

      {view === 'cases' && (
        <div className="mc2-stack">
          <div className="mc2-page-bar">
            <div>
              <h1 className="mc2-title">Patient Cases</h1>
            </div>
            <button
              type="button"
              className="mc2-btn-black"
              onClick={() => setFuOpen(true)}
            >
              <Plus size={15} />
              <span>Record Follow-up</span>
            </button>
          </div>

          <section className="mc2-surface">
            <div className="mc2-surface__head">
              <h2>Active Clinical Cases</h2>
              <span className="mc2-tag-dark">
                <Lock size={12} />
                Clinician Only
              </span>
            </div>

            <div className="mc2-table-wrap">
              <table className="mc2-table">
                <thead>
                  <tr>
                    <th>Suite</th>
                    <th>Patient</th>
                    <th>Age</th>
                    <th>Diagnosis</th>
                    <th>Stage</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPatients.map((p) => (
                    <tr key={p.id}>
                      <td className="mc2-mono">{p.roomCode}</td>
                      <td>
                        <strong>{p.fullName}</strong>
                        <span className="mc2-sub">{p.phone}</span>
                      </td>
                      <td>{p.age} yrs</td>
                      <td>{p.diagnosis}</td>
                      <td>
                        <span className="mc2-pill mc2-pill--scheduled">{p.careStage}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="mc2-surface">
            <div className="mc2-surface__head">
              <h2>Follow-up Plans</h2>
            </div>
            <div className="mc2-table-wrap">
              <table className="mc2-table">
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Care Action</th>
                    <th>Due Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {followUps.map((f) => (
                    <tr key={f.id}>
                      <td><strong>{f.patientName}</strong></td>
                      <td>{f.actionSummary}</td>
                      <td>{f.dueDate}</td>
                      <td>
                        <button
                          type="button"
                          className="mc2-btn-sm-outline"
                          onClick={() => toggleFollowUp(f.id)}
                        >
                          {f.completed ? 'Completed' : 'Mark Done'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      <ModalDialog
        open={fuOpen}
        eyebrow="FOLLOW-UP CARE"
        title="Record Clinical Follow-up"
        onClose={() => setFuOpen(false)}
      >
        <form className="hb-form-grid" onSubmit={handleSaveFollowUp}>
          <div className="hb-modal-field">
            <label htmlFor="c-pat">Patient</label>
            <select
              id="c-pat"
              value={fuPatientId}
              onChange={(e) => setFuPatientId(e.target.value)}
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({p.id})
                </option>
              ))}
            </select>
          </div>
          <div className="hb-modal-field">
            <label htmlFor="c-due">Due Date</label>
            <input
              id="c-due"
              type="date"
              required
              value={fuDue}
              onChange={(e) => setFuDue(e.target.value)}
            />
          </div>
          <div className="hb-modal-field">
            <label htmlFor="c-note">Operational Follow-up Instruction</label>
            <textarea
              id="c-note"
              required
              placeholder="e.g. Arrange 2-week blood pressure review..."
              value={fuSummary}
              onChange={(e) => setFuSummary(e.target.value)}
            />
          </div>
          <button
            type="submit"
            className="mc2-btn-black"
            style={{ width: '100%', justifyContent: 'center' }}
          >
            Save Follow-up
          </button>
        </form>
      </ModalDialog>
    </WorkspaceShell>
  );
}

/* =========================================================
   3. PATIENT WORKSPACE (/patient)
      Minimal, uncluttered self-service with matte-black hero card
   ========================================================= */
export function PatientWorkspace() {
  const { user } = useAuth();
  const { doctors, appointments, appointmentsError, isSlotTaken, bookAppointment, removeAppointment } =
    useClinicStore();

  const [view, setView] = useState('my-overview');
  const [reminderPref, setReminderPref] = useState<'Email' | 'SMS'>('Email');

  // Booking state
  const [department, setDepartment] = useState<Department>('Cardiology');
  const [doctorId, setDoctorId] = useState('doc-dube');
  const [date, setDate] = useState(TODAY_ISO);
  const [slot, setSlot] = useState<TimeSlot>('10:30 AM');
  const [visitType, setVisitType] = useState('General Consultation');
  const [bookNotice, setBookNotice] = useState<string | null>(null);

  const activeUser = user?.role === 'patient' ? user : DEMO_USERS.patient;
  const myVisits = appointments.filter((a) => a.patientId === 'PT-2026-001');
  const nextVisit = myVisits.find((a) => a.status !== 'Cancelled');

  async function handlePatientBook(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const res = await bookAppointment({
      patientId: 'PT-2026-001',
      doctorId,
      date,
      timeSlot: slot,
      visitType,
      reminderChannel: reminderPref,
      requireApproval: true,
    });
    if (!res.ok) {
      setBookNotice(res.error ?? 'Slot unavailable.');
      return;
    }
    setBookNotice(`Request submitted for ${date} at ${slot}.`);
  }

  return (
    <WorkspaceShell
      role="patient"
      activeView={view}
      onSelectView={setView}
      searchPlaceholder="Search your appointments..."
    >
      {appointmentsError && (
        <div className="mc2-toast" role="alert">
          <span>Database appointments could not be loaded: {appointmentsError}</span>
        </div>
      )}
      {view === 'my-overview' && (
        <div className="mc2-stack mc2-narrow">
          <div className="mc2-page-bar">
            <h1 className="mc2-title">Hello, {activeUser.fullName.split(' ')[0]}</h1>
            <button
              type="button"
              className="mc2-btn-black"
              onClick={() => setView('book')}
            >
              <Plus size={15} />
              <span>Book Visit</span>
            </button>
          </div>

          {/* Matte-Black Minimal Hero Card */}
          <section className="mc2-dark-hero">
            <div>
              <span className="mc2-dark-hero__label">NEXT APPOINTMENT</span>
              <h2>{nextVisit ? nextVisit.visitType : 'No upcoming visits'}</h2>
              <p>
                {nextVisit
                  ? `${nextVisit.date} · ${nextVisit.timeRangeLabel} · Suite ${nextVisit.roomCode}`
                  : 'Select an available slot to book your next clinic visit.'}
              </p>
              <div className="mc2-dark-hero__actions">
                <button
                  type="button"
                  className="mc2-btn-white"
                  onClick={() => setView('book')}
                >
                  Book Appointment
                </button>
                <button
                  type="button"
                  className="mc2-btn-dark-outline"
                  onClick={() => setReminderPref((r) => (r === 'Email' ? 'SMS' : 'Email'))}
                >
                  Reminders: {reminderPref}
                </button>
              </div>
            </div>

            {nextVisit && (
              <div className="mc2-dark-hero__pill">
                <Clock size={18} />
                <strong>{nextVisit.timeSlot}</strong>
                <span>{nextVisit.status}</span>
              </div>
            )}
          </section>

          <section className="mc2-surface">
            <div className="mc2-surface__head">
              <h2>My Appointments</h2>
            </div>

            <div className="mc2-table-wrap">
              <table className="mc2-table">
                <thead>
                  <tr>
                    <th>Visit</th>
                    <th>Clinician</th>
                    <th>Date & Time</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {myVisits.map((apt) => {
                    const doc = doctors.find((d) => d.id === apt.doctorId);
                    return (
                      <tr key={apt.id}>
                        <td>
                          <strong>{apt.visitType}</strong>
                          <span className="mc2-sub">Suite {apt.roomCode}</span>
                        </td>
                        <td>{doc?.name ?? 'Clinician'}</td>
                        <td>
                          {apt.date} · {apt.timeSlot}
                        </td>
                        <td>
                          <span className={`mc2-pill mc2-pill--${apt.status.toLowerCase().replace(/\s+/g, '-')}`}>
                            {apt.status}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="mc2-btn-sm-outline"
                            onClick={() => removeAppointment(apt.id)}
                          >
                            Cancel
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {view === 'book' && (
        <div className="mc2-stack mc2-narrow">
          <div className="mc2-page-bar">
            <h1 className="mc2-title">Book a Visit</h1>
            <button
              type="button"
              className="mc2-btn-outline"
              onClick={() => setView('my-overview')}
            >
              Back to My Visits
            </button>
          </div>

          {bookNotice && (
            <div className="mc2-toast" role="status">
              <span>{bookNotice}</span>
              <button type="button" onClick={() => setBookNotice(null)}>
                Dismiss
              </button>
            </div>
          )}

          <form className="mc2-surface mc2-pad" onSubmit={handlePatientBook}>
            <div className="hb-two-col">
              <div className="hb-modal-field">
                <label htmlFor="pt-dept">Department</label>
                <select
                  id="pt-dept"
                  value={department}
                  onChange={(e) => {
                    const d = e.target.value as Department;
                    setDepartment(d);
                    const match = doctors.find((doc) => doc.department === d);
                    if (match) setDoctorId(match.id);
                  }}
                >
                  {ALL_DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="hb-modal-field">
                <label htmlFor="pt-doc">Clinician</label>
                <select
                  id="pt-doc"
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                >
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.specialty})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="hb-modal-field">
              <label htmlFor="pt-type">Visit Type</label>
              <select
                id="pt-type"
                value={visitType}
                onChange={(e) => setVisitType(e.target.value)}
              >
                <option>General Consultation</option>
                <option>Routine Heart Checkup</option>
                <option>Follow-up Review</option>
                <option>Specialist Request</option>
              </select>
            </div>

            <div className="hb-modal-field">
              <label>Select Day</label>
              <div className="mc2-day-row">
                {ACTIVE_WEEK_DATES.map((d) => (
                  <button
                    key={d.iso}
                    type="button"
                    className={`mc2-day-btn ${date === d.iso ? 'is-active' : ''}`}
                    onClick={() => setDate(d.iso)}
                  >
                    <span>{d.short}</span>
                    <strong>{d.dayNum}</strong>
                  </button>
                ))}
              </div>
            </div>

            <div className="hb-modal-field">
              <label>Available Time Slots</label>
              <div className="mc2-slot-row">
                {CLINIC_TIME_SLOTS.map((s) => {
                  const taken = isSlotTaken(doctorId, date, s);
                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={taken}
                      className={`mc2-slot-btn ${slot === s && !taken ? 'is-active' : ''}`}
                      onClick={() => setSlot(s)}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>

            <button type="submit" className="mc2-btn-black" style={{ marginTop: 8 }}>
              <Check size={15} />
              <span>Submit Request</span>
            </button>
          </form>
        </div>
      )}
    </WorkspaceShell>
  );
}

/* =========================================================
   4. PRACTICE MANAGER WORKSPACE (/manager)
      Main priority: Clean Executive Overview (Neutral & Black, NOT blue overload!)
   ========================================================= */
const MANAGER_BARS = [
  { day: 'Mon', pct: 68 },
  { day: 'Tue', pct: 82 },
  { day: 'Wed', pct: 94 },
  { day: 'Thu', pct: 76 },
  { day: 'Fri', pct: 88 },
  { day: 'Sat', pct: 46 },
];

const DEPT_ROWS = [
  { dept: 'Cardiology', slots: 68, attendance: '91%', noShow: '4%', status: 'Optimal' },
  { dept: 'General Care', slots: 94, attendance: '87%', noShow: '7%', status: 'High Load' },
  { dept: 'Pediatrics', slots: 52, attendance: '89%', noShow: '5%', status: 'Optimal' },
  { dept: 'Orthopedics', slots: 40, attendance: '82%', noShow: '9%', status: 'Review' },
];

export function ManagerWorkspace() {
  const [view, setView] = useState('overview');
  const [search, setSearch] = useState('');
  const [exported, setExported] = useState(false);

  return (
    <WorkspaceShell
      role="manager"
      activeView={view}
      onSelectView={setView}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Filter departments..."
    >
      <div className="mc2-stack">
        <div className="mc2-page-bar">
          <h1 className="mc2-title">
            {view === 'reports' ? 'Operational Reports' : 'Practice Overview'}
          </h1>
          <button
            type="button"
            className="mc2-btn-black"
            onClick={() => setExported(true)}
          >
            <Download size={15} />
            <span>Export Summary</span>
          </button>
        </div>

        {exported && (
          <div className="mc2-toast" role="status">
            <span>Exported aggregate clinic performance summary (no patient PII).</span>
            <button type="button" onClick={() => setExported(false)}>
              Dismiss
            </button>
          </div>
        )}

        {/* Crisp Black & White KPI Row */}
        <div className="mc2-kpi-row">
          <article className="mc2-kpi-card mc2-kpi-card--dark">
            <span>Monthly Appointments</span>
            <strong>254</strong>
            <small>+9.4% vs last month · 218 attended</small>
          </article>
          <article className="mc2-kpi-card">
            <span>Slot Utilisation</span>
            <strong>86%</strong>
            <small>12 clinic rooms active across 4 departments</small>
          </article>
          <article className="mc2-kpi-card">
            <span>No-Show Rate</span>
            <strong>6.2%</strong>
            <small>-2.1% after automated reminders</small>
          </article>
        </div>

        {/* Clean Monochrome + Subtle Accent Weekly Volume Chart & Department Table */}
        <div className="mc2-mgr-grid">
          <section className="mc2-surface mc2-pad">
            <div className="mc2-surface__head">
              <h2>Weekly Volume</h2>
              <span className="mc2-sub">Aggregate visits</span>
            </div>
            <div className="mc2-bar-chart" role="img" aria-label="Weekly visit volume">
              {MANAGER_BARS.map((b) => (
                <div key={b.day} className="mc2-bar-col">
                  <div className="mc2-bar-track">
                    <span
                      className={`mc2-bar-fill ${b.day === 'Wed' ? 'is-peak' : ''}`}
                      style={{ height: `${b.pct}%` }}
                    />
                  </div>
                  <span>{b.day}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="mc2-surface">
            <div className="mc2-surface__head">
              <h2>Department Performance</h2>
              <span className="mc2-sub">No patient clinical notes</span>
            </div>
            <div className="mc2-table-wrap">
              <table className="mc2-table">
                <thead>
                  <tr>
                    <th>Department</th>
                    <th>Booked</th>
                    <th>Attendance</th>
                    <th>No-Show</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {DEPT_ROWS.filter(
                    (r) =>
                      !search.trim() ||
                      r.dept.toLowerCase().includes(search.toLowerCase()),
                  ).map((r) => (
                    <tr key={r.dept}>
                      <td><strong>{r.dept}</strong></td>
                      <td>{r.slots}</td>
                      <td>{r.attendance}</td>
                      <td>{r.noShow}</td>
                      <td>
                        <span className="mc2-pill mc2-pill--scheduled">{r.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </WorkspaceShell>
  );
}

/* =========================================================
   5. SYSTEM ADMINISTRATOR WORKSPACE (/admin)
      Clean, functional Staff Account Provisioning & RBAC Matrix
   ========================================================= */
export function AdminWorkspace() {
  const { staffAccounts, addStaffMember, toggleStaffActive } = useClinicStore();
  const [view, setView] = useState('staff');
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [staffRole, setStaffRole] = useState<StaffAccount['role']>('Clinician');
  const [dept, setDept] = useState('General Care');

  const visibleStaff = staffAccounts.filter(
    (s) =>
      !search.trim() ||
      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
      s.role.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase()),
  );

  function handleAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;
    addStaffMember(fullName, email, staffRole, dept);
    setFullName('');
    setEmail('');
    setAddOpen(false);
  }

  return (
    <WorkspaceShell
      role="admin"
      activeView={view}
      onSelectView={setView}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search staff accounts or roles..."
    >
      <div className="mc2-stack">
        <div className="mc2-page-bar">
          <h1 className="mc2-title">
            {view === 'security' ? 'Access Control Policy' : 'Staff Accounts'}
          </h1>
          <button
            type="button"
            className="mc2-btn-black"
            onClick={() => setAddOpen(true)}
          >
            <UserPlus size={15} />
            <span>Add Staff</span>
          </button>
        </div>

        <div className="mc2-kpi-row">
          <article className="mc2-kpi-card mc2-kpi-card--dark">
            <span>Total Staff Accounts</span>
            <strong>{staffAccounts.length}</strong>
            <small>{staffAccounts.filter((s) => s.active).length} active · single-role enforced</small>
          </article>
          <article className="mc2-kpi-card">
            <span>Account Lockout</span>
            <strong>15 min</strong>
            <small>Triggered after 5 incorrect password attempts</small>
          </article>
          <article className="mc2-kpi-card">
            <span>Clinical Isolation</span>
            <strong>Strict</strong>
            <small>Patient diagnoses hidden from Admin & Reception</small>
          </article>
        </div>

        {view === 'security' ? (
          <section className="mc2-surface">
            <div className="mc2-surface__head">
              <h2>Role Permission Matrix</h2>
            </div>
            <div className="mc2-table-wrap">
              <table className="mc2-table">
                <thead>
                  <tr>
                    <th>Role</th>
                    <th>Schedule</th>
                    <th>Clinical Notes</th>
                    <th>Aggregate KPIs</th>
                    <th>Staff Provisioning</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Receptionist</strong></td>
                    <td>Full clinic drag & drop</td>
                    <td>Restricted</td>
                    <td>Daily counts</td>
                    <td>No</td>
                  </tr>
                  <tr>
                    <td><strong>Clinician</strong></td>
                    <td>Assigned schedule</td>
                    <td>Read & Write</td>
                    <td>Personal caseload</td>
                    <td>No</td>
                  </tr>
                  <tr>
                    <td><strong>Patient</strong></td>
                    <td>Own visits only</td>
                    <td>No</td>
                    <td>No</td>
                    <td>No</td>
                  </tr>
                  <tr>
                    <td><strong>Practice Manager</strong></td>
                    <td>Overview only</td>
                    <td>Restricted</td>
                    <td>Full aggregate</td>
                    <td>No</td>
                  </tr>
                  <tr>
                    <td><strong>Administrator</strong></td>
                    <td>No</td>
                    <td>Restricted</td>
                    <td>System metrics</td>
                    <td>Create & Deactivate</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          <section className="mc2-surface">
            <div className="mc2-surface__head">
              <h2>Provisioned Staff</h2>
            </div>
            <div className="mc2-table-wrap">
              <table className="mc2-table">
                <thead>
                  <tr>
                    <th>Staff Member</th>
                    <th>Department</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleStaff.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.fullName}</strong>
                        <span className="mc2-sub">{s.email}</span>
                      </td>
                      <td>{s.department}</td>
                      <td>
                        <span className="mc2-tag-light">{s.role}</span>
                      </td>
                      <td>
                        <span className={`mc2-pill ${s.active ? 'mc2-pill--completed' : 'mc2-pill--cancelled'}`}>
                          {s.active ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="mc2-btn-sm-outline"
                          onClick={() => toggleStaffActive(s.id)}
                        >
                          {s.active ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      <ModalDialog
        open={addOpen}
        eyebrow="STAFF PROVISIONING"
        title="Add Staff Account"
        onClose={() => setAddOpen(false)}
      >
        <form className="hb-form-grid" onSubmit={handleAdd}>
          <div className="hb-modal-field">
            <label htmlFor="adm-name">Full Name</label>
            <input
              id="adm-name"
              type="text"
              required
              placeholder="e.g. Dr. Tumelo Modise"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div className="hb-modal-field">
            <label htmlFor="adm-email">Email</label>
            <input
              id="adm-email"
              type="email"
              required
              placeholder="t.modise@mediclinic.bw"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="hb-two-col">
            <div className="hb-modal-field">
              <label htmlFor="adm-role">Role</label>
              <select
                id="adm-role"
                value={staffRole}
                onChange={(e) => setStaffRole(e.target.value as StaffAccount['role'])}
              >
                <option value="Clinician">Clinician</option>
                <option value="Reception">Reception</option>
                <option value="Manager">Manager</option>
                <option value="Administrator">Administrator</option>
              </select>
            </div>
            <div className="hb-modal-field">
              <label htmlFor="adm-dept">Department</label>
              <input
                id="adm-dept"
                type="text"
                required
                value={dept}
                onChange={(e) => setDept(e.target.value)}
              />
            </div>
          </div>
          <button
            type="submit"
            className="mc2-btn-black"
            style={{ width: '100%', justifyContent: 'center' }}
          >
            Create Account
          </button>
        </form>
      </ModalDialog>
    </WorkspaceShell>
  );
}
