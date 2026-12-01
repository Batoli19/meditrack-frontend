import { useState, type FormEvent } from 'react';
import {
  Activity,
  Building2,
  Calendar,
  Check,
  Clock,
  Download,
  Lock,
  Plus,
  ShieldCheck,
  Stethoscope,
  UserPlus,
  Users,
} from 'lucide-react';
import { ClinicalAvatar } from '../../components/ClinicalAvatar';
import { ModalDialog } from '../../components/ModalDialog';
import { WorkspaceShell } from '../../components/WorkspaceShell';
import { useAuth } from '../auth/AuthContext';
import { DEMO_USERS } from '../auth/authTypes';
import {
  BlueAnalyticsChart,
  BlueSemiGaugeCard,
  KpiMetricCard,
  MonthlyActivityPanel,
} from './ClinicalWidgets';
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
   Shared Conflict-Safe Slot Booking Panel (Used by Patient & Reception)
   ========================================================= */
function SlotBookingDesk({ isPatientSelfService }: { isPatientSelfService: boolean }) {
  const { doctors, patients, isSlotTaken, bookAppointment } = useClinicStore();
  const [patientId, setPatientId] = useState(patients[0]?.id ?? 'PT-2026-001');
  const [department, setDepartment] = useState<Department>('Cardiology');
  const [doctorId, setDoctorId] = useState('doc-dube');
  const [selectedDate, setSelectedDate] = useState(TODAY_ISO);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot>('10:30 AM');
  const [visitType, setVisitType] = useState('Routine Heart Checkup');
  const [reminder, setReminder] = useState<'Email' | 'SMS'>('Email');
  const [notice, setNotice] = useState<{ ok: boolean; msg: string } | null>(null);

  function handleDepartmentSelect(dept: Department) {
    setDepartment(dept);
    const match = doctors.find((d) => d.department === dept);
    if (match) setDoctorId(match.id);
  }

  function handleConfirm(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const res = bookAppointment({
      patientId: isPatientSelfService ? 'PT-2026-001' : patientId,
      doctorId,
      date: selectedDate,
      timeSlot: selectedSlot,
      visitType,
      reminderChannel: reminder,
      requireApproval: isPatientSelfService,
    });

    if (!res.ok) {
      setNotice({ ok: false, msg: res.error ?? 'Slot unavailable.' });
      return;
    }

    setNotice({
      ok: true,
      msg: isPatientSelfService
        ? `Request submitted for ${selectedDate} at ${selectedSlot}. Reception will verify clinician availability.`
        : `Confirmed appointment on ${selectedDate} at ${selectedSlot}. Slot is now locked against double-booking.`,
    });
  }

  return (
    <div className="hb-booking-grid">
      <form className="hb-card hb-pad-card" onSubmit={handleConfirm}>
        <div className="hb-card-head">
          <div>
            <h2 className="hb-page-title" style={{ fontSize: 22 }}>
              {isPatientSelfService ? 'Request an Appointment' : 'Front-Desk Appointment Booking'}
            </h2>
            <p className="hb-page-sub">
              {isPatientSelfService
                ? 'Choose your preferred clinician, date, and open 30-minute time slot.'
                : 'Book phone or walk-in visits using real-time clinician slot clash protection.'}
            </p>
          </div>
        </div>

        {notice && (
          <div className={`hb-alert ${notice.ok ? 'hb-alert--info' : 'hb-alert--error'}`}>
            <span>{notice.msg}</span>
          </div>
        )}

        {!isPatientSelfService && (
          <div className="hb-modal-field">
            <label htmlFor="desk-pat">Patient Record</label>
            <select
              id="desk-pat"
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} — {p.id} ({p.phone})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="hb-two-col">
          <div className="hb-modal-field">
            <label htmlFor="desk-dept">Department</label>
            <select
              id="desk-dept"
              value={department}
              onChange={(e) => handleDepartmentSelect(e.target.value as Department)}
            >
              {ALL_DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="hb-modal-field">
            <label htmlFor="desk-doc">Attending Clinician</label>
            <select
              id="desk-doc"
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

        <div className="hb-two-col">
          <div className="hb-modal-field">
            <label htmlFor="desk-visit">Consultation Type</label>
            <select
              id="desk-visit"
              value={visitType}
              onChange={(e) => setVisitType(e.target.value)}
            >
              <option>General Consultation</option>
              <option>Routine Heart Checkup</option>
              <option>Follow-up Review</option>
              <option>Specialist Referral Request</option>
            </select>
          </div>

          <div className="hb-modal-field">
            <label htmlFor="desk-rem">Reminder Notification</label>
            <select
              id="desk-rem"
              value={reminder}
              onChange={(e) => setReminder(e.target.value as 'Email' | 'SMS')}
            >
              <option value="Email">Email Notification</option>
              <option value="SMS">SMS Notification</option>
            </select>
          </div>
        </div>

        <div className="hb-modal-field">
          <label>Select Clinic Day (October 2026)</label>
          <div className="hb-day-strip">
            {ACTIVE_WEEK_DATES.map((d) => (
              <button
                key={d.iso}
                type="button"
                className={`hb-day-pill ${selectedDate === d.iso ? 'is-active' : ''}`}
                onClick={() => {
                  setSelectedDate(d.iso);
                  setNotice(null);
                }}
              >
                <span>{d.short}</span>
                <strong>{d.dayNum}</strong>
              </button>
            ))}
          </div>
        </div>

        <div className="hb-modal-field">
          <label>Available 30-Minute Time Slots ({selectedDate})</label>
          <div className="hb-slot-pills">
            {CLINIC_TIME_SLOTS.map((slot) => {
              const taken = isSlotTaken(doctorId, selectedDate, slot);
              const active = selectedSlot === slot && !taken;
              return (
                <button
                  key={slot}
                  type="button"
                  disabled={taken}
                  className={`hb-slot-pill ${active ? 'is-active' : ''}`}
                  onClick={() => {
                    setSelectedSlot(slot);
                    setNotice(null);
                  }}
                >
                  {slot}
                </button>
              );
            })}
          </div>
        </div>

        <button type="submit" className="hb-btn-primary" style={{ marginTop: 8 }}>
          <Check size={15} />
          <span>{isPatientSelfService ? 'Submit Booking Request' : 'Confirm & Lock Slot'}</span>
        </button>
      </form>

      <MonthlyActivityPanel
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        appointments={[]}
        stat1={{ label: 'Slot Length', value: '30 mins' }}
        stat2={{ label: 'Clash Rule', value: 'Enforced' }}
        stat3={{ label: 'Reminder', value: reminder }}
      />
    </div>
  );
}

/* =========================================================
   1. CLINICIAN WORKSPACE (/clinician — Image 4 + Image 3 + Image 2)
      Only role authorised to see clinical diagnoses & consultation notes!
   ========================================================= */
export function ClinicianWorkspace() {
  const { user } = useAuth();
  const { patients, appointments, followUps, addFollowUp, toggleFollowUp } = useClinicStore();
  const [view, setView] = useState('overview');
  const [search, setSearch] = useState('');
  const [selectedDate, setSelectedDate] = useState(TODAY_ISO);

  const [fuModalOpen, setFuModalOpen] = useState(false);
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

  function handleCreateFollowUp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!fuSummary.trim()) return;
    addFollowUp(fuPatientId, activeUser.fullName, 'Cardiology', fuSummary, fuDue);
    setFuSummary('');
    setFuModalOpen(false);
  }

  return (
    <WorkspaceShell
      role="clinician"
      activeView={view}
      onSelectView={setView}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search assigned patients, rooms, or diagnoses..."
    >
      {view === 'overview' && (
        <div className="hb-stack">
          <div className="hb-page-head">
            <div>
              <h1 className="hb-page-title">Good Morning, {activeUser.fullName}</h1>
              <p className="hb-page-sub">
                Your clinical rounds, consultation outcomes, and assigned patient diagnoses.
              </p>
            </div>
            <button
              type="button"
              className="hb-btn-primary"
              onClick={() => setFuModalOpen(true)}
            >
              <Plus size={15} />
              <span>Record Follow-up</span>
            </button>
          </div>

          {/* 3 Glass KPI Cards (Matches Image 4!) */}
          <div className="hb-kpi-grid">
            <KpiMetricCard
              icon={<Users size={18} />}
              title="Assigned Patients"
              value="102"
              trend="+12.8% vs last month"
              leftLabel="New patients"
              leftVal="48"
              rightLabel="Follow-up care"
              rightVal="54"
            />
            <KpiMetricCard
              icon={<Building2 size={18} />}
              title="Consultation Suites"
              value="08"
              trend="100% equipped"
              leftLabel="General Suites"
              leftVal="05"
              rightLabel="Specialist Suites"
              rightVal="03"
            />
            <KpiMetricCard
              icon={<Calendar size={18} />}
              title="Consultations"
              value="64"
              trend="+4.2% this week"
              leftLabel="Completed"
              leftVal="51"
              rightLabel="Scheduled"
              rightVal="13"
            />
          </div>

          {/* Analytics Bar Chart + Semi-Circle Gauge (Matches Image 4!) */}
          <div className="hb-analytics-row">
            <BlueAnalyticsChart
              title="Clinical Consultations"
              headline="48"
              delta="+6.8% vs previous week"
            />
            <BlueSemiGaugeCard
              title="Care Outcomes"
              topMetric="102"
              topUnit="Patients"
              leg1Label="Routine Care"
              leg1Val="68%"
              leg2Label="Follow-up"
              leg2Val="32%"
              centerTitle="Follow-up Adherence"
              centerValue="92%"
            />
          </div>

          {/* Bottom Split: Monthly Activity + Clinical Patient Table WITH Diagnosis (Matches Image 3 & 4!) */}
          <div className="hb-bottom-clinician-row">
            <MonthlyActivityPanel
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              appointments={appointments}
            />

            <section className="hb-card hb-pad-card" aria-labelledby="clin-progress-heading">
              <div className="hb-card-head">
                <h2 id="clin-progress-heading" className="hb-section-title">
                  Your patients this month
                </h2>
                <span className="hb-outline-pill">
                  <Lock size={12} />
                  <span>Clinician-Only View</span>
                </span>
              </div>

              <div className="hb-table-wrap">
                <table className="hb-table">
                  <thead>
                    <tr>
                      <th>NO. ROOM</th>
                      <th>PATIENT NAME</th>
                      <th>AGE</th>
                      <th>DIAGNOSIS</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPatients.map((pat) => (
                      <tr key={pat.id}>
                        <td className="hb-mono">{pat.roomCode}</td>
                        <td>
                          <div className="hb-person-cell">
                            <ClinicalAvatar
                              initials={pat.initials}
                              portrait={pat.portrait}
                              size={34}
                            />
                            <div>
                              <strong>{pat.fullName}</strong>
                              <small>{pat.email}</small>
                            </div>
                          </div>
                        </td>
                        <td>{pat.age} years</td>
                        <td>
                          <strong>{pat.diagnosis}</strong>
                        </td>
                        <td>
                          <span
                            className={`hb-stage-pill hb-stage-pill--${pat.careStage
                              .toLowerCase()
                              .replace(/\s+/g, '-')}`}
                          >
                            <i />
                            {pat.careStage}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      )}

      {view === 'schedule' && (
        <ScheduleCalendarSection
          role="clinician"
          defaultAxis="weekdays"
          showLateralPanel
          searchQuery={search}
        />
      )}

      {(view === 'patients' || view === 'consultations') && (
        <section className="hb-card hb-pad-card">
          <div className="hb-card-head">
            <div>
              <h1 className="hb-page-title" style={{ fontSize: 22 }}>
                Authorised Clinical Patient Records
              </h1>
              <p className="hb-page-sub">
                Medical histories and diagnoses visible strictly to authorised clinicians.
              </p>
            </div>
            <button
              type="button"
              className="hb-btn-primary"
              onClick={() => setFuModalOpen(true)}
            >
              <Plus size={15} />
              <span>Add Follow-up Plan</span>
            </button>
          </div>

          <div className="hb-table-wrap">
            <table className="hb-table">
              <thead>
                <tr>
                  <th>NO. ROOM</th>
                  <th>PATIENT NAME</th>
                  <th>AGE</th>
                  <th>CLINICAL DIAGNOSIS</th>
                  <th>CARE STAGE</th>
                </tr>
              </thead>
              <tbody>
                {filteredPatients.map((pat) => (
                  <tr key={pat.id}>
                    <td className="hb-mono">{pat.roomCode}</td>
                    <td>
                      <div className="hb-person-cell">
                        <ClinicalAvatar
                          initials={pat.initials}
                          portrait={pat.portrait}
                          size={34}
                        />
                        <div>
                          <strong>{pat.fullName}</strong>
                          <small>{pat.phone}</small>
                        </div>
                      </div>
                    </td>
                    <td>{pat.age} years</td>
                    <td>{pat.diagnosis}</td>
                    <td>
                      <span
                        className={`hb-stage-pill hb-stage-pill--${pat.careStage
                          .toLowerCase()
                          .replace(/\s+/g, '-')}`}
                      >
                        <i />
                        {pat.careStage}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {view === 'followups' && (
        <section className="hb-card hb-pad-card">
          <div className="hb-card-head">
            <div>
              <h1 className="hb-page-title" style={{ fontSize: 22 }}>
                Clinical Follow-up Plans
              </h1>
              <p className="hb-page-sub">
                Assign operational follow-up tasks to reception without exposing confidential notes.
              </p>
            </div>
            <button
              type="button"
              className="hb-btn-primary"
              onClick={() => setFuModalOpen(true)}
            >
              <Plus size={15} />
              <span>Record Follow-up</span>
            </button>
          </div>

          <div className="hb-table-wrap">
            <table className="hb-table">
              <thead>
                <tr>
                  <th>PATIENT</th>
                  <th>ACTION SUMMARY</th>
                  <th>DUE DATE</th>
                  <th>STATUS</th>
                  <th>UPDATE</th>
                </tr>
              </thead>
              <tbody>
                {followUps.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <div className="hb-person-cell">
                        <ClinicalAvatar
                          initials={f.patientName.slice(0, 2).toUpperCase()}
                          portrait={f.patientPortrait}
                          size={32}
                        />
                        <strong>{f.patientName}</strong>
                      </div>
                    </td>
                    <td>{f.actionSummary}</td>
                    <td>{f.dueDate}</td>
                    <td>
                      <span
                        className={`hb-stage-pill ${
                          f.completed ? 'hb-stage-pill--recovered' : 'hb-stage-pill--follow-up'
                        }`}
                      >
                        <i />
                        {f.completed ? 'Completed' : 'Pending'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="hb-outline-btn-sm"
                        onClick={() => toggleFollowUp(f.id)}
                      >
                        {f.completed ? 'Reopen' : 'Mark Complete'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <ModalDialog
        open={fuModalOpen}
        eyebrow="CLINICAL CONTINUITY (US5)"
        title="Record Follow-up Requirement"
        onClose={() => setFuModalOpen(false)}
      >
        <form className="hb-form-grid" onSubmit={handleCreateFollowUp}>
          <div className="hb-modal-field">
            <label htmlFor="cf-pat">Patient</label>
            <select
              id="cf-pat"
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
            <label htmlFor="cf-due">Target Due Date</label>
            <input
              id="cf-due"
              type="date"
              required
              value={fuDue}
              onChange={(e) => setFuDue(e.target.value)}
            />
          </div>
          <div className="hb-modal-field">
            <label htmlFor="cf-sum">Operational Instruction for Reception</label>
            <textarea
              id="cf-sum"
              required
              placeholder="e.g. Call patient to book 2-week blood pressure checkup..."
              value={fuSummary}
              onChange={(e) => setFuSummary(e.target.value)}
            />
          </div>
          <button type="submit" className="hb-btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
            Save Follow-up Plan
          </button>
        </form>
      </ModalDialog>
    </WorkspaceShell>
  );
}

/* =========================================================
   2. RECEPTION WORKSPACE (/reception — Image 2 + Image 1)
      Operational Front-Desk Command Center (NO clinical diagnoses!)
   ========================================================= */
export function ReceptionWorkspace() {
  const { doctors, patients, appointments, followUps, updateAppointmentStatus, toggleFollowUp } =
    useClinicStore();
  const [view, setView] = useState('schedule');
  const [search, setSearch] = useState('');

  const pendingRequests = appointments.filter((a) => a.status === 'Pending');

  return (
    <WorkspaceShell
      role="reception"
      activeView={view}
      onSelectView={setView}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search patient bookings, phone numbers, or clinicians..."
      pendingBadgeCount={pendingRequests.length}
    >
      {view === 'schedule' && (
        <div className="hb-stack">
          {/* Front-Desk Pending Verification Banner */}
          {pendingRequests.length > 0 && (
            <section className="hb-card hb-reception-queue">
              <div className="hb-reception-queue__left">
                <span className="hb-queue-badge">{pendingRequests.length} Pending</span>
                <div>
                  <strong>Requests awaiting clinician availability check</strong>
                  <span>
                    Verify clinician rota before confirming patient bookings.
                  </span>
                </div>
              </div>
              <div className="hb-reception-queue__items">
                {pendingRequests.slice(0, 2).map((req) => (
                  <div key={req.id} className="hb-queue-chip">
                    <span>
                      <b>{req.patientName}</b> · {req.timeSlot}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateAppointmentStatus(req.id, 'Scheduled')}
                    >
                      Confirm
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          <ScheduleCalendarSection
            role="reception"
            defaultAxis="doctors"
            showLateralPanel
            searchQuery={search}
          />
        </div>
      )}

      {view === 'appointments' && (
        <ScheduleCalendarSection
          role="reception"
          defaultAxis="weekdays"
          showLateralPanel={false}
          searchQuery={search}
        />
      )}

      {view === 'book' && <SlotBookingDesk isPatientSelfService={false} />}

      {view === 'patients' && (
        <section className="hb-card hb-pad-card">
          <div className="hb-card-head">
            <div>
              <h1 className="hb-page-title" style={{ fontSize: 22 }}>
                Operational Patient Directory
              </h1>
              <p className="hb-page-sub">
                Front-desk identity & contact details only — confidential clinical diagnoses are
                hidden.
              </p>
            </div>
            <button
              type="button"
              className="hb-btn-primary"
              onClick={() => setView('book')}
            >
              <UserPlus size={15} />
              <span>Book for Patient</span>
            </button>
          </div>

          <div className="hb-table-wrap">
            <table className="hb-table">
              <thead>
                <tr>
                  <th>PATIENT ID</th>
                  <th>PATIENT NAME</th>
                  <th>DATE OF BIRTH</th>
                  <th>PHONE</th>
                  <th>REMINDER</th>
                  <th>BOOKING STATUS</th>
                </tr>
              </thead>
              <tbody>
                {patients.map((p) => (
                  <tr key={p.id}>
                    <td className="hb-mono">{p.id}</td>
                    <td>
                      <div className="hb-person-cell">
                        <ClinicalAvatar
                          initials={p.initials}
                          portrait={p.portrait}
                          size={34}
                        />
                        <div>
                          <strong>{p.fullName}</strong>
                          <small>{p.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>{p.dateOfBirth}</td>
                    <td>{p.phone}</td>
                    <td>{p.reminderChannel}</td>
                    <td>
                      <span className="hb-stage-pill hb-stage-pill--consultation">
                        <i />
                        {p.careStage}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {view === 'doctors' && (
        <div className="hb-stack">
          <div className="hb-page-head">
            <div>
              <h1 className="hb-page-title">Clinicians on Duty</h1>
              <p className="hb-page-sub">
                Verify clinician availability and assigned suites before confirming requests.
              </p>
            </div>
          </div>

          <div className="hb-doctors-cards-grid">
            {doctors.map((d) => (
              <article key={d.id} className="hb-card hb-pad-card hb-doc-tile">
                <div className="hb-person-cell">
                  <ClinicalAvatar
                    initials={d.initials}
                    portrait={d.portrait}
                    size={48}
                    onlineDot
                  />
                  <div>
                    <strong>{d.name}</strong>
                    <small>
                      {d.specialty} · Suite {d.room}
                    </small>
                  </div>
                </div>
                <div className="hb-doc-tile__foot">
                  <span className="hb-stage-pill hb-stage-pill--recovered">
                    <i />
                    {d.dutyStatus}
                  </span>
                  <button
                    type="button"
                    className="hb-outline-btn-sm"
                    onClick={() => setView('book')}
                  >
                    Book Slot
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {view === 'followups' && (
        <section className="hb-card hb-pad-card">
          <div className="hb-card-head">
            <div>
              <h1 className="hb-page-title" style={{ fontSize: 22 }}>
                Reception Follow-up Call Queue
              </h1>
              <p className="hb-page-sub">
                Outstanding operational follow-up bookings requested by clinicians (US11).
              </p>
            </div>
          </div>

          <div className="hb-table-wrap">
            <table className="hb-table">
              <thead>
                <tr>
                  <th>PATIENT</th>
                  <th>REQUESTING CLINICIAN</th>
                  <th>OPERATIONAL TASK</th>
                  <th>DUE DATE</th>
                  <th>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {followUps.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <strong>{f.patientName}</strong>
                    </td>
                    <td>{f.doctorName}</td>
                    <td>{f.actionSummary}</td>
                    <td>{f.dueDate}</td>
                    <td>
                      <button
                        type="button"
                        className="hb-outline-btn-sm"
                        onClick={() => toggleFollowUp(f.id)}
                      >
                        {f.completed ? 'Completed' : 'Mark Contacted'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </WorkspaceShell>
  );
}

/* =========================================================
   3. PRACTICE / CLINIC MANAGER WORKSPACE (/manager — Image 4 Executive)
      Aggregate Analytics & Department Throughput ONLY (Zero patient PII/diagnoses!)
   ========================================================= */
const DEPT_METRICS = [
  { dept: 'Cardiology', clinicians: 2, booked: 68, attendance: '91%', noShow: '4%', status: 'Optimal' },
  { dept: 'General Care', clinicians: 3, booked: 94, attendance: '87%', noShow: '7%', status: 'High Demand' },
  { dept: 'Pediatrics', clinicians: 2, booked: 52, attendance: '89%', noShow: '5%', status: 'Optimal' },
  { dept: 'Orthopedics', clinicians: 2, booked: 40, attendance: '82%', noShow: '9%', status: 'Review Buffer' },
];

export function ManagerWorkspace() {
  const { appointments } = useClinicStore();
  const [view, setView] = useState('analytics');
  const [search, setSearch] = useState('');
  const [selectedDate, setSelectedDate] = useState(TODAY_ISO);
  const [exported, setExported] = useState(false);

  return (
    <WorkspaceShell
      role="manager"
      activeView={view}
      onSelectView={setView}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Filter departments or operational KPIs..."
    >
      {(view === 'analytics' || view === 'reports' || view === 'departments') && (
        <div className="hb-stack">
          <div className="hb-page-head">
            <div>
              <h1 className="hb-page-title">Practice Operations & Analytics</h1>
              <p className="hb-page-sub">
                Aggregate appointment throughput, room utilisation, and attendance trends. Patient
                identities and clinical notes are restricted.
              </p>
            </div>
            <button
              type="button"
              className="hb-btn-primary"
              onClick={() => setExported(true)}
            >
              <Download size={15} />
              <span>Export Monthly Report</span>
            </button>
          </div>

          {exported && (
            <div className="hb-alert hb-alert--info" role="status">
              <span>Aggregate clinic utilisation report prepared (zero patient PII included).</span>
              <button type="button" onClick={() => setExported(false)}>
                Dismiss
              </button>
            </div>
          )}

          <div className="hb-kpi-grid">
            <KpiMetricCard
              icon={<Calendar size={18} />}
              title="Monthly Bookings"
              value="254"
              trend="+9.4% vs last month"
              leftLabel="Attended"
              leftVal="218"
              rightLabel="Cancelled / No-show"
              rightVal="36"
            />
            <KpiMetricCard
              icon={<Building2 size={18} />}
              title="Overall Rooms"
              value="12"
              trend="86% slot fill rate"
              leftLabel="General Rooms"
              leftVal="08"
              rightLabel="Specialist Suites"
              rightVal="04"
            />
            <KpiMetricCard
              icon={<Activity size={18} />}
              title="Attendance Rate"
              value="86%"
              trend="+2.1% post-reminders"
              leftLabel="On-time check-ins"
              leftVal="196"
              rightLabel="Rescheduled"
              rightVal="22"
            />
          </div>

          <div className="hb-analytics-row">
            <BlueAnalyticsChart
              title="Weekly Clinic Throughput"
              headline="254"
              delta="+9.4% vs previous month"
            />
            <BlueSemiGaugeCard
              title="Slot Capacity Mix"
              topMetric="86%"
              topUnit="Utilised"
              leg1Label="Attended"
              leg1Val="86%"
              leg2Label="Unfilled / Cancelled"
              leg2Val="14%"
              centerTitle="Monthly Visits"
              centerValue="254+"
            />
          </div>

          <div className="hb-bottom-clinician-row">
            <MonthlyActivityPanel
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              appointments={appointments.map((a) => ({
                ...a,
                patientName: `${a.department} Slot`,
              }))}
              stat1={{ label: 'Avg Utilisation', value: '86%' }}
              stat2={{ label: 'No-Show Rate', value: '6.2%' }}
              stat3={{ label: 'Peak Day', value: 'Wednesday' }}
            />

            <section className="hb-card hb-pad-card">
              <div className="hb-card-head">
                <h2 className="hb-section-title">Department Efficiency Summary</h2>
                <span className="hb-outline-pill">Aggregate Only</span>
              </div>
              <div className="hb-table-wrap">
                <table className="hb-table">
                  <thead>
                    <tr>
                      <th>DEPARTMENT</th>
                      <th>CLINICIANS</th>
                      <th>BOOKED VISITS</th>
                      <th>ATTENDANCE</th>
                      <th>NO-SHOWS</th>
                      <th>CAPACITY</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DEPT_METRICS.filter(
                      (m) =>
                        !search.trim() ||
                        m.dept.toLowerCase().includes(search.toLowerCase()),
                    ).map((m) => (
                      <tr key={m.dept}>
                        <td>
                          <strong>{m.dept}</strong>
                        </td>
                        <td>{m.clinicians} active</td>
                        <td>{m.booked} slots</td>
                        <td>{m.attendance}</td>
                        <td>{m.noShow}</td>
                        <td>
                          <span className="hb-stage-pill hb-stage-pill--consultation">
                            <i />
                            {m.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      )}

      {view === 'rota' && (
        <ScheduleCalendarSection
          role="manager"
          defaultAxis="weekdays"
          showLateralPanel={false}
          searchQuery={search}
        />
      )}
    </WorkspaceShell>
  );
}

/* =========================================================
   4. PATIENT WORKSPACE (/patient — Self-Service Personal Portal)
      Strictly scoped to Naledi Mokoena's own visits & booking flow!
   ========================================================= */
export function PatientWorkspace() {
  const { user } = useAuth();
  const { doctors, appointments, followUps, updateAppointmentStatus } = useClinicStore();
  const [view, setView] = useState('my-overview');
  const [selectedDate, setSelectedDate] = useState(TODAY_ISO);
  const [reminderPref, setReminderPref] = useState<'Email' | 'SMS'>('Email');

  const activeUser = user?.role === 'patient' ? user : DEMO_USERS.patient;
  const myAppointments = appointments.filter((a) => a.patientId === 'PT-2026-001');
  const myFollowUps = followUps.filter((f) => f.patientId === 'PT-2026-001');
  const nextConfirmed = myAppointments.find(
    (a) => a.status === 'Scheduled' || a.status === 'Checked In',
  );

  return (
    <WorkspaceShell
      role="patient"
      activeView={view}
      onSelectView={setView}
      searchPlaceholder="Search my appointments or reminders..."
    >
      {view === 'my-overview' && (
        <div className="hb-schedule-with-lateral">
          <div className="hb-stack">
            <div className="hb-page-head">
              <div>
                <h1 className="hb-page-title">Hello, {activeUser.fullName}</h1>
                <p className="hb-page-sub">
                  Manage your upcoming clinic visits, booking requests, and reminder preferences.
                </p>
              </div>
              <button
                type="button"
                className="hb-btn-primary"
                onClick={() => setView('book')}
              >
                <Plus size={15} />
                <span>Book Appointment</span>
              </button>
            </div>

            {/* Personal Next Visit Hero Card */}
            <section className="hb-patient-hero">
              <div>
                <span className="hb-patient-hero__eyebrow">YOUR NEXT CLINIC VISIT</span>
                <h2>
                  {nextConfirmed ? nextConfirmed.visitType : 'No confirmed visit scheduled'}
                </h2>
                <p>
                  {nextConfirmed
                    ? `${nextConfirmed.date} · ${nextConfirmed.timeRangeLabel} · Suite ${nextConfirmed.roomCode} (${nextConfirmed.department})`
                    : 'Request a convenient 30-minute consultation slot at Central Community Clinic.'}
                </p>
                <div className="hb-patient-hero__btns">
                  <button
                    type="button"
                    className="hb-btn-white"
                    onClick={() => setView('book')}
                  >
                    Book Another Visit
                  </button>
                  <button
                    type="button"
                    className="hb-btn-glass"
                    onClick={() =>
                      setReminderPref((p) => (p === 'Email' ? 'SMS' : 'Email'))
                    }
                  >
                    Reminders: {reminderPref}
                  </button>
                </div>
              </div>

              <div className="hb-patient-hero__badge">
                <Clock size={20} />
                <strong>{nextConfirmed ? nextConfirmed.timeSlot : 'Open'}</strong>
                <span>{nextConfirmed ? nextConfirmed.status : 'Select slot'}</span>
              </div>
            </section>

            {/* My Appointments & Pending Requests Card */}
            <section className="hb-card hb-pad-card">
              <div className="hb-card-head">
                <h2 className="hb-section-title">My Appointments & Requests</h2>
                <span className="hb-outline-pill">Private Patient View</span>
              </div>

              <div className="hb-table-wrap">
                <table className="hb-table">
                  <thead>
                    <tr>
                      <th>VISIT TYPE</th>
                      <th>CLINICIAN</th>
                      <th>DATE & TIME</th>
                      <th>STATUS</th>
                      <th>MANAGE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myAppointments.map((apt) => {
                      const doc = doctors.find((d) => d.id === apt.doctorId);
                      return (
                        <tr key={apt.id}>
                          <td>
                            <strong>{apt.visitType}</strong>
                            <small style={{ display: 'block', color: '#64748b' }}>
                              Suite {apt.roomCode}
                            </small>
                          </td>
                          <td>{doc?.name ?? 'Clinic Doctor'}</td>
                          <td>
                            {apt.date} · {apt.timeSlot}
                          </td>
                          <td>
                            <span
                              className={`hb-stage-pill ${
                                apt.status === 'Pending'
                                  ? 'hb-stage-pill--follow-up'
                                  : apt.status === 'Cancelled'
                                    ? 'hb-stage-pill--cancelled'
                                    : 'hb-stage-pill--recovered'
                              }`}
                            >
                              <i />
                              {apt.status}
                            </span>
                          </td>
                          <td>
                            {apt.status !== 'Cancelled' && (
                              <button
                                type="button"
                                className="hb-outline-btn-sm"
                                onClick={() =>
                                  updateAppointmentStatus(apt.id, 'Cancelled')
                                }
                              >
                                Cancel
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <MonthlyActivityPanel
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            appointments={myAppointments}
            stat1={{ label: 'Upcoming', value: `${myAppointments.filter((a) => a.status !== 'Cancelled').length} visits` }}
            stat2={{ label: 'Reminders', value: reminderPref }}
            stat3={{ label: 'Clinic', value: 'Central' }}
          />
        </div>
      )}

      {view === 'book' && <SlotBookingDesk isPatientSelfService />}

      {view === 'my-visits' && (
        <ScheduleCalendarSection
          role="patient"
          defaultAxis="weekdays"
          showLateralPanel
        />
      )}

      {view === 'my-followups' && (
        <section className="hb-card hb-pad-card">
          <h1 className="hb-page-title" style={{ fontSize: 22, marginBottom: 14 }}>
            My Care Reminders
          </h1>
          <div className="hb-stack">
            {myFollowUps.map((f) => (
              <div key={f.id} className="hb-agenda-pill" style={{ padding: '14px 18px' }}>
                <span className="hb-agenda-ring hb-agenda-ring--blue" />
                <strong className="hb-agenda-pill__title">
                  {f.actionSummary} — {f.doctorName}
                </strong>
                <span className="hb-agenda-pill__time">Due {f.dueDate}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </WorkspaceShell>
  );
}

/* =========================================================
   5. SYSTEM ADMINISTRATOR WORKSPACE (/admin — Account & RBAC Governance)
      Manages Staff Accounts & Security ONLY (Zero patient or clinical data!)
   ========================================================= */
export function AdminWorkspace() {
  const { staffAccounts, addStaffMember, toggleStaffActive } = useClinicStore();
  const [view, setView] = useState('staff');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [staffRole, setStaffRole] = useState<StaffAccount['role']>('Clinician');
  const [dept, setDept] = useState('General Care');

  const visibleStaff = staffAccounts.filter(
    (s) =>
      !search.trim() ||
      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
      s.role.toLowerCase().includes(search.toLowerCase()),
  );

  function handleAddStaff(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;
    addStaffMember(fullName, email, staffRole, dept);
    setFullName('');
    setEmail('');
    setModalOpen(false);
  }

  return (
    <WorkspaceShell
      role="admin"
      activeView={view}
      onSelectView={setView}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search staff accounts or role permissions..."
    >
      <div className="hb-stack">
        <div className="hb-page-head">
          <div>
            <h1 className="hb-page-title">
              {view === 'security'
                ? 'Access Control & Security Policy'
                : view === 'facilities'
                  ? 'Clinic Suites & Slot Configuration'
                  : 'Staff Accounts & Role Governance'}
            </h1>
            <p className="hb-page-sub">
              Provision single-role staff accounts and enforce least-privilege access (US7).
              Patient medical records are inaccessible to administrators.
            </p>
          </div>
          <button
            type="button"
            className="hb-btn-primary"
            onClick={() => setModalOpen(true)}
          >
            <UserPlus size={15} />
            <span>Add Staff Member</span>
          </button>
        </div>

        <div className="hb-kpi-grid">
          <KpiMetricCard
            icon={<Users size={18} />}
            title="Staff Accounts"
            value={String(staffAccounts.length).padStart(2, '0')}
            trend="Single-role enforced"
            leftLabel="Active"
            leftVal={String(staffAccounts.filter((s) => s.active).length)}
            rightLabel="Deactivated"
            rightVal={String(staffAccounts.filter((s) => !s.active).length)}
          />
          <KpiMetricCard
            icon={<Stethoscope size={18} />}
            title="Authorised Clinicians"
            value="04"
            trend="Clinical notes scoped"
            leftLabel="Central Clinic"
            leftVal="04"
            rightLabel="Home Read-Access"
            rightVal="Enabled"
          />
          <KpiMetricCard
            icon={<ShieldCheck size={18} />}
            title="Lockout Protection"
            value="15m"
            trend="After 5 failed logins"
            leftLabel="Password min"
            leftVal="8 chars"
            rightLabel="Session store"
            rightVal="Redis"
          />
        </div>

        {view === 'security' ? (
          <section className="hb-card hb-pad-card">
            <h2 className="hb-section-title" style={{ marginBottom: 14 }}>
              Role-Based Access Control (RBAC) Matrix
            </h2>
            <div className="hb-table-wrap">
              <table className="hb-table">
                <thead>
                  <tr>
                    <th>PERSONA</th>
                    <th>APPOINTMENT BOOKING</th>
                    <th>CLINICAL DIAGNOSES</th>
                    <th>AGGREGATE REPORTS</th>
                    <th>USER GOVERNANCE</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Patient</strong></td>
                    <td>Own visits only</td>
                    <td>Hidden</td>
                    <td>Hidden</td>
                    <td>Hidden</td>
                  </tr>
                  <tr>
                    <td><strong>Receptionist</strong></td>
                    <td>Clinic-wide operational</td>
                    <td>Strictly Hidden</td>
                    <td>Daily counts</td>
                    <td>Hidden</td>
                  </tr>
                  <tr>
                    <td><strong>Clinician</strong></td>
                    <td>Assigned schedule</td>
                    <td>Full Read / Write</td>
                    <td>Personal caseload</td>
                    <td>Hidden</td>
                  </tr>
                  <tr>
                    <td><strong>Practice Manager</strong></td>
                    <td>Anonymised rota</td>
                    <td>Strictly Hidden</td>
                    <td>Full Aggregate KPIs</td>
                    <td>Hidden</td>
                  </tr>
                  <tr>
                    <td><strong>System Administrator</strong></td>
                    <td>Hidden</td>
                    <td>Strictly Hidden</td>
                    <td>System health only</td>
                    <td>Create / Deactivate</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          <section className="hb-card hb-pad-card">
            <div className="hb-card-head">
              <h2 className="hb-section-title">Provisioned Clinic Staff</h2>
              <span className="hb-outline-pill">Immediate revocation on deactivate</span>
            </div>

            <div className="hb-table-wrap">
              <table className="hb-table">
                <thead>
                  <tr>
                    <th>STAFF ID</th>
                    <th>STAFF MEMBER</th>
                    <th>DEPARTMENT</th>
                    <th>ASSIGNED ROLE</th>
                    <th>STATUS</th>
                    <th>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleStaff.map((s) => (
                    <tr key={s.id}>
                      <td className="hb-mono">{s.id}</td>
                      <td>
                        <div className="hb-person-cell">
                          <ClinicalAvatar
                            initials={s.initials}
                            portrait={s.portrait}
                            size={34}
                          />
                          <div>
                            <strong>{s.fullName}</strong>
                            <small>{s.email}</small>
                          </div>
                        </div>
                      </td>
                      <td>{s.department}</td>
                      <td>
                        <span className="hb-outline-pill">{s.role}</span>
                      </td>
                      <td>
                        <span
                          className={`hb-stage-pill ${
                            s.active ? 'hb-stage-pill--recovered' : 'hb-stage-pill--cancelled'
                          }`}
                        >
                          <i />
                          {s.active ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="hb-outline-btn-sm"
                          onClick={() => toggleStaffActive(s.id)}
                        >
                          {s.active ? 'Deactivate' : 'Reactivate'}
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
        open={modalOpen}
        eyebrow="STAFF PROVISIONING (US7)"
        title="Create Staff Account"
        onClose={() => setModalOpen(false)}
      >
        <form className="hb-form-grid" onSubmit={handleAddStaff}>
          <div className="hb-modal-field">
            <label htmlFor="stf-name">Full Name</label>
            <input
              id="stf-name"
              type="text"
              required
              placeholder="e.g. Dr. Tumelo Modise"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
          <div className="hb-modal-field">
            <label htmlFor="stf-email">Clinic Email</label>
            <input
              id="stf-email"
              type="email"
              required
              placeholder="t.modise@mediclinic.bw"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="hb-two-col">
            <div className="hb-modal-field">
              <label htmlFor="stf-role">Assigned Role</label>
              <select
                id="stf-role"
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
              <label htmlFor="stf-dept">Department</label>
              <input
                id="stf-dept"
                type="text"
                required
                value={dept}
                onChange={(e) => setDept(e.target.value)}
              />
            </div>
          </div>
          <button type="submit" className="hb-btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
            Provision Account
          </button>
        </form>
      </ModalDialog>
    </WorkspaceShell>
  );
}
