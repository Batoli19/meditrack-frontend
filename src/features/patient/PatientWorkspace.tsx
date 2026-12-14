import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  AlertCircle,
  Bell,
  CalendarDays,
  CalendarClock,
  Check,
  Clock,
  Mail,
  MapPin,
  Plus,
  X,
} from 'lucide-react';
import { WorkspaceShell } from '../../components/WorkspaceShell';
import { ModalDialog } from '../../components/ModalDialog';
import { ClinicalAvatar } from '../../components/ClinicalAvatar';
import { useAuth } from '../auth/AuthContext';
import {
  CLINIC_TIME_SLOTS,
  useClinicStore,
  type ClinicAppointment,
  type ClinicName,
  type TimeSlot,
} from '../clinic/clinicStore';
import { AppointmentCalendar } from './AppointmentCalendar';
import { dateKey, isFutureSlot } from '../clinic/calendarDates';
import './patient.css';

const CANCEL_REASONS = [
  'Unable to attend',
  'Need to reschedule',
  'Symptoms resolved',
  'Work or transport conflict',
];

function formatDate(date: string, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(
    'en-GB',
    options ?? { day: 'numeric', month: 'short', year: 'numeric' },
  ).format(new Date(`${date}T12:00:00`));
}

function appointmentOrder(appointment: ClinicAppointment) {
  const [clock, period] = appointment.timeSlot.split(' ');
  const [hours, minutes] = clock.split(':').map(Number);
  const hour24 = (hours % 12) + (period === 'PM' ? 12 : 0);
  return `${appointment.date}T${String(hour24).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function PatientWorkspace() {
  const now = new Date();
  const today = dateKey(now);
  const { user } = useAuth();
  const {
    doctors,clinics:CLINICS,reminderLogs,mailEnabled,
    patients,
    appointments,
    isSlotTaken,
    bookAppointment,
    rescheduleAppointment,
    cancelAppointment,
    updatePatientProfile,
  } = useClinicStore();
  const activeUser=user!;
  const selfPatient=patients.find(patient=>patient.id===activeUser.id);
  const [view, setView] = useState('my-overview');
  const [search, setSearch] = useState('');
  const [clinicName, setClinicName] = useState<ClinicName>(CLINICS[0]);
  const providers = doctors.filter(d=>d.clinicName===clinicName && d.dutyStatus!=='On Leave');
  const [doctorId,setDoctorId]=useState(providers[0]?.id??'');
  const [visitType, setVisitType] = useState('General Consultation');
  const [bookDate, setBookDate] = useState(today);
  const [bookSlot, setBookSlot] = useState<TimeSlot | ''>('');
  const [submitting, setSubmitting] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [messageLeaving, setMessageLeaving] = useState(false);
  const [message, setMessage] = useState<{
    error?: boolean;
    text: string;
  } | null>(null);
  const [phone, setPhone] = useState(selfPatient?.phone ?? '');
  const email=selfPatient?.email??'';
  const [dashboardReminders, setDashboardReminders] = useState(
    selfPatient?.dashboardRemindersEnabled ?? true,
  );
  const [emailReminders, setEmailReminders] = useState(
    selfPatient?.emailRemindersEnabled ??
      selfPatient?.reminderChannel === 'Email',
  );
  const [manageVisit, setManageVisit] = useState<ClinicAppointment | null>(
    null,
  );
  const [moveDate, setMoveDate] = useState(today);
  const [moveSlot, setMoveSlot] = useState<TimeSlot | ''>('');
  const [cancelReason, setCancelReason] = useState(CANCEL_REASONS[0]);
  const [manageError, setManageError] = useState<string | null>(null);

  const myVisits = appointments
    .filter(
      (appointment) =>
        appointment.patientId === selfPatient?.id &&
        ['Scheduled', 'Checked In', 'Pending'].includes(appointment.status) &&
        appointment.date >= today,
    )
    .sort((a, b) => appointmentOrder(a).localeCompare(appointmentOrder(b)));
  const visibleVisits = myVisits.filter((appointment) => {
    const doctor = doctors.find((item) => item.id === appointment.doctorId);
    return `${appointment.visitType} ${appointment.clinicName ?? CLINICS[0]} ${doctor?.name ?? ''} ${appointment.date} ${appointment.status}`
      .toLowerCase()
      .includes(search.trim().toLowerCase());
  });
  const chosenDoctor = providers.find(d=>d.id===doctorId);
  const openSlots =
    chosenDoctor?.dutyStatus === 'On Leave'
      ? []
      : CLINIC_TIME_SLOTS.filter(
          (slot) =>
            isFutureSlot(bookDate, slot, now) &&
            !isSlotTaken(doctorId, bookDate, slot),
        );
  const canSubmit = Boolean(
    selfPatient && chosenDoctor && bookSlot && openSlots.includes(bookSlot),
  );
  const remindersEnabled = selfPatient?.dashboardRemindersEnabled ?? true;

  useEffect(() => {
    setMessageLeaving(false);
    if (!message || message.error) return;
    const exitTimer = window.setTimeout(() => setMessageLeaving(true), 6500);
    const clearTimer = window.setTimeout(() => setMessage(null), 6800);
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(clearTimer);
    };
  }, [message]);

  function selectView(nextView: string) {
    setView(nextView);
    setSearch('');
    setMessage(null);
  }

  function selectClinic(clinic: ClinicName) {
    setClinicName(clinic);
    setDoctorId(doctors.find(d=>d.clinicName===clinic && d.dutyStatus!=='On Leave')?.id??'');
    setBookSlot('');
    setMessage(null);
  }

  function reviewRequest(event: FormEvent) {
    event.preventDefault();
    if (submitting || !canSubmit || !selfPatient || !bookSlot) return;
    setReviewError(null);
    setReviewOpen(true);
  }

  async function confirmRequest() {
    if (submitting) return;
    if (
      !canSubmit ||
      !selfPatient ||
      !bookSlot ||
      !isFutureSlot(bookDate, bookSlot, new Date())
    ) {
      setReviewError(
        'This time is no longer available. Go back and choose another time.',
      );
      return;
    }
    setSubmitting(true);
    setReviewError(null);
    setMessage(null);
    try {
      const result = await bookAppointment({
        patientId: selfPatient.id,
        doctorId,
        clinicName,
        bookingChannel: 'Online',
        date: bookDate,
        timeSlot: bookSlot,
        visitType,
        reminderChannel: 'Email',
        requireApproval: true,
      });
      if (!result.ok) {
        setReviewError(
          result.error ??
            'This time is no longer available. Go back and choose another.',
        );
        return;
      }
      setReviewOpen(false);
      setMessage({
        text: 'Request sent. Awaiting confirmation.',
      });
      setBookSlot('');
      setSearch('');
      setView('my-overview');
    } catch {
      setReviewError('Your request could not be submitted. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function saveProfile(event:FormEvent){
    event.preventDefault();
    if (!selfPatient) return;
    const result=await updatePatientProfile(selfPatient.id,{
      phone: phone.trim(),
      email: email.trim(),
      dashboardRemindersEnabled: dashboardReminders,
      emailRemindersEnabled: emailReminders,
    });
    if(!result.ok) return;
    setMessage({
      text:'Preferences saved.',
    });
  }

  function openManage(appointment: ClinicAppointment) {
    setManageVisit(appointment);
    setMoveDate(appointment.date);
    setMoveSlot('');
    setManageError(null);
  }

  const reminderContent = (
    <div className="patient-reminders">
      {!remindersEnabled ? (
        <p>Dashboard reminders are off.</p>
      ) : !reminderLogs.length ? <p>No alerts.</p> : (
        reminderLogs.map(alert=>{
          const visit=appointments.find(a=>a.id===alert.appointmentId);
          return <article className="patient-reminder" key={alert.id}>
            <Bell size={18} aria-hidden="true" />
            <div><strong>{alert.subject}</strong>
              <p>{new Date(alert.sentAt).toLocaleString('en-GB')}</p>
              {visit?.declineReason && alert.subject==='Request declined' && <span>{visit.declineReason}</span>}
            </div>
          </article>;
        })
      )}
    </div>
  );

  return (
    <WorkspaceShell
      role="patient"
      activeView={view}
      onSelectView={selectView}
      searchValue={search}
      onSearchChange={(value) => {
        setSearch(value);
        setView('my-overview');
      }}
      searchPlaceholder="Search your appointments"
      glassTheme
      pendingCount={remindersEnabled?reminderLogs.length:0}
      notificationTitle="Your reminders"
      notificationContent={reminderContent}
    >
      {message && (
        <div
          key={message.text}
          className={`patient-island-message ${message.error ? 'is-error' : ''} ${messageLeaving ? 'is-leaving' : ''}`}
          role={message.error ? 'alert' : 'status'}
        >
          <span className="patient-island-symbol">
            {message.error ? <AlertCircle size={19} /> : <Check size={19} />}
          </span>
          <span>{message.text}</span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setMessage(null)}
          >
            <X size={15} />
          </button>
        </div>
      )}
      <div className="patient-page">
        {(view === 'my-overview' || view === 'book') && (
          <section
            className={`patient-hero ${view === 'book' ? 'patient-hero--booking' : ''}`}
            aria-labelledby="patient-hero-title"
          >
            <div className="patient-hero-surface" />
            <div className="patient-hero-copy">
              <h1 id="patient-hero-title">
                {view === 'book'
                  ? 'Book a visit.'
                  : `Welcome back, ${activeUser.fullName.split(' ')[0]}.`}
              </h1>
              <button
                type="button"
                className="patient-button"
                onClick={() => {
                  if (view === 'book') {
                    document
                      .getElementById('patient-clinic')
                      ?.focus({ preventScroll: true });
                    document
                      .getElementById('patient-booking-form')
                      ?.scrollIntoView({
                        behavior: window.matchMedia(
                          '(prefers-reduced-motion: reduce)',
                        ).matches
                          ? 'auto'
                          : 'smooth',
                        block: 'start',
                      });
                  } else {
                    selectView('book');
                  }
                }}
              >
                {view === 'book' ? 'Choose appointment' : 'Book a visit'}{' '}
                <ArrowRight size={17} />
              </button>
            </div>
            <img
              className="patient-hero-doctor"
              src={
                view === 'book'
                  ? '/assets/patient/booking-coat-cutout.png'
                  : '/assets/patient/doctor-cutout.png'
              }
              alt={
                view === 'book'
                  ? "A doctor's coat and stethoscope"
                  : 'Doctor reviewing an X-ray'
              }
            />
          </section>
        )}
        {view === 'my-overview' && (
          <>
            <section
              className="patient-upcoming"
              aria-labelledby="patient-upcoming-title"
            >
              <div className="patient-section-heading">
                <div>
                  <h2 id="patient-upcoming-title">
                    Upcoming appointments{' '}
                    <span className="patient-count">
                      {visibleVisits.length}
                    </span>
                  </h2>
                </div>
                <button
                  type="button"
                  className="patient-text-button"
                  onClick={() => selectView('book')}
                >
                  <Plus size={16} /> Book a visit
                </button>
              </div>
              {appointments.some(a=>a.declineReason) && <details>
                <summary>Declined requests</summary>
                {appointments.filter(a=>a.declineReason).map(a=><p key={a.id}>{formatDate(a.date)} · {a.timeSlot} · {a.declineReason}</p>)}
              </details>}
              <div className="patient-appointment-grid">
                {visibleVisits.map((appointment) => {
                  const doctor = doctors.find(
                    (item) => item.id === appointment.doctorId,
                  );
                  const pending = appointment.status === 'Pending';
                  return (
                    <article
                      className="patient-glass patient-appointment"
                      key={appointment.id}
                    >
                      <div className="patient-appointment-top">
                        <span
                          className={`patient-status ${pending ? 'is-pending' : ''}`}
                        >
                          {pending ? <Clock size={12} /> : <Check size={12} />}
                          {pending
                            ? 'Awaiting confirmation'
                            : appointment.status === 'Checked In'
                              ? 'Checked in'
                              : 'Confirmed'}
                        </span>
                        <span className="patient-appointment-ref">
                          {appointment.id.slice(0,8)}
                        </span>
                      </div>
                      <div className="patient-appointment-doctor">
                        <ClinicalAvatar
                          portrait={
                            doctor?.portrait
                          }
                          initials={doctor?.initials ?? 'DR'}
                          name={doctor?.name ?? 'Health care specialist'}
                          size={54}
                        />
                        <div>
                          <h3>{appointment.visitType}</h3>
                          <p>{doctor?.name ?? 'Health care specialist to be assigned'}</p>
                        </div>
                      </div>
                      <div className="patient-appointment-meta">
                        <span>
                          <CalendarDays size={15} />{' '}
                          {formatDate(appointment.date)}
                        </span>
                        <span>
                          <Clock size={15} /> {appointment.timeSlot}
                        </span>
                      </div>
                      <div className="patient-appointment-bottom">
                        <span>
                          <MapPin size={15} />{' '}
                          {appointment.clinicName ?? CLINICS[0]}
                        </span>
                        {appointment.status!=='Checked In' && <button
                          type="button"
                          aria-label={`Reschedule ${appointment.visitType} on ${appointment.date}`}
                          onClick={() => openManage(appointment)}
                        >
                          <CalendarClock size={14} /> Reschedule
                        </button>}
                      </div>
                    </article>
                  );
                })}
                {visibleVisits.length === 0 && (
                  <div className="patient-glass patient-empty">
                    <CalendarDays size={28} />
                    <h3>
                      {search
                        ? 'No matching appointments'
                        : 'No upcoming appointments'}
                    </h3>
                    <button
                      type="button"
                      className="patient-button"
                      onClick={() =>
                        search ? setSearch('') : selectView('book')
                      }
                    >
                      {search ? 'Clear search' : 'Book a visit'}
                      <ArrowRight size={16} />
                    </button>
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {view === 'book' && (
          <>
            <form
              id="patient-booking-form"
              className="patient-glass patient-booking"
              onSubmit={reviewRequest}
            >
              <div className="patient-booking-details">
                <h2>Appointment details</h2>
                <label className="patient-field" htmlFor="patient-clinic">
                  Clinic
                  <select
                    id="patient-clinic"
                    name="clinicName"
                    value={clinicName}
                    onChange={(event) =>
                      selectClinic(event.target.value as ClinicName)
                    }
                    required
                  >
                    {CLINICS.map((clinic) => (
                      <option key={clinic}>{clinic}</option>
                    ))}
                  </select>
                </label>
                <label className="patient-field" htmlFor="patient-clinician">
                  Preferred health care specialist
                  <select
                    id="patient-clinician"
                    name="doctorId"
                    value={doctorId}
                    onChange={(event) => {
                      setDoctorId(event.target.value);
                      setBookSlot('');
                    }}
                    required
                  >
                    {!chosenDoctor && <option value="">{providers.length?'Select a specialist':'No specialists available'}</option>}
                    {providers.map((doctor) => (
                      <option
                        key={doctor.id}
                        value={doctor.id}
                        disabled={doctor.dutyStatus === 'On Leave'}
                      >
                        {doctor.name} · {doctor.specialty}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="patient-field" htmlFor="patient-visit-type">
                  Visit type
                  <select
                    id="patient-visit-type"
                    name="visitType"
                    value={visitType}
                    onChange={(event) => setVisitType(event.target.value)}
                  >
                    <option>General Consultation</option>
                    <option>Follow-up Review</option>
                    <option>Specialist Consultation</option>
                  </select>
                </label>
              </div>
              <div className="patient-booking-times">
                <AppointmentCalendar
                  value={bookDate}
                  minDate={today}
                  label="Appointment date"
                  onChange={(date) => {
                    setBookDate(date);
                    setBookSlot('');
                  }}
                />
                <div className="patient-time-heading">
                  <h3>Choose a time</h3>
                </div>
                <div
                  className="patient-times"
                  role="group"
                  aria-label="Choose an appointment time"
                >
                  {CLINIC_TIME_SLOTS.map((slot) => (
                    <button
                      type="button"
                      key={slot}
                      disabled={!openSlots.includes(slot)}
                      className={bookSlot === slot ? 'is-selected' : ''}
                      aria-pressed={bookSlot === slot}
                      onClick={() => setBookSlot(slot)}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
                {openSlots.length === 0 && (
                  <p className="patient-inline-error" role="status">
                    No available times.
                  </p>
                )}
                <div className="patient-request-summary">
                  <span>
                    <MapPin size={15} />
                    {clinicName}
                  </span>
                  <span>
                    <CalendarDays size={15} />
                    {formatDate(bookDate)}
                    {bookSlot ? ` · ${bookSlot}` : ' · Select a time'}
                  </span>
                </div>
                <button
                  type="submit"
                  className="patient-button patient-button-wide"
                  disabled={!canSubmit || submitting}
                >
                  Review appointment
                  <ArrowRight size={16} />
                </button>
              </div>
            </form>
          </>
        )}

        {view === 'profile' && selfPatient && (
          <>
            <header className="patient-page-heading">
              <h1>Profile &amp; alerts</h1>
            </header>
            <form className="patient-profile-grid" onSubmit={saveProfile}>
              <section className="patient-glass patient-profile-card">
                <h2>Personal details</h2>
                <div className="patient-profile-person">
                  <span>{activeUser.initials}</span>
                  <div>
                    <strong>{selfPatient.fullName}</strong>
                  </div>
                </div>
                <label
                  className="patient-field"
                  htmlFor="patient-profile-phone"
                >
                  Phone number
                  <input
                    id="patient-profile-phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                  />
                </label>
                <label
                  className="patient-field"
                  htmlFor="patient-profile-email"
                >
                  Email address
                  <input
                    id="patient-profile-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    required={emailReminders}
                    readOnly
                  />
                </label>
              </section>
              <section className="patient-glass patient-profile-card">
                <h2>Reminders</h2>
                <label className="patient-preference">
                  <span className="patient-soft-icon">
                    <Bell size={20} />
                  </span>
                  <span className="patient-preference-copy">
                    <strong>Dashboard reminders</strong>
                  </span>
                  <input
                    type="checkbox"
                    role="switch"
                    checked={dashboardReminders}
                    onChange={(event) =>
                      setDashboardReminders(event.target.checked)
                    }
                  />
                  <span className="patient-switch" aria-hidden="true" />
                </label>
                <label className="patient-preference">
                  <span className="patient-soft-icon">
                    <Mail size={20} />
                  </span>
                  <span className="patient-preference-copy">
                    <strong>{mailEnabled?'Email reminders':'Email unavailable'}</strong>
                  </span>
                  <input
                    type="checkbox"
                    role="switch"
                    disabled={!mailEnabled && !emailReminders}
                    checked={emailReminders}
                    onChange={(event) =>
                      setEmailReminders(event.target.checked)
                    }
                  />
                  <span className="patient-switch" aria-hidden="true" />
                </label>
                <button type="submit" className="patient-button">
                  Save preferences <Check size={16} />
                </button>
              </section>
            </form>
            <section className="patient-glass patient-reminder-panel">
              <div className="patient-section-heading">
                <div>
                  <h2>Your dashboard reminders</h2>
                </div>
                <Bell size={20} />
              </div>
              {reminderContent}
            </section>
          </>
        )}
      </div>

      <ModalDialog
        open={reviewOpen}
        title="Review your appointment"
        onClose={() => {
          if (!submitting) setReviewOpen(false);
        }}
        footer={
          <div className="patient-review-actions">
            <button
              type="button"
              className="patient-button patient-button-secondary"
              disabled={submitting}
              onClick={() => setReviewOpen(false)}
            >
              Back to edit
            </button>
            <button
              type="button"
              className="patient-button"
              disabled={submitting || !canSubmit}
              onClick={confirmRequest}
            >
              {submitting ? 'Sending request…' : 'Confirm booking request'}
            </button>
          </div>
        }
      >
        <dl className="patient-review-details">
          <div>
            <dt>Patient</dt>
            <dd>{activeUser.fullName}</dd>
          </div>
          <div>
            <dt>Clinic</dt>
            <dd>{clinicName}</dd>
          </div>
          <div>
            <dt>Health care specialist</dt>
            <dd>{chosenDoctor?.name}</dd>
          </div>
          <div>
            <dt>Visit type</dt>
            <dd>{visitType}</dd>
          </div>
          <div>
            <dt>Date</dt>
            <dd>
              {formatDate(bookDate, {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </dd>
          </div>
          <div>
            <dt>Time</dt>
            <dd>{bookSlot} · 30 minutes</dd>
          </div>
        </dl>
        {reviewError && (
          <p className="patient-inline-error" role="alert">
            {reviewError}
          </p>
        )}
        {!canSubmit && !reviewError && (
          <p className="patient-inline-error" role="alert">
            This time is no longer available. Go back and choose another time.
          </p>
        )}
      </ModalDialog>

      <ModalDialog
        open={Boolean(manageVisit)}
        title="Reschedule your visit"
        eyebrow={manageVisit?.visitType}
        onClose={() => setManageVisit(null)}
      >
        {manageVisit && (
          <div className="patient-manage">
            <p>
              {formatDate(manageVisit.date)} · {manageVisit.timeSlot} ·{' '}
              {manageVisit.clinicName ?? CLINICS[0]}
            </p>
            {manageError && (
              <p className="patient-inline-error" role="alert">
                {manageError}
              </p>
            )}
            <AppointmentCalendar
              value={moveDate}
              minDate={today}
              label="New appointment date"
              onChange={(date) => {
                setMoveDate(date);
                setMoveSlot('');
              }}
            />
            <label className="patient-field" htmlFor="patient-move-time">
              New time
              <select
                id="patient-move-time"
                value={moveSlot}
                onChange={(event) =>
                  setMoveSlot(event.target.value as TimeSlot | '')
                }
              >
                <option value="">Choose an available time</option>
                {CLINIC_TIME_SLOTS.map((slot) => (
                  <option
                    key={slot}
                    value={slot}
                    disabled={
                      !isFutureSlot(moveDate, slot, now) ||
                      isSlotTaken(
                        manageVisit.doctorId,
                        moveDate,
                        slot,
                        manageVisit.id,
                      )
                    }
                  >
                    {slot}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="patient-button"
              disabled={!moveSlot || !isFutureSlot(moveDate, moveSlot, now)}
               onClick={async () => {
                if (
                  !moveSlot ||
                  !isFutureSlot(moveDate, moveSlot, new Date())
                ) {
                  setManageError('Choose a future date and time.');
                  return;
                }
                const result = await rescheduleAppointment(manageVisit.id, {
                  date: moveDate,
                  timeSlot: moveSlot,
                });
                if (!result.ok) {
                  setManageError(result.error ?? 'Please choose another time.');
                  return;
                }
                setManageVisit(null);
                setMessage({
                  text: `New time requested for ${formatDate(moveDate)} at ${moveSlot}.`,
                });
              }}
            >
              Request new time
            </button>
            <div className="patient-cancel-area">
              <label className="patient-field" htmlFor="patient-cancel-reason">
                Need to cancel?
                <select
                  id="patient-cancel-reason"
                  value={cancelReason}
                  onChange={(event) => setCancelReason(event.target.value)}
                >
                  {CANCEL_REASONS.map((reason) => (
                    <option key={reason}>{reason}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="patient-cancel-button"
                onClick={async () => {
                  const result=await cancelAppointment(
                    manageVisit.id,
                    cancelReason,
                    manageVisit.date === today,
                  );
                  if(!result.ok) return;
                  setManageVisit(null);
                  setMessage({ text: 'Your visit has been cancelled.' });
                }}
              >
                Confirm cancellation
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </WorkspaceShell>
  );
}
