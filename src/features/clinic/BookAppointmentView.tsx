import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Plus,
} from 'lucide-react';
import { ModalDialog } from '../../components/ModalDialog';
import type { UserRole } from '../auth/authTypes';
import {
  ALL_DEPARTMENTS,
  CLINIC_TIME_SLOTS,
  TODAY_ISO,
  useClinicStore,
  type Department,
  type TimeSlot,
} from './clinicStore';

const VISIT_TYPES = [
  'Follow-up Checkup',
  'General Consultation',
  'Routine Checkup',
  'Specialist Request (Pending Approval)',
];

const REMINDER_METHODS: Array<'Email' | 'SMS' | 'Phone Call'> = [
  'Email',
  'SMS',
  'Phone Call',
];

const OCT_CAL_CELLS = [
  { d: 27, muted: true, iso: '2026-09-27' },
  { d: 28, muted: true, iso: '2026-09-28' },
  { d: 29, muted: true, iso: '2026-09-29' },
  { d: 30, muted: true, iso: '2026-09-30' },
  ...Array.from({ length: 31 }, (_, idx) => ({
    d: idx + 1,
    muted: false,
    iso: `2026-10-${String(idx + 1).padStart(2, '0')}`,
  })),
];

export function BookAppointmentView({ role }: { role: UserRole }) {
  const {
    doctors,
    patients,
    appointments,
    bookingDraft,
    isSlotTaken,
    bookAppointment,
    updateAppointmentStatus,
    addPatient,
    setActiveSection,
  } = useClinicStore();

  const [mode, setMode] = useState<'book' | 'list'>('book');

  const initialDoc =
    doctors.find((d) => d.id === bookingDraft?.doctorId) ?? doctors[0];

  const [patientId, setPatientId] = useState<string>(patients[0]?.id ?? 'PT-2026-001');
  const [department, setDepartment] = useState<Department>(initialDoc.department);
  const [doctorId, setDoctorId] = useState<string>(initialDoc.id);
  const [visitType, setVisitType] = useState<string>(VISIT_TYPES[0]);
  const [reminderChannel, setReminderChannel] = useState<'Email' | 'SMS' | 'Phone Call'>('Email');
  const [reason, setReason] = useState<string>(
    'Patient is reporting mild pain in the left knee during regular walks. Checking up on previous recovery.',
  );
  const [selectedDate, setSelectedDate] = useState<string>(bookingDraft?.date ?? TODAY_ISO);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot>('11:00 AM');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  // Add New Patient Modal State
  const [newPatientOpen, setNewPatientOpen] = useState(false);
  const [npName, setNpName] = useState('');
  const [npDob, setNpDob] = useState('1994-05-12');
  const [npPhone, setNpPhone] = useState('');
  const [npId, setNpId] = useState('');
  const [npError, setNpError] = useState<string | null>(null);

  useEffect(() => {
    if (bookingDraft?.doctorId) {
      const matched = doctors.find((d) => d.id === bookingDraft.doctorId);
      if (matched) {
        setDoctorId(matched.id);
        setDepartment(matched.department);
      }
    }
    if (bookingDraft?.date) {
      setSelectedDate(bookingDraft.date);
    }
  }, [bookingDraft, doctors]);

  function handleDepartmentChange(nextDept: Department) {
    setDepartment(nextDept);
    const firstDocInDept = doctors.find((d) => d.department === nextDept);
    if (firstDocInDept) {
      setDoctorId(firstDocInDept.id);
    }
  }

  function handleDoctorChange(nextDocId: string) {
    setDoctorId(nextDocId);
    const matched = doctors.find((d) => d.id === nextDocId);
    if (matched) {
      setDepartment(matched.department);
    }
  }

  function handleConfirmBooking() {
    setFeedback(null);
    const res = bookAppointment({
      patientId,
      doctorId,
      department,
      date: selectedDate,
      timeSlot: selectedSlot,
      visitType,
      reminderChannel,
      reason,
      requireApproval: role === 'patient',
    });

    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error ?? 'Unable to book slot.' });
      return;
    }

    setFeedback({
      type: 'success',
      text: `Booking ${res.appointment?.status === 'Pending' ? 'submitted for reception confirmation' : 'confirmed'} (${selectedDate} at ${selectedSlot}).`,
    });

    // Advance selectedSlot to the next free slot automatically
    const nextFree = CLINIC_TIME_SLOTS.find(
      (s) => s !== selectedSlot && !isSlotTaken(doctorId, selectedDate, s),
    );
    if (nextFree) setSelectedSlot(nextFree);
  }

  function handleNewPatientSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNpError(null);
    const res = addPatient({
      fullName: npName,
      dateOfBirth: npDob,
      phone: npPhone,
      nationalId: npId,
      reminderChannel: 'Email',
    });
    if (!res.ok || !res.patient) {
      setNpError(res.error ?? 'Invalid patient details.');
      return;
    }
    setPatientId(res.patient.id);
    setNpName('');
    setNpPhone('');
    setNpId('');
    setNewPatientOpen(false);
  }

  const visibleAppointments = appointments.filter((a) => {
    if (a.isBlock) return false;
    if (role === 'patient') return a.patientId === 'PT-2026-001';
    return true;
  });

  if (mode === 'list') {
    return (
      <div>
        <div className="mc-page-top">
          <div className="mc-page-header">
            <div>
              <h1 className="mc-page-title">Appointments</h1>
              <p className="mc-page-subtitle">
                Confirmed clinic visits and pending requests with double-booking protection.
              </p>
            </div>
            <button
              type="button"
              className="mc-btn-dark"
              onClick={() => setMode('book')}
            >
              <Plus size={15} />
              <span>Book New Appointment</span>
            </button>
          </div>
        </div>

        <section className="mc-card" style={{ padding: 20 }}>
          <div className="mc-table-wrap">
            <table className="mc-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Attending Doctor</th>
                  <th>Department</th>
                  <th>Date & Slot</th>
                  <th>Reminder</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleAppointments.map((apt) => {
                  const doc = doctors.find((d) => d.id === apt.doctorId);
                  return (
                    <tr key={apt.id}>
                      <td>
                        <strong>{apt.patientName}</strong>
                        <span className="mc-table-sub">{apt.visitType}</span>
                      </td>
                      <td>{doc?.name ?? 'Clinic Doctor'}</td>
                      <td>{apt.department}</td>
                      <td>
                        {apt.date} · {apt.timeSlot}
                      </td>
                      <td>{apt.reminderChannel}</td>
                      <td>
                        <span
                          className={`mc-status-badge mc-status-badge--${apt.status
                            .toLowerCase()
                            .replace(/\s+/g, '-')}`}
                        >
                          {apt.status}
                        </span>
                      </td>
                      <td>
                        <div className="mc-row-actions">
                          {apt.status === 'Pending' && role !== 'patient' && (
                            <button
                              type="button"
                              className="mc-mini-btn mc-mini-btn--approve"
                              onClick={() => updateAppointmentStatus(apt.id, 'Confirmed')}
                            >
                              Confirm
                            </button>
                          )}
                          {apt.status !== 'Cancelled' && (
                            <button
                              type="button"
                              className="mc-mini-btn mc-mini-btn--danger"
                              onClick={() => updateAppointmentStatus(apt.id, 'Cancelled')}
                            >
                              Cancel
                            </button>
                          )}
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
    );
  }

  /* =========================================================
     SCREEN D: Book New Appointment (Screenshot 4)
     ========================================================= */
  return (
    <div>
      <div className="mc-page-top">
        <button
          type="button"
          className="mc-back-link"
          onClick={() => setMode('list')}
        >
          <ArrowLeft size={15} />
          <span>Back to Appointments</span>
        </button>

        <div className="mc-page-header">
          <div>
            <h1 className="mc-page-title">Book New Appointment</h1>
            <p className="mc-page-subtitle">
              Schedule a visit for an existing or new patient.
            </p>
          </div>

          <div className="mc-header-btns">
            <button
              type="button"
              className="mc-btn-outline"
              onClick={() => setActiveSection('dashboard')}
            >
              Cancel
            </button>
            <button
              type="button"
              className="mc-btn-dark"
              onClick={handleConfirmBooking}
            >
              <Check size={15} strokeWidth={2.5} />
              <span>Confirm Booking</span>
            </button>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`mc-banner ${
            feedback.type === 'success' ? 'mc-banner--success' : 'mc-banner--error'
          }`}
          role="status"
        >
          <span>{feedback.text}</span>
          {feedback.type === 'success' && (
            <button
              type="button"
              className="mc-mini-btn"
              onClick={() => setMode('list')}
            >
              View Appointments List
            </button>
          )}
        </div>
      )}

      <div className="mc-booking-layout">
        {/* Left Card: Appointment Details */}
        <section className="mc-card mc-booking-form-card" aria-labelledby="appt-details-title">
          <div className="mc-section-title-row">
            <span className="mc-section-icon">
              <FileText size={15} />
            </span>
            <h2 id="appt-details-title">Appointment Details</h2>
          </div>

          <div className="mc-field">
            <div className="mc-field__label-row">
              <label htmlFor="bk-patient">Patient Name</label>
              {role !== 'patient' && (
                <button
                  type="button"
                  className="mc-emerald-link"
                  onClick={() => {
                    setNpError(null);
                    setNewPatientOpen(true);
                  }}
                >
                  + Add New Patient
                </button>
              )}
            </div>

            <select
              id="bk-patient"
              value={patientId}
              disabled={role === 'patient'}
              onChange={(e) => setPatientId(e.target.value)}
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} — ID: {p.id}
                </option>
              ))}
            </select>
          </div>

          <div className="mc-grid-2">
            <div className="mc-field">
              <div className="mc-field__label-row">
                <label htmlFor="bk-dept">Department</label>
              </div>
              <select
                id="bk-dept"
                value={department}
                onChange={(e) => handleDepartmentChange(e.target.value as Department)}
              >
                {ALL_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div className="mc-field">
              <div className="mc-field__label-row">
                <label htmlFor="bk-doctor">Attending Doctor</label>
              </div>
              <select
                id="bk-doctor"
                value={doctorId}
                onChange={(e) => handleDoctorChange(e.target.value)}
              >
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.department})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mc-grid-2">
            <div className="mc-field">
              <div className="mc-field__label-row">
                <label htmlFor="bk-visittype">Visit Type</label>
              </div>
              <select
                id="bk-visittype"
                value={visitType}
                onChange={(e) => setVisitType(e.target.value)}
              >
                {VISIT_TYPES.map((vt) => (
                  <option key={vt} value={vt}>
                    {vt}
                  </option>
                ))}
              </select>
            </div>

            <div className="mc-field">
              <div className="mc-field__label-row">
                <label htmlFor="bk-reminder">Reminder Preference</label>
              </div>
              <select
                id="bk-reminder"
                value={reminderChannel}
                onChange={(e) =>
                  setReminderChannel(e.target.value as 'Email' | 'SMS' | 'Phone Call')
                }
              >
                {REMINDER_METHODS.map((rm) => (
                  <option key={rm} value={rm}>
                    {rm} Notification
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mc-field" style={{ marginBottom: 0 }}>
            <div className="mc-field__label-row">
              <label htmlFor="bk-reason">Reason for Visit / Notes</label>
            </div>
            <textarea
              id="bk-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Describe the consultation reason or operational booking notes..."
            />
          </div>
        </section>

        {/* Right Stack: Select Date + Available Time Slots */}
        <div className="mc-right-stack">
          <section className="mc-card mc-mini-cal-card" aria-labelledby="select-date-title">
            <div className="mc-mini-cal-head">
              <strong id="select-date-title">Select Date</strong>
              <div className="mc-doc-card__controls">
                <button
                  type="button"
                  className="mc-circle-sm"
                  aria-label="Previous day"
                  onClick={() => setSelectedDate('2026-10-22')}
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  className="mc-circle-sm"
                  aria-label="Today"
                  onClick={() => setSelectedDate(TODAY_ISO)}
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>

            <div className="mc-mini-cal-grid">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((wd) => (
                <span key={wd} className="mc-mini-cal-wd">
                  {wd}
                </span>
              ))}
              {OCT_CAL_CELLS.map((cell) => (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={cell.muted}
                  className={`mc-mini-cal-day ${cell.muted ? 'is-muted' : ''} ${
                    cell.iso === selectedDate ? 'is-selected' : ''
                  }`}
                  onClick={() => {
                    setSelectedDate(cell.iso);
                    setFeedback(null);
                  }}
                >
                  {cell.d}
                </button>
              ))}
            </div>
          </section>

          <section className="mc-card mc-slots-card" aria-labelledby="slots-title">
            <div className="mc-slots-head">
              <strong id="slots-title">Available Time Slots</strong>
              <span>{selectedDate}</span>
            </div>

            <div className="mc-slots-grid" role="group" aria-label="Available time slots">
              {CLINIC_TIME_SLOTS.map((slot) => {
                const taken = isSlotTaken(doctorId, selectedDate, slot);
                const isSelected = selectedSlot === slot && !taken;

                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={taken}
                    className={`mc-slot-pill ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => {
                      setSelectedSlot(slot);
                      setFeedback(null);
                    }}
                    title={taken ? 'Slot already booked or blocked' : `Select ${slot}`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Add New Patient Modal with Duplicate Detection (US1 / US9) */}
      <ModalDialog
        open={newPatientOpen}
        eyebrow="PATIENT REGISTRATION (US1 & US9)"
        title="Register New Patient"
        onClose={() => setNewPatientOpen(false)}
      >
        <form onSubmit={handleNewPatientSubmit}>
          {npError && <div className="mc-banner mc-banner--error">{npError}</div>}
          <div className="mc-field">
            <label htmlFor="np-name">Full Name</label>
            <input
              id="np-name"
              type="text"
              required
              placeholder="e.g. Lerato Molefe"
              value={npName}
              onChange={(e) => setNpName(e.target.value)}
            />
          </div>

          <div className="mc-grid-2">
            <div className="mc-field">
              <label htmlFor="np-dob">Date of Birth</label>
              <input
                id="np-dob"
                type="date"
                required
                value={npDob}
                onChange={(e) => setNpDob(e.target.value)}
              />
            </div>

            <div className="mc-field">
              <label htmlFor="np-id">National / Clinic ID</label>
              <input
                id="np-id"
                type="text"
                required
                placeholder="e.g. 940512118"
                value={npId}
                onChange={(e) => setNpId(e.target.value)}
              />
            </div>
          </div>

          <div className="mc-field">
            <label htmlFor="np-phone">Phone Number</label>
            <input
              id="np-phone"
              type="tel"
              required
              placeholder="e.g. 7155 2040"
              value={npPhone}
              onChange={(e) => setNpPhone(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="mc-btn-emerald"
            style={{ width: '100%', justifyContent: 'center' }}
          >
            Save & Select Patient
          </button>
        </form>
      </ModalDialog>
    </div>
  );
}
