import { useState, type FormEvent } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import { ClinicalAvatar } from '../../components/ClinicalAvatar';
import { ModalDialog } from '../../components/ModalDialog';
import type { UserRole } from '../auth/authTypes';
import { MonthlyActivityPanel } from './ClinicalWidgets';
import {
  ACTIVE_WEEK_DATES,
  ALL_DEPARTMENTS,
  CLINIC_TIME_SLOTS,
  TODAY_ISO,
  useClinicStore,
  type AppointmentStatus,
  type ClinicAppointment,
  type Department,
  type TimeSlot,
} from './clinicStore';

const GRID_HOURS: Array<{
  hourLabel: string;
  slots: TimeSlot[];
  isBreak?: boolean;
}> = [
  { hourLabel: '9 AM', slots: ['09:00 AM', '09:30 AM'] },
  { hourLabel: '10 AM', slots: ['10:00 AM', '10:30 AM'] },
  { hourLabel: '11 AM', slots: ['11:00 AM', '11:30 AM'] },
  { hourLabel: '12 PM', slots: [], isBreak: true },
  { hourLabel: '1 PM', slots: [], isBreak: true },
  { hourLabel: '2 PM', slots: ['02:00 PM', '02:30 PM'] },
  { hourLabel: '3 PM', slots: ['03:00 PM', '03:30 PM'] },
];

function accentClassForStatus(status: AppointmentStatus): string {
  switch (status) {
    case 'Completed':
      return 'is-completed';
    case 'Cancelled':
      return 'is-cancelled';
    case 'Checked In':
      return 'is-checkedin';
    case 'Pending':
      return 'is-pending';
    case 'Scheduled':
    default:
      return 'is-scheduled';
  }
}

interface ScheduleCalendarSectionProps {
  role: UserRole;
  defaultAxis?: 'doctors' | 'weekdays';
  showLateralPanel?: boolean;
  searchQuery?: string;
}

