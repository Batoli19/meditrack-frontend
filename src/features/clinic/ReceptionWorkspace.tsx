import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  ChevronRight,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  X,
} from 'lucide-react';
import { ClinicalAvatar } from '../../components/ClinicalAvatar';
import { ModalDialog } from '../../components/ModalDialog';
import { WorkspaceShell } from '../../components/WorkspaceShell';
import { useAuth } from '../auth/AuthContext';
import { dateKey } from './calendarDates';
import { ContactReviewDialog, type ContactDraft } from './ContactReviewDialog';
import { ScheduleCalendarSection } from './ScheduleCalendarSection';
import {
  CLINICS,
  CLINIC_TIME_SLOTS,
  useClinicStore,
  type FollowUpTask,
  type ReminderLogEntry,
  type TimeSlot,
} from './clinicStore';
import './reception.css';

function formatDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function ReceptionWorkspace() {
  const { user } = useAuth();
  const {
    doctors,
    patients,
    appointments,
    followUps,
    reminderLogs,
    updateAppointmentStatus,
    toggleFollowUp,
    addFollowUp,
    bookAppointment,
    isSlotTaken,
  } = useClinicStore();
  const today = dateKey(new Date());
  const [view, setView] = useState('schedule');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);
  const [arrivalDate, setArrivalDate] = useState(today);
  const [arrivalFilter, setArrivalFilter] = useState('all');
  const [contactFilter, setContactFilter] = useState('all');
  const [contactDraft, setContactDraft] = useState<ContactDraft | null>(null);
  const [selectedLog, setSelectedLog] = useState<ReminderLogEntry | null>(null);
  const [followUpFilter, setFollowUpFilter] = useState('open');
  const [selectedFollowUp, setSelectedFollowUp] = useState<FollowUpTask | null>(
    null,
  );
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [taskPatient, setTaskPatient] = useState('');
  const [taskNote, setTaskNote] = useState('');
  const [taskDate, setTaskDate] = useState(today);
  const [needsBooking, setNeedsBooking] = useState(false);
  const [linkedFollowUp, setLinkedFollowUp] = useState<FollowUpTask | null>(
    null,
  );
  const [bookingDate, setBookingDate] = useState(today);
  const [bookingDoctor, setBookingDoctor] = useState(doctors[0]?.id ?? '');
  const [bookingClinic, setBookingClinic] = useState<string>(CLINICS[0]);
  const [bookingSlot, setBookingSlot] = useState<TimeSlot>('09:00 AM');
  const [bookingError, setBookingError] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);
  const query = search.trim().toLowerCase();
  const pendingCount = appointments.filter(
    (item) => item.status === 'Pending',
  ).length;
  const arrivals = appointments
    .filter(
      (item) =>
        item.date === arrivalDate &&
        ['Scheduled', 'Checked In'].includes(item.status) &&
        (arrivalFilter === 'all' || item.status === arrivalFilter) &&
        (!query ||
          `${item.patientName} ${doctors.find((doctor) => doctor.id === item.doctorId)?.name ?? ''}`
            .toLowerCase()
            .includes(query)),
    )
    .sort(
      (a, b) =>
        CLINIC_TIME_SLOTS.indexOf(a.timeSlot) -
        CLINIC_TIME_SLOTS.indexOf(b.timeSlot),
    );
  const logs = reminderLogs.filter(
    (item) =>
      (view === 'emails'
        ? item.channel === 'Email'
        : item.channel !== 'Email') &&
      (view === 'emails' ||
        contactFilter === 'all' ||
        item.channel === contactFilter) &&
      (!query ||
        `${item.patientName} ${item.contactTarget} ${item.subject}`
          .toLowerCase()
          .includes(query)),
  );
  const tasks = followUps
    .filter(
      (item) =>
        (followUpFilter === 'all' ||
          (followUpFilter === 'done' ? item.completed : !item.completed)) &&
        (!query ||
          `${item.patientName} ${item.actionSummary}`
            .toLowerCase()
            .includes(query)),
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  function saveTask(event: FormEvent) {
    event.preventDefault();
    if (
      !taskNote.trim() ||
      !patients.some((patient) => patient.id === taskPatient) ||
      !taskDate
    )
      return;
    addFollowUp(
      taskPatient,
      user?.fullName ?? 'Reception',
      'General Care',
      taskNote.trim(),
      taskDate,
      {
        followUpType: 'Phone call',
        assignedTo: user?.fullName ?? 'Reception',
        requiresAppointment: needsBooking,
      },
    );
    setNewTaskOpen(false);
    setFollowUpFilter('open');
    setTaskNote('');
    setToast('Follow-up added.');
  }

  async function saveBooking(event: FormEvent) {
    event.preventDefault();
    if (!linkedFollowUp || bookingBusy) return;
    setBookingBusy(true);
    setBookingError('');
    try {
      const result = await bookAppointment({
        patientId: linkedFollowUp.patientId,
        doctorId: bookingDoctor,
        clinicName: bookingClinic,
        bookingChannel: 'Phone',
        date: bookingDate,
        timeSlot: bookingSlot,
        visitType: 'Follow-up Review',
        linkedFollowUpId: linkedFollowUp.id,
        reminderChannel:
          patients.find((patient) => patient.id === linkedFollowUp.patientId)
            ?.reminderChannel ?? 'Email',
        requireApproval: false,
      });
      if (!result.ok) {
        setBookingError(result.error ?? 'Unable to book this slot.');
        return;
      }
      setLinkedFollowUp(null);
      setToast('Follow-up appointment booked.');
    } catch {
      setBookingError('Booking failed. Try again.');
    } finally {
      setBookingBusy(false);
    }
  }

  return (
    <WorkspaceShell
      role="reception"
      activeView={view}
      onSelectView={(next) => {
        setView(next);
        setSearch('');
        setToast(null);
      }}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search"
      pendingCount={pendingCount}
      glassTheme
      notificationTitle="Requests"
      notificationContent={
        <p>
          {pendingCount
            ? `${pendingCount} pending requests`
            : 'No pending requests'}
        </p>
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
          role="reception"
          defaultAxis="weekdays"
          searchQuery={search}
        />
      </div>

      {view === 'checkins' && (
        <section className="reception-page">
          <header className="reception-page-heading">
            <h1>Check-ins</h1>
            <input
              type="date"
              aria-label="Check-in date"
              value={arrivalDate}
              onChange={(event) => {
                if (event.target.value) setArrivalDate(event.target.value);
              }}
            />
          </header>
          <div className="reception-page-filters">
            <div
              className="reception-view-tabs"
              role="group"
              aria-label="Arrival status"
            >
              {[
                ['all', 'All'],
                ['Scheduled', 'Expected'],
                ['Checked In', 'Checked in'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={arrivalFilter === value}
                  className={arrivalFilter === value ? 'is-active' : ''}
                  onClick={() => setArrivalFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="reception-list">
            {arrivals.length === 0 && (
              <p className="reception-empty">No arrivals</p>
            )}
            {arrivals.map((appointment) => (
              <article className="reception-arrival-row" key={appointment.id}>
                <time>{appointment.timeSlot}</time>
                <div className="reception-person">
                  <ClinicalAvatar
                    portrait={appointment.patientPortrait}
                    initials={appointment.patientInitials}
                    name={appointment.patientName}
                    size={40}
                  />
                  <div>
                    <strong>{appointment.patientName}</strong>
                    <span>
                      {
                        doctors.find(
                          (doctor) => doctor.id === appointment.doctorId,
                        )?.name
                      }
                    </span>
                  </div>
                </div>
                <span
                  className={`reception-status ${appointment.status === 'Checked In' ? 'is-checked-in' : 'is-scheduled'}`}
                >
                  {appointment.status === 'Scheduled'
                    ? 'Expected'
                    : 'Checked in'}
                </span>
                <button
                  type="button"
                  className={
                    appointment.status === 'Scheduled'
                      ? 'cal-btn-dark'
                      : 'cal-btn-outline'
                  }
                  onClick={() => {
                    const checkedIn = appointment.status === 'Scheduled';
                    updateAppointmentStatus(
                      appointment.id,
                      checkedIn ? 'Checked In' : 'Scheduled',
                    );
                    setToast(
                      checkedIn
                        ? `${appointment.patientName} checked in.`
                        : 'Check-in undone.',
                    );
                  }}
                >
                  {appointment.status === 'Scheduled'
                    ? 'Check in'
                    : 'Undo check-in'}
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      {(view === 'contacted' || view === 'emails') && (
        <section className="reception-page">
          <header className="reception-page-heading">
            <h1>{view === 'emails' ? 'Emails' : 'People contacted'}</h1>
            <button
              type="button"
              className="cal-btn-dark"
              onClick={() =>
                setContactDraft({
                  channel: view === 'emails' ? 'Email' : 'Call',
                })
              }
            >
              <Plus size={16} />
              {view === 'emails' ? 'Log email' : 'Log contact'}
            </button>
          </header>
          {view === 'contacted' && (
            <div className="reception-page-filters">
              <div
                className="reception-view-tabs"
                role="group"
                aria-label="Contact method"
              >
                {[
                  ['all', 'All'],
                  ['Call', 'Calls'],
                  ['SMS', 'SMS'],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={contactFilter === value}
                    className={contactFilter === value ? 'is-active' : ''}
                    onClick={() => setContactFilter(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="reception-list">
            {logs.length === 0 && (
              <p className="reception-empty">No contact records</p>
            )}
            {logs.map((entry) => (
              <button
                type="button"
                className="reception-record-row"
                key={entry.id}
                onClick={() => setSelectedLog(entry)}
              >
                <span className="reception-record-icon">
                  {entry.channel === 'Call' ? (
                    <Phone size={18} />
                  ) : entry.channel === 'Email' ? (
                    <Mail size={18} />
                  ) : (
                    <MessageSquare size={18} />
                  )}
                </span>
                <span className="reception-record-person">
                  <strong>{entry.patientName}</strong>
                  <span>{entry.contactTarget}</span>
                </span>
                <span className="reception-record-note">{entry.subject}</span>
                <time>{entry.sentAt}</time>
                <ChevronRight size={16} />
              </button>
            ))}
          </div>
        </section>
      )}

      {view === 'followups' && (
        <section className="reception-page">
          <header className="reception-page-heading">
            <h1>Follow-ups</h1>
            <button
              type="button"
              className="cal-btn-dark"
              onClick={() => setNewTaskOpen(true)}
            >
              <Plus size={16} />
              Add follow-up
            </button>
          </header>
          <div className="reception-page-filters">
            <div
              className="reception-view-tabs"
              role="group"
              aria-label="Follow-up status"
            >
              {[
                ['open', 'Open'],
                ['done', 'Completed'],
                ['all', 'All'],
              ].map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={followUpFilter === value}
                  className={followUpFilter === value ? 'is-active' : ''}
                  onClick={() => setFollowUpFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="reception-list">
            {tasks.length === 0 && (
              <p className="reception-empty">No follow-ups</p>
            )}
            {tasks.map((task) => (
              <button
                type="button"
                key={task.id}
                className="reception-record-row"
                onClick={() => setSelectedFollowUp(task)}
              >
                <ClinicalAvatar
                  portrait={task.patientPortrait}
                  initials={task.patientName.slice(0, 2)}
                  name={task.patientName}
                  size={40}
                />
                <span className="reception-record-person">
                  <strong>{task.patientName}</strong>
                  <span>{task.followUpType ?? 'Review visit'}</span>
                </span>
                <span className="reception-record-note">
                  {task.actionSummary}
                </span>
                <time>{formatDate(task.dueDate)}</time>
                <span
                  className={`reception-status ${task.completed ? 'is-completed' : task.dueDate < today ? 'is-overdue' : 'is-pending'}`}
                >
                  {task.completed
                    ? 'Done'
                    : task.dueDate < today
                      ? 'Overdue'
                      : 'Open'}
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
          </div>
        </section>
      )}

      {contactDraft && (
        <ContactReviewDialog
          draft={contactDraft}
          onClose={() => setContactDraft(null)}
          onSaved={setToast}
        />
      )}
      <ModalDialog
        open={Boolean(selectedLog)}
        title={selectedLog?.patientName ?? 'Contact'}
        onClose={() => setSelectedLog(null)}
        footer={null}
      >
        {selectedLog && (
          <div className="reception-detail-stack">
            <div className="reception-contact-recipient">
              <span>
                {selectedLog.channel} · {selectedLog.sentAt}
              </span>
              <strong>{selectedLog.contactTarget}</strong>
            </div>
            <p className="reception-note">{selectedLog.subject}</p>
            <span className="reception-inline-status">Recorded</span>
          </div>
        )}
      </ModalDialog>

      <ModalDialog
        open={Boolean(selectedFollowUp)}
        title={selectedFollowUp?.patientName ?? 'Follow-up'}
        onClose={() => setSelectedFollowUp(null)}
        footer={null}
      >
        {selectedFollowUp && (
          <div className="reception-detail-stack">
            <dl className="reception-appointment-details">
              <div>
                <dt>Due</dt>
                <dd>{formatDate(selectedFollowUp.dueDate)}</dd>
              </div>
              <div>
                <dt>Assigned to</dt>
                <dd>
                  {selectedFollowUp.assignedTo ?? selectedFollowUp.doctorName}
                </dd>
              </div>
            </dl>
            <p className="reception-note">{selectedFollowUp.actionSummary}</p>
            <div className="reception-dialog-actions">
              <button
                type="button"
                className="cal-btn-outline"
                onClick={() => {
                  toggleFollowUp(selectedFollowUp.id);
                  setSelectedFollowUp(null);
                  setToast(
                    selectedFollowUp.completed
                      ? 'Follow-up reopened.'
                      : 'Follow-up completed.',
                  );
                }}
              >
                <Check size={15} />
                {selectedFollowUp.completed ? 'Reopen' : 'Complete'}
              </button>
              {!selectedFollowUp.completed && (
                <button
                  type="button"
                  className="cal-btn-outline"
                  onClick={() => {
                    setContactDraft({
                      channel: 'Call',
                      patientId: selectedFollowUp.patientId,
                    });
                    setSelectedFollowUp(null);
                  }}
                >
                  Log contact
                </button>
              )}
              {!selectedFollowUp.completed &&
                selectedFollowUp.requiresAppointment !== false && (
                  <button
                    type="button"
                    className="cal-btn-dark"
                    onClick={() => {
                      setLinkedFollowUp(selectedFollowUp);
                      setBookingError('');
                      setBookingDate(today);
                      setBookingDoctor(
                        doctors.find(
                          (doctor) =>
                            doctor.name === selectedFollowUp.doctorName,
                        )?.id ??
                          doctors[0]?.id ??
                          '',
                      );
                      setSelectedFollowUp(null);
                    }}
                  >
                    Book visit
                  </button>
                )}
            </div>
          </div>
        )}
      </ModalDialog>

      <ModalDialog
        open={newTaskOpen}
        title="Add follow-up"
        onClose={() => setNewTaskOpen(false)}
        footer={null}
      >
        <form className="hb-form-grid" onSubmit={saveTask}>
          <label className="hb-modal-field">
            Patient
            <select
              required
              value={taskPatient}
              onChange={(event) => setTaskPatient(event.target.value)}
            >
              <option value="">Select patient</option>
              {patients.map((patient) => (
                <option key={patient.id} value={patient.id}>
                  {patient.fullName}
                </option>
              ))}
            </select>
          </label>
          <label className="hb-modal-field">
            Due date
            <input
              type="date"
              required
              value={taskDate}
              onChange={(event) => setTaskDate(event.target.value)}
            />
          </label>
          <label className="hb-modal-field">
            Action
            <textarea
              rows={3}
              required
              value={taskNote}
              onChange={(event) => setTaskNote(event.target.value)}
            />
          </label>
          <label className="reception-checkbox">
            <input
              type="checkbox"
              checked={needsBooking}
              onChange={(event) => setNeedsBooking(event.target.checked)}
            />
            Appointment needed
          </label>
          <div className="reception-dialog-actions">
            <button
              type="button"
              className="cal-btn-outline"
              onClick={() => setNewTaskOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="cal-btn-dark">
              Save follow-up
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={Boolean(linkedFollowUp)}
        title={`Book visit${linkedFollowUp ? ` · ${linkedFollowUp.patientName}` : ''}`}
        onClose={() => {
          if (!bookingBusy) setLinkedFollowUp(null);
        }}
        footer={null}
      >
        <form className="hb-form-grid" onSubmit={saveBooking}>
          <div className="hb-two-col">
            <label className="hb-modal-field">
              Clinic
              <select
                value={bookingClinic}
                onChange={(event) => setBookingClinic(event.target.value)}
              >
                {CLINICS.map((clinic) => (
                  <option key={clinic}>{clinic}</option>
                ))}
              </select>
            </label>
            <label className="hb-modal-field">
              Clinician
              <select
                value={bookingDoctor}
                onChange={(event) => setBookingDoctor(event.target.value)}
              >
                {doctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    {doctor.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="hb-two-col">
            <label className="hb-modal-field">
              Date
              <input
                type="date"
                required
                min={today}
                value={bookingDate}
                onChange={(event) => setBookingDate(event.target.value)}
              />
            </label>
            <label className="hb-modal-field">
              Time
              <select
                value={bookingSlot}
                onChange={(event) =>
                  setBookingSlot(event.target.value as TimeSlot)
                }
              >
                {CLINIC_TIME_SLOTS.map((slot) => (
                  <option
                    key={slot}
                    disabled={isSlotTaken(bookingDoctor, bookingDate, slot)}
                  >
                    {slot}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {bookingError && (
            <p className="reception-error" role="alert">
              {bookingError}
            </p>
          )}
          <div className="reception-dialog-actions">
            <button
              type="button"
              className="cal-btn-outline"
              disabled={bookingBusy}
              onClick={() => setLinkedFollowUp(null)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cal-btn-dark"
              disabled={
                bookingBusy ||
                isSlotTaken(bookingDoctor, bookingDate, bookingSlot)
              }
            >
              {bookingBusy ? 'Booking…' : 'Confirm booking'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </WorkspaceShell>
  );
}
