import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronRight,
  FileText,
  Plus,
  X,
} from 'lucide-react';
import { ClinicalAvatar } from '../../components/ClinicalAvatar';
import { ModalDialog } from '../../components/ModalDialog';
import { WorkspaceShell } from '../../components/WorkspaceShell';
import { useAuth } from '../auth/AuthContext';
import { DEMO_USERS } from '../auth/authTypes';
import { dateKey } from './calendarDates';
import { ScheduleCalendarSection } from './ScheduleCalendarSection';
import { ContactReviewDialog, type ContactDraft } from './ContactReviewDialog';
import {
  ALL_DEPARTMENTS,
  CLINICS,
  CLINIC_TIME_SLOTS,
  useClinicStore,
  type AppointmentStatus,
  type ClinicalRecordEntry,
  type Department,
  type FollowUpTask,
} from './clinicStore';
import './staff.css';
import './clinician.css';

function formatDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function statusClass(status: AppointmentStatus) {
  return `is-${status.toLowerCase().replaceAll(' ', '-')}`;
}

function followUpStatus(task: FollowUpTask, today: string) {
  return task.completed
    ? 'Completed'
    : task.dueDate < today
      ? 'Overdue'
      : 'Pending';
}

export function ClinicianWorkspace() {
  const { user } = useAuth();
  const {
    patients,
    appointments,
    clinicalRecords,
    followUps,
    staffAccounts,
    addClinicalRecord,
    saveClinicalNote,
    addFollowUp,
    toggleFollowUp,
    updateAppointmentStatus,
  } = useClinicStore();
  const activeUser = user?.role === 'clinician' ? user : DEMO_USERS.clinician;
  const today = dateKey(new Date());
  const [view, setView] = useState('schedule');
  const [search, setSearch] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(
    null,
  );
  const [caseTab, setCaseTab] = useState<'overview' | 'records' | 'followups'>(
    'overview',
  );
  const [caseFilter, setCaseFilter] = useState('all');
  const [followUpFilter, setFollowUpFilter] = useState('open');
  const [appointmentId, setAppointmentId] = useState<string | null>(null);
  const [noteEditing, setNoteEditing] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [contactDraft, setContactDraft] = useState<ContactDraft | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [recordOpen, setRecordOpen] = useState(false);
  const [recordCategory, setRecordCategory] =
    useState<ClinicalRecordEntry['category']>('Diagnosis');
  const [recordContent, setRecordContent] = useState('');
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [followUpType, setFollowUpType] =
    useState<NonNullable<FollowUpTask['followUpType']>>('Review visit');
  const [followUpNote, setFollowUpNote] = useState('');
  const [followUpDate, setFollowUpDate] = useState(today);
  const [followUpDepartment, setFollowUpDepartment] =
    useState<Department>('Cardiology');
  const [followUpOwner, setFollowUpOwner] = useState('');
  const [needsAppointment, setNeedsAppointment] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const patient = patients.find((entry) => entry.id === selectedPatientId);
  const appointment = appointments.find((entry) => entry.id === appointmentId);
  const patientVisits = appointments
    .filter((entry) => entry.patientId === patient?.id)
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        CLINIC_TIME_SLOTS.indexOf(b.timeSlot) -
          CLINIC_TIME_SLOTS.indexOf(a.timeSlot),
    );
  const patientRecords = clinicalRecords.filter(
    (entry) => entry.patientId === patient?.id,
  );
  const patientFollowUps = followUps.filter(
    (entry) => entry.patientId === patient?.id,
  );
  const latestDiagnosis =
    patientRecords.find((entry) => entry.category === 'Diagnosis')?.content ??
    patient?.diagnosis;
  const visibleFollowUps = patientFollowUps.filter(
    (entry) =>
      followUpFilter === 'all' ||
      (followUpFilter === 'completed' ? entry.completed : !entry.completed),
  );
  const visiblePatients = patients.filter((entry) => {
    const matchesSearch = `${entry.fullName} ${entry.id} ${entry.phone}`
      .toLowerCase()
      .includes(search.trim().toLowerCase());
    const tasks = followUps.filter(
      (task) => task.patientId === entry.id && !task.completed,
    );
    return (
      matchesSearch &&
      (caseFilter === 'all' ||
        (caseFilter === 'overdue'
          ? tasks.some((task) => task.dueDate < today)
          : tasks.length > 0))
    );
  });
  const owners = staffAccounts.filter(
    (entry) => entry.active && ['Reception', 'Clinician'].includes(entry.role),
  );

  function openPatient(id: string) {
    setSelectedPatientId(id);
    setCaseTab('overview');
    setSearch('');
    setAppointmentId(null);
    setView('cases');
  }

  function saveRecord(event: FormEvent) {
    event.preventDefault();
    if (!patient || !recordContent.trim()) return;
    addClinicalRecord(
      patient.id,
      activeUser.fullName,
      recordCategory,
      recordContent.trim(),
    );
    setRecordOpen(false);
    setRecordContent('');
    setCaseTab('records');
    setToast('Record saved.');
  }

  function saveFollowUp(event: FormEvent) {
    event.preventDefault();
    if (!patient || !followUpNote.trim() || !followUpDate || !followUpOwner)
      return;
    addFollowUp(
      patient.id,
      activeUser.fullName,
      followUpDepartment,
      followUpNote.trim(),
      followUpDate,
      {
        followUpType,
        assignedTo: followUpOwner,
        requiresAppointment: needsAppointment,
      },
    );
    setFollowUpOpen(false);
    setFollowUpNote('');
    setCaseTab('followups');
    setFollowUpFilter('open');
    setToast('Follow-up added.');
  }

  function openFollowUp() {
    setFollowUpNote('');
    setFollowUpType('Review visit');
    setNeedsAppointment(true);
    setFollowUpDate(today);
    setFollowUpOwner(
      owners[0] ? `${owners[0].fullName} · ${owners[0].role}` : '',
    );
    setFollowUpOpen(true);
  }

  return (
    <WorkspaceShell
      role="clinician"
      activeView={view}
      glassTheme
      onSelectView={(next) => {
        setView(next);
        setSearch('');
        setSelectedPatientId(null);
      }}
      searchValue={search}
      onSearchChange={(value) => {
        setSearch(value);
        if (view === 'cases') setSelectedPatientId(null);
      }}
      searchPlaceholder={
        view === 'cases' ? 'Search patients' : 'Search appointments'
      }
      notificationTitle="Follow-ups"
      notificationContent={
        <p>{followUps.filter((task) => !task.completed).length} outstanding</p>
      }
    >
      {toast && (
        <div className="cal-toast" role="status">
          <span>{toast}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToast(null)}
          >
            <X size={15} />
          </button>
        </div>
      )}
      <div hidden={view !== 'schedule'}>
        <ScheduleCalendarSection
          role="clinician"
          searchQuery={view === 'schedule' ? search : ''}
          onOpenAppointment={(entry) => {
            setAppointmentId(entry.id);
            setNoteDraft(entry.clinicalDiagnosis ?? '');
            setNoteEditing(false);
          }}
        />
      </div>

      {view === 'cases' && !patient && (
        <section className="reception-page clinician-cases">
          <div className="reception-page-heading">
            <h1>Patient Cases</h1>
            <span className="clinician-result-count">
              {visiblePatients.length} patients
            </span>
          </div>
          <div
            className="reception-view-tabs clinician-case-filters"
            role="group"
            aria-label="Patient filter"
          >
            {[
              ['all', 'All'],
              ['followups', 'Follow-ups'],
              ['overdue', 'Overdue'],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={caseFilter === value ? 'is-active' : ''}
                aria-pressed={caseFilter === value}
                onClick={() => setCaseFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="clinician-case-grid">
            {visiblePatients.map((entry) => {
              const pending = followUps.filter(
                (task) => task.patientId === entry.id && !task.completed,
              );
              const overdue = pending.filter(
                (task) => task.dueDate < today,
              ).length;
              const careTone = {
                Consultation: 'is-scheduled',
                'Checked In': 'is-checked-in',
                'Follow-up': 'is-pending',
                Recovered: 'is-completed',
              }[entry.careStage];
              const nextVisit = appointments
                .filter(
                  (visit) =>
                    visit.patientId === entry.id &&
                    visit.date >= today &&
                    ['Scheduled', 'Checked In'].includes(visit.status),
                )
                .sort(
                  (a, b) =>
                    a.date.localeCompare(b.date) ||
                    CLINIC_TIME_SLOTS.indexOf(a.timeSlot) -
                      CLINIC_TIME_SLOTS.indexOf(b.timeSlot),
                )[0];
              return (
                <button
                  key={entry.id}
                  type="button"
                  className={`clinician-case-card ${overdue ? 'is-overdue' : pending.length ? 'is-pending' : careTone}`}
                  onClick={() => openPatient(entry.id)}
                >
                  <div className="clinician-card-top">
                    <ClinicalAvatar
                      portrait={entry.portrait}
                      initials={entry.initials}
                      name={entry.fullName}
                      size={52}
                    />
                    <ArrowUpRight size={18} />
                  </div>
                  <h2>{entry.fullName}</h2>
                  <span className="clinician-card-id">{entry.id}</span>
                  <div className="clinician-card-visit">
                    <CalendarDays size={15} />
                    <span>
                      {nextVisit
                        ? `${formatDate(nextVisit.date)} · ${nextVisit.timeSlot}`
                        : 'No upcoming visit'}
                    </span>
                  </div>
                  <div className="clinician-card-footer">
                    <span className="reception-status">
                      {overdue
                        ? `${overdue} overdue`
                        : pending.length
                          ? `${pending.length} follow-up${pending.length === 1 ? '' : 's'}`
                          : entry.careStage}
                    </span>
                    <ChevronRight size={17} />
                  </div>
                </button>
              );
            })}
          </div>
          {visiblePatients.length === 0 && (
            <p className="reception-empty">No matching patients.</p>
          )}
        </section>
      )}

      {view === 'cases' && patient && (
        <section className="reception-page clinician-case-detail">
          <div className="clinician-detail-navigation">
            <button
              type="button"
              className="clinician-back"
              onClick={() => setSelectedPatientId(null)}
            >
              <ArrowLeft size={16} /> All patients
            </button>
            <div className="reception-detail-actions">
              <button
                type="button"
                className="cal-btn-outline"
                onClick={() => {
                  setRecordContent('');
                  setRecordCategory('Diagnosis');
                  setRecordOpen(true);
                }}
              >
                <Plus size={15} /> Add record
              </button>
              <button
                type="button"
                className="cal-btn-dark"
                onClick={openFollowUp}
              >
                <Plus size={15} /> Follow-up
              </button>
            </div>
          </div>
          <div className="clinician-patient-heading">
            <ClinicalAvatar
              portrait={patient.portrait}
              initials={patient.initials}
              name={patient.fullName}
              size={66}
            />
            <div>
              <h1>{patient.fullName}</h1>
              <p>
                {patient.id} <span>·</span> {formatDate(patient.dateOfBirth)}
              </p>
            </div>
            <button
              type="button"
              className="cal-btn-outline"
              onClick={() => setContactOpen(true)}
            >
              Contact details
            </button>
          </div>
          <div
            className="reception-view-tabs clinician-case-tabs"
            role="group"
            aria-label="Patient sections"
          >
            {(['overview', 'records', 'followups'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                aria-pressed={caseTab === tab}
                className={caseTab === tab ? 'is-active' : ''}
                onClick={() => setCaseTab(tab)}
              >
                {tab === 'overview'
                  ? 'Overview'
                  : tab === 'records'
                    ? 'Records'
                    : 'Follow-ups'}
              </button>
            ))}
          </div>
          {caseTab === 'overview' && (
            <div className="clinician-overview-grid">
              <section className="clinician-glass-panel">
                <h2>Diagnosis</h2>
                <p className="clinician-clinical-text">
                  {latestDiagnosis || 'No diagnosis recorded.'}
                </p>
                <div className="clinician-overview-links">
                  <button type="button" onClick={() => setCaseTab('records')}>
                    View records <ArrowUpRight size={15} />
                  </button>
                  <button type="button" onClick={() => setCaseTab('followups')}>
                    {patientFollowUps.filter((task) => !task.completed).length}{' '}
                    open follow-ups <ArrowUpRight size={15} />
                  </button>
                </div>
              </section>
              <section className="clinician-glass-panel">
                <h2>Visits</h2>
                <div className="clinician-visit-list">
                  {patientVisits.map((visit) => (
                    <button
                      type="button"
                      key={visit.id}
                      className="clinician-visit-row"
                      onClick={() => {
                        setAppointmentId(visit.id);
                        setNoteDraft(visit.clinicalDiagnosis ?? '');
                        setNoteEditing(false);
                      }}
                    >
                      <div>
                        <strong>{visit.visitType}</strong>
                        <span>
                          {formatDate(visit.date)} · {visit.timeSlot}
                        </span>
                      </div>
                      <span
                        className={`reception-status ${statusClass(visit.status)}`}
                      >
                        {visit.status}
                      </span>
                    </button>
                  ))}
                  {patientVisits.length === 0 && (
                    <p className="reception-empty">No visits recorded.</p>
                  )}
                </div>
              </section>
            </div>
          )}
          {caseTab === 'records' && (
            <div className="clinician-records">
              {patientRecords.map((record) => (
                <article key={record.id} className="clinician-record-card">
                  <div className="clinician-record-heading">
                    <span className="clinician-record-type">
                      <FileText size={15} />
                      {record.category}
                    </span>
                    <time>{formatDate(record.createdAt)}</time>
                  </div>
                  <p>{record.content}</p>
                  <span className="clinician-record-author">
                    {record.authorName}
                  </span>
                </article>
              ))}
              {patientVisits
                .filter(
                  (visit) => visit.clinicalDiagnosis || visit.clinicalNotes,
                )
                .map((visit) => (
                  <article key={visit.id} className="clinician-record-card">
                    <div className="clinician-record-heading">
                      <span className="clinician-record-type">
                        <FileText size={15} />
                        Visit note
                      </span>
                      <time>{formatDate(visit.date)}</time>
                    </div>
                    <p>{visit.clinicalDiagnosis}</p>
                    {visit.clinicalNotes && <p>{visit.clinicalNotes}</p>}
                  </article>
                ))}
              {patientRecords.length === 0 &&
                !patientVisits.some(
                  (visit) => visit.clinicalDiagnosis || visit.clinicalNotes,
                ) && <p className="reception-empty">No clinical records.</p>}
            </div>
          )}
          {caseTab === 'followups' && (
            <>
              <div
                className="reception-status-filters clinician-followup-filters"
                role="group"
                aria-label="Follow-up filter"
              >
                {[
                  ['open', 'Open'],
                  ['completed', 'Completed'],
                  ['all', 'All'],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={followUpFilter === value}
                    onClick={() => setFollowUpFilter(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="clinician-records">
                {visibleFollowUps.map((task) => {
                  const status = followUpStatus(task, today);
                  return (
                    <article
                      key={task.id}
                      className={`clinician-record-card clinician-followup-card is-${status.toLowerCase()}`}
                    >
                      <div className="clinician-record-heading">
                        <strong>{task.followUpType ?? 'Review visit'}</strong>
                        <span className="reception-status">{status}</span>
                      </div>
                      <p>{task.actionSummary}</p>
                      <div className="clinician-followup-footer">
                        <div>
                          <time>Due {formatDate(task.dueDate)}</time>
                          <span>{task.assignedTo}</span>
                          {task.requiresAppointment && (
                            <span>Appointment required</span>
                          )}
                        </div>
                        <button
                          type="button"
                          className={
                            task.completed ? 'cal-btn-outline' : 'cal-btn-dark'
                          }
                          onClick={() => {
                            toggleFollowUp(task.id);
                            setToast(
                              task.completed
                                ? 'Follow-up reopened.'
                                : 'Follow-up completed.',
                            );
                          }}
                        >
                          {task.completed ? (
                            'Reopen'
                          ) : (
                            <>
                              <Check size={15} /> Complete
                            </>
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
              {visibleFollowUps.length === 0 && (
                <p className="reception-empty">
                  No{' '}
                  {followUpFilter === 'completed'
                    ? 'completed '
                    : followUpFilter === 'open'
                      ? 'open '
                      : ''}
                  follow-ups.
                </p>
              )}
            </>
          )}
        </section>
      )}

      <ModalDialog
        open={Boolean(appointment)}
        title={appointment?.patientName ?? 'Appointment'}
        className="clinician-appointment-dialog"
        footer={null}
        onClose={() => setAppointmentId(null)}
      >
        {appointment && (
          <div className="reception-detail-stack">
            <div className="reception-appointment-person">
              <ClinicalAvatar
                portrait={appointment.patientPortrait}
                initials={appointment.patientInitials}
                name={appointment.patientName}
                size={50}
              />
              <div>
                <strong>{appointment.visitType}</strong>
                <span>{appointment.id}</span>
              </div>
              <span
                className={`reception-status ${statusClass(appointment.status)}`}
              >
                {appointment.status}
              </span>
            </div>
            <dl className="reception-appointment-details">
              <div>
                <dt>Date</dt>
                <dd>{formatDate(appointment.date)}</dd>
              </div>
              <div>
                <dt>Time</dt>
                <dd>{appointment.timeSlot}</dd>
              </div>
              <div>
                <dt>Clinic</dt>
                <dd>{appointment.clinicName ?? CLINICS[0]}</dd>
              </div>
              <div>
                <dt>Room</dt>
                <dd>{appointment.roomCode}</dd>
              </div>
            </dl>
            {appointment.reasonForRequest && (
              <div className="clinician-appointment-note">
                <h3>Reason for visit</h3>
                <p>{appointment.reasonForRequest}</p>
              </div>
            )}
            {noteEditing ? (
              <form
                className="reception-detail-stack"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!noteDraft.trim()) return;
                  saveClinicalNote(appointment.id, noteDraft.trim());
                  setNoteEditing(false);
                  setToast('Visit note saved.');
                }}
              >
                <label className="hb-modal-field">
                  Visit note
                  <textarea
                    value={noteDraft}
                    onChange={(event) => setNoteDraft(event.target.value)}
                    rows={4}
                    required
                    autoFocus
                  />
                </label>
                <div className="reception-dialog-actions">
                  <button
                    type="button"
                    className="cal-btn-outline"
                    onClick={() => setNoteEditing(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="cal-btn-dark"
                    disabled={!noteDraft.trim()}
                  >
                    Save note
                  </button>
                </div>
              </form>
            ) : (
              <div className="clinician-appointment-note">
                <div>
                  <h3>Visit note</h3>
                  <button
                    type="button"
                    className="clinician-text-action"
                    onClick={() => {
                      setNoteDraft(appointment.clinicalDiagnosis ?? '');
                      setNoteEditing(true);
                    }}
                  >
                    {appointment.clinicalDiagnosis ? 'Edit' : 'Add note'}
                  </button>
                </div>
                <p>{appointment.clinicalDiagnosis || 'No note recorded.'}</p>
              </div>
            )}
            <div className="reception-detail-actions">
              <button
                type="button"
                className="cal-btn-dark"
                onClick={() => openPatient(appointment.patientId)}
              >
                Open patient case <ArrowUpRight size={16} />
              </button>
              {appointment.status === 'Checked In' && (
                <button
                  type="button"
                  className="cal-btn-outline"
                  onClick={() => {
                    updateAppointmentStatus(appointment.id, 'Completed');
                    setToast('Visit completed.');
                  }}
                >
                  <Check size={15} /> Complete visit
                </button>
              )}
            </div>
            <div className="reception-contact-actions">
              {(['Call', 'SMS', 'Email'] as const).map((channel) => (
                <button
                  key={channel}
                  type="button"
                  onClick={() => setContactDraft({ channel, appointment })}
                >
                  {channel === 'Call' ? 'Log call' : channel}
                </button>
              ))}
            </div>
          </div>
        )}
      </ModalDialog>

      {contactDraft && (
        <ContactReviewDialog
          draft={contactDraft}
          onClose={() => setContactDraft(null)}
          onSaved={(message) => setToast(message)}
        />
      )}

      <ModalDialog
        open={contactOpen && Boolean(patient)}
        title="Contact details"
        footer={null}
        onClose={() => setContactOpen(false)}
      >
        {patient && (
          <dl className="reception-appointment-details">
            <div>
              <dt>Phone</dt>
              <dd>{patient.phone || 'Not provided'}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{patient.email || 'Not provided'}</dd>
            </div>
            <div>
              <dt>ID number</dt>
              <dd>{patient.nationalId || 'Not provided'}</dd>
            </div>
            <div>
              <dt>Reminder</dt>
              <dd>{patient.reminderChannel}</dd>
            </div>
          </dl>
        )}
      </ModalDialog>

      <ModalDialog
        open={recordOpen && Boolean(patient)}
        title="Add record"
        footer={null}
        onClose={() => setRecordOpen(false)}
      >
        <form className="reception-detail-stack" onSubmit={saveRecord}>
          <strong className="clinician-form-patient">
            {patient?.fullName}
          </strong>
          <label className="hb-modal-field">
            Type
            <select
              value={recordCategory}
              onChange={(event) =>
                setRecordCategory(
                  event.target.value as ClinicalRecordEntry['category'],
                )
              }
            >
              <option>Diagnosis</option>
              <option>History</option>
              <option>Test Result</option>
            </select>
          </label>
          <label className="hb-modal-field">
            Record
            <textarea
              rows={5}
              value={recordContent}
              onChange={(event) => setRecordContent(event.target.value)}
              required
            />
          </label>
          <div className="reception-dialog-actions">
            <button
              type="button"
              className="cal-btn-outline"
              onClick={() => setRecordOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cal-btn-dark"
              disabled={!recordContent.trim()}
            >
              Save record
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={followUpOpen && Boolean(patient)}
        title="Add follow-up"
        footer={null}
        onClose={() => setFollowUpOpen(false)}
      >
        <form className="reception-detail-stack" onSubmit={saveFollowUp}>
          <strong className="clinician-form-patient">
            {patient?.fullName}
          </strong>
          <div className="hb-two-col">
            <label className="hb-modal-field">
              Type
              <select
                value={followUpType}
                onChange={(event) =>
                  setFollowUpType(
                    event.target.value as NonNullable<
                      FollowUpTask['followUpType']
                    >,
                  )
                }
              >
                <option>Review visit</option>
                <option>Test</option>
                <option>Phone call</option>
              </select>
            </label>
            <label className="hb-modal-field">
              Due date
              <input
                type="date"
                value={followUpDate}
                min={today}
                onChange={(event) => setFollowUpDate(event.target.value)}
                required
              />
            </label>
          </div>
          <label className="hb-modal-field">
            Instructions
            <textarea
              rows={3}
              value={followUpNote}
              onChange={(event) => setFollowUpNote(event.target.value)}
              required
            />
          </label>
          <div className="hb-two-col">
            <label className="hb-modal-field">
              Department
              <select
                value={followUpDepartment}
                onChange={(event) =>
                  setFollowUpDepartment(event.target.value as Department)
                }
              >
                {ALL_DEPARTMENTS.map((department) => (
                  <option key={department}>{department}</option>
                ))}
              </select>
            </label>
            <label className="hb-modal-field">
              Assign to
              <select
                value={followUpOwner}
                onChange={(event) => setFollowUpOwner(event.target.value)}
                required
              >
                <option value="" disabled>
                  Select staff
                </option>
                {owners.map((owner) => (
                  <option
                    key={owner.id}
                    value={`${owner.fullName} · ${owner.role}`}
                  >
                    {owner.fullName}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="reception-checkbox">
            <input
              type="checkbox"
              checked={needsAppointment}
              onChange={(event) => setNeedsAppointment(event.target.checked)}
            />{' '}
            Appointment required
          </label>
          <div className="reception-dialog-actions">
            <button
              type="button"
              className="cal-btn-outline"
              onClick={() => setFollowUpOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cal-btn-dark"
              disabled={!followUpNote.trim() || !followUpOwner}
            >
              Save follow-up
            </button>
          </div>
        </form>
      </ModalDialog>
    </WorkspaceShell>
  );
}