export function ScheduleCalendarSection({
  role,
  defaultAxis = 'doctors',
  showLateralPanel = true,
  searchQuery = '',
}: ScheduleCalendarSectionProps) {
  const {
    doctors,
    patients,
    appointments,
    isSlotTaken,
    bookAppointment,
    updateAppointmentStatus,
    saveClinicalNote,
  } = useClinicStore();

  const [axisMode, setAxisMode] = useState<'doctors' | 'weekdays'>(defaultAxis);
  const [selectedDate, setSelectedDate] = useState<string>(TODAY_ISO);
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [deptFilter, setDeptFilter] = useState<string>('All');

  // Interactive Appointment Detail Modal
  const [selectedApt, setSelectedApt] = useState<ClinicAppointment | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  // Quick Add New Booking Modal
  const [addOpen, setAddOpen] = useState(false);
  const [patientId, setPatientId] = useState(patients[0]?.id ?? 'PT-2026-001');
  const [doctorId, setDoctorId] = useState(doctors[0]?.id ?? 'doc-dube');
  const [bookDate, setBookDate] = useState(TODAY_ISO);
  const [bookSlot, setBookSlot] = useState<TimeSlot>('11:00 AM');
  const [visitType, setVisitType] = useState('General Consultation');
  const [formError, setFormError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const visibleAppointments = appointments.filter((a) => {
    if (role === 'patient' && a.patientId !== 'PT-2026-001') return false;
    if (statusFilter !== 'All' && a.status !== statusFilter) return false;
    if (deptFilter !== 'All' && a.department !== deptFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const doc = doctors.find((d) => d.id === a.doctorId);
      if (
        !a.patientName.toLowerCase().includes(q) &&
        !a.visitType.toLowerCase().includes(q) &&
        !(doc?.name.toLowerCase().includes(q))
      ) {
        return false;
      }
    }
    return true;
  });

  function openAptModal(apt: ClinicAppointment) {
    setSelectedApt(apt);
    setNoteDraft(apt.clinicalDiagnosis ?? '');
  }

  function handleQuickAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const res = bookAppointment({
      patientId,
      doctorId,
      date: bookDate,
      timeSlot: bookSlot,
      visitType,
      reminderChannel: 'Email',
      requireApproval: role === 'patient',
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Slot unavailable.');
      return;
    }
    setAddOpen(false);
    setSelectedDate(bookDate);
    setToastMsg(
      `Saved ${visitType} on ${bookDate} at ${bookSlot} (${res.appointment?.status}).`,
    );
  }

  return (
    <div className={showLateralPanel ? 'hb-schedule-with-lateral' : 'hb-schedule-full'}>
      <div className="hb-schedule-main">
        {/* Top Page Title Bar (Healthence Image 1 + Blue Schedule Image 2) */}
        <div className="hb-page-head">
          <div>
            <h1 className="hb-page-title">
              {axisMode === 'doctors' ? 'Schedule' : 'Appointments'}
            </h1>
            <p className="hb-page-sub">
              {axisMode === 'doctors'
                ? 'Live clinician columns, conflict-protected time slots, and daily arrival tracking.'
                : 'Comprehensive view of clinic appointments, break blocks, and completion status.'}
            </p>
          </div>

          <div className="hb-head-actions">
            <div className="hb-segmented" role="group" aria-label="Calendar layout mode">
              <button
                type="button"
                className={`hb-segmented__btn ${axisMode === 'doctors' ? 'is-active' : ''}`}
                onClick={() => setAxisMode('doctors')}
              >
                Doctors Grid
              </button>
              <button
                type="button"
                className={`hb-segmented__btn ${axisMode === 'weekdays' ? 'is-active' : ''}`}
                onClick={() => setAxisMode('weekdays')}
              >
                Week Calendar
              </button>
            </div>

            {role !== 'manager' && (
              <button
                type="button"
                className="hb-btn-primary"
                onClick={() => {
                  setFormError(null);
                  setAddOpen(true);
                }}
              >
                <Plus size={15} />
                <span>Add New</span>
              </button>
            )}

            {role === 'manager' && (
              <button
                type="button"
                className="hb-btn-primary"
                onClick={() =>
                  setToastMsg('Exported weekly clinic schedule report (CSV summary).')
                }
              >
                <Download size={15} />
                <span>Export</span>
              </button>
            )}
          </div>
        </div>

        {toastMsg && (
          <div className="hb-alert hb-alert--info" role="status">
            <span>{toastMsg}</span>
            <button type="button" onClick={() => setToastMsg(null)}>
              Dismiss
            </button>
          </div>
        )}

        {/* Main Glass White Calendar Card */}
        <section className="hb-card hb-cal-surface" aria-label="Appointment schedule grid">
          <div className="hb-cal-Controls">
            <div className="hb-cal-Controls__left">
              <span className="hb-date-badge">
                <Calendar size={14} className="hb-blue-icon" />
                <span>October 2026</span>
              </span>

              <div className="hb-week-pill">
                <button
                  type="button"
                  aria-label="Previous day"
                  onClick={() => setSelectedDate('2026-10-20')}
                >
                  <ChevronLeft size={14} />
                </button>
                <span>{axisMode === 'doctors' ? selectedDate : 'Week 4'}</span>
                <button
                  type="button"
                  aria-label="Next day"
                  onClick={() => setSelectedDate(TODAY_ISO)}
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>

            <div className="hb-cal-Controls__right">
              <div className="hb-select-pill">
                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="All">Status: All</option>
                  <option value="Scheduled">Scheduled</option>
                  <option value="Checked In">Checked In</option>
                  <option value="Pending">Pending</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div className="hb-select-pill">
                <SlidersHorizontal size={13} />
                <select
                  aria-label="Filter by department"
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                >
                  <option value="All">All Departments</option>
                  {ALL_DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="hb-grid-scroll">
            {axisMode === 'doctors' ? (
              /* =========================================================
                 MODE 1: Multi-Doctor Column Grid (Matches Image 2!)
                 ========================================================= */
              <div className="hb-timegrid hb-timegrid--4col">
                <div className="hb-timegrid__header">
                  <div className="hb-timegrid__corner" />
                  {doctors.map((doc) => (
                    <div key={doc.id} className="hb-doc-col-head">
                      <ClinicalAvatar
                        initials={doc.initials}
                        name={doc.name}
                        portrait={doc.portrait}
                        size={36}
                      />
                      <div>
                        <strong>{doc.name}</strong>
                        <span>{doc.specialty}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="hb-timegrid__body">
                  {GRID_HOURS.map((row, idx) => (
                    <div key={row.hourLabel} className="hb-timegrid__row">
                      <div className="hb-timegrid__hour">{row.hourLabel}</div>

                      {/* Glowing Blue Current-Time Line (Matches Image 2!) */}
                      {idx === 1 && (
                        <div className="hb-blue-now-line" aria-hidden="true">
                          <span className="hb-blue-now-dot" />
                        </div>
                      )}

                      {doctors.map((doc) => {
                        if (row.isBreak) {
                          return (
                            <div
                              key={doc.id}
                              className="hb-timegrid__cell is-hatched"
                              title="Midday clinic break (12:00 PM - 02:00 PM)"
                            />
                          );
                        }

                        const cellAppts = visibleAppointments.filter(
                          (a) =>
                            a.doctorId === doc.id &&
                            row.slots.includes(a.timeSlot),
                        );

                        return (
                          <div key={doc.id} className="hb-timegrid__cell">
                            {cellAppts.map((apt) => (
                              <button
                                key={apt.id}
                                type="button"
                                className={`hb-apt-card ${accentClassForStatus(apt.status)}`}
                                onClick={() => openAptModal(apt)}
                              >
                                <div className="hb-apt-card__time">{apt.timeSlot}</div>
                                <div className="hb-apt-card__person">
                                  <ClinicalAvatar
                                    initials={apt.patientInitials}
                                    portrait={apt.patientPortrait}
                                    size={24}
                                  />
                                  <strong>
                                    {role === 'manager'
                                      ? `Patient ${apt.patientId}`
                                      : apt.patientName}
                                  </strong>
                                </div>
                                <span className="hb-apt-card__visit">{apt.visitType}</span>
                                <div className="hb-apt-card__foot">
                                  <span
                                    className={`hb-apt-status ${accentClassForStatus(
                                      apt.status,
                                    )}`}
                                  >
                                    {apt.status}
                                  </span>
                                  <span className="hb-apt-orb" />
                                </div>
                              </button>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* =========================================================
                 MODE 2: Mon-Fri Weekday Calendar Grid (Matches Image 1!)
                 ========================================================= */
              <div className="hb-timegrid hb-timegrid--5col">
                <div className="hb-timegrid__header">
                  <div className="hb-timegrid__corner" />
                  {ACTIVE_WEEK_DATES.map((day) => (
                    <button
                      key={day.iso}
                      type="button"
                      className={`hb-weekday-col-head ${
                        day.iso === selectedDate ? 'is-today' : ''
                      }`}
                      onClick={() => setSelectedDate(day.iso)}
                    >
                      {day.label}
                    </button>
                  ))}
                </div>

                <div className="hb-timegrid__body">
                  {GRID_HOURS.map((row) => (
                    <div key={row.hourLabel} className="hb-timegrid__row">
                      <div className="hb-timegrid__hour">{row.hourLabel}</div>

                      {ACTIVE_WEEK_DATES.map((day) => {
                        if (row.isBreak) {
                          return (
                            <div
                              key={day.iso}
                              className="hb-timegrid__cell is-hatched"
                              aria-hidden="true"
                            />
                          );
                        }

                        const cellAppts = visibleAppointments.filter(
                          (a) =>
                            a.date === day.iso && row.slots.includes(a.timeSlot),
                        );

                        return (
                          <div key={day.iso} className="hb-timegrid__cell">
                            {cellAppts.map((apt) => (
                              <button
                                key={apt.id}
                                type="button"
                                className={`hb-apt-card ${accentClassForStatus(apt.status)}`}
                                onClick={() => openAptModal(apt)}
                              >
                                <div className="hb-apt-card__time">{apt.timeSlot}</div>
                                <div className="hb-apt-card__person">
                                  <ClinicalAvatar
                                    initials={apt.patientInitials}
                                    portrait={apt.patientPortrait}
                                    size={24}
                                  />
                                  <strong>
                                    {role === 'manager'
                                      ? `Visit ${apt.id}`
                                      : apt.patientName}
                                  </strong>
                                </div>
                                <span className="hb-apt-card__visit">{apt.visitType}</span>
                                <div className="hb-apt-card__foot">
                                  <span
                                    className={`hb-apt-status ${accentClassForStatus(
                                      apt.status,
                                    )}`}
                                  >
                                    {apt.status}
                                  </span>
                                </div>
                              </button>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Right Lateral Panel ("Monthly Activity" — Matches Image 2!) */}
      {showLateralPanel && (
        <MonthlyActivityPanel
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          appointments={visibleAppointments}
        />
      )}

      {/* Interactive Appointment Action Modal (RBAC-aware!) */}
      <ModalDialog
        open={Boolean(selectedApt)}
        eyebrow="APPOINTMENT RECORD"
        title={
          selectedApt
            ? `${
                role === 'manager' ? selectedApt.id : selectedApt.patientName
              } · ${selectedApt.timeSlot}`
            : ''
        }
        onClose={() => setSelectedApt(null)}
      >
        {selectedApt && (
          <>
            <p>
              <strong>Department & Room:</strong> {selectedApt.department} ({selectedApt.roomCode})
            </p>
            <p>
              <strong>Schedule:</strong> {selectedApt.date} · {selectedApt.timeRangeLabel}
            </p>
            <p>
              <strong>Visit Type:</strong> {selectedApt.visitType} ·{' '}
              <strong>Status:</strong> {selectedApt.status}
            </p>

            {/* Clinician-only Medical Diagnosis / Notes Editor */}
            {role === 'clinician' ? (
              <div className="hb-modal-field">
                <label htmlFor="clin-diag-input">
                  Authorised Clinical Diagnosis / Consultation Note
                </label>
                <textarea
                  id="clin-diag-input"
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Enter clinical assessment (visible only to authorised clinicians)..."
                />
                <button
                  type="button"
                  className="hb-btn-primary"
                  onClick={() => {
                    saveClinicalNote(selectedApt.id, noteDraft);
                    setSelectedApt(null);
                    setToastMsg('Saved confidential clinical note.');
                  }}
                >
                  Save Clinical Record
                </button>
              </div>
            ) : (
              <div className="auth-modal-note">
                Confidential medical diagnoses and consultation notes are hidden for{' '}
                <strong>{role}</strong> accounts.
              </div>
            )}

            {/* Operational Status Actions for Reception / Clinician / Patient */}
            {role !== 'manager' && role !== 'admin' && (
              <div className="hb-modal-actions-row">
                {selectedApt.status === 'Pending' && role === 'reception' && (
                  <button
                    type="button"
                    className="hb-btn-primary"
                    onClick={() => {
                      updateAppointmentStatus(selectedApt.id, 'Scheduled');
                      setSelectedApt(null);
                      setToastMsg('Pending request verified and confirmed.');
                    }}
                  >
                    Verify & Confirm Slot
                  </button>
                )}

                {selectedApt.status === 'Scheduled' && role === 'reception' && (
                  <button
                    type="button"
                    className="hb-btn-primary"
                    onClick={() => {
                      updateAppointmentStatus(selectedApt.id, 'Checked In');
                      setSelectedApt(null);
                      setToastMsg('Patient marked Checked In.');
                    }}
                  >
                    Check In Patient
                  </button>
                )}

                {selectedApt.status !== 'Completed' && role === 'clinician' && (
                  <button
                    type="button"
                    className="hb-btn-outline"
                    onClick={() => {
                      updateAppointmentStatus(selectedApt.id, 'Completed');
                      setSelectedApt(null);
                    }}
                  >
                    Mark Completed
                  </button>
                )}

                {selectedApt.status !== 'Cancelled' && (
                  <button
                    type="button"
                    className="hb-btn-danger-soft"
                    onClick={() => {
                      updateAppointmentStatus(selectedApt.id, 'Cancelled');
                      setSelectedApt(null);
                      setToastMsg('Appointment cancelled and slot released.');
                    }}
                  >
                    Cancel Booking
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </ModalDialog>

      {/* Quick Add New Appointment Modal */}
      <ModalDialog
        open={addOpen}
        eyebrow="CONFLICT-SAFE SCHEDULING"
        title="Schedule New Appointment"
        onClose={() => setAddOpen(false)}
      >
        <form className="hb-form-grid" onSubmit={handleQuickAdd}>
          {formError && <div className="hb-alert hb-alert--error">{formError}</div>}

          {role !== 'patient' && (
            <div className="hb-modal-field">
              <label htmlFor="qa-patient">Patient</label>
              <select
                id="qa-patient"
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
          )}

          <div className="hb-modal-field">
            <label htmlFor="qa-doc">Clinician & Department</label>
            <select
              id="qa-doc"
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
            >
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} — {d.department}
                </option>
              ))}
            </select>
          </div>

          <div className="hb-two-col">
            <div className="hb-modal-field">
              <label htmlFor="qa-date">Date</label>
              <select
                id="qa-date"
                value={bookDate}
                onChange={(e) => setBookDate(e.target.value)}
              >
                {ACTIVE_WEEK_DATES.map((d) => (
                  <option key={d.iso} value={d.iso}>
                    {d.label}, Oct 2026
                  </option>
                ))}
              </select>
            </div>

            <div className="hb-modal-field">
              <label htmlFor="qa-slot">Available Slot</label>
              <select
                id="qa-slot"
                value={bookSlot}
                onChange={(e) => setBookSlot(e.target.value as TimeSlot)}
              >
                {CLINIC_TIME_SLOTS.map((s) => {
                  const taken = isSlotTaken(doctorId, bookDate, s);
                  return (
                    <option key={s} value={s} disabled={taken}>
                      {s} {taken ? '(Booked)' : ''}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          <div className="hb-modal-field">
            <label htmlFor="qa-type">Consultation Type</label>
            <select
              id="qa-type"
              value={visitType}
              onChange={(e) => setVisitType(e.target.value)}
            >
              <option>General Consultation</option>
              <option>Routine Heart Checkup</option>
              <option>Follow-up Review</option>
              <option>Specialist Referral Request</option>
            </select>
          </div>

          <button type="submit" className="hb-btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
            {role === 'patient' ? 'Submit Appointment Request' : 'Confirm Appointment'}
          </button>
        </form>
      </ModalDialog>
    </div>
  );
}
