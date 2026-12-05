import { useEffect, useState, type CSSProperties, type DragEvent, type FormEvent } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { ClinicalAvatar } from '../../components/ClinicalAvatar';
import { ModalDialog } from '../../components/ModalDialog';
import type { UserRole } from '../auth/authTypes';
import {
  ACTIVE_WEEK_DATES,
  ALL_DEPARTMENTS,
  CLINIC_TIME_SLOTS,
  TODAY_ISO,
  useClinicStore,
  type AppointmentStatus,
  type ClinicAppointment,
  type TimeSlot,
} from './clinicStore';

const GRID_HOURS: Array<{
  hourLabel: string;
  primarySlot: TimeSlot;
  slots: TimeSlot[];
  isBreak?: boolean;
}> = [
  { hourLabel: '9 AM', primarySlot: '09:00 AM', slots: ['09:00 AM', '09:30 AM'] },
  { hourLabel: '10 AM', primarySlot: '10:00 AM', slots: ['10:00 AM', '10:30 AM'] },
  { hourLabel: '11 AM', primarySlot: '11:00 AM', slots: ['11:00 AM', '11:30 AM'] },
  { hourLabel: '12 PM', primarySlot: '11:30 AM', slots: [], isBreak: true },
  { hourLabel: '1 PM', primarySlot: '02:00 PM', slots: [], isBreak: true },
  { hourLabel: '2 PM', primarySlot: '02:00 PM', slots: ['02:00 PM', '02:30 PM'] },
  { hourLabel: '3 PM', primarySlot: '03:00 PM', slots: ['03:00 PM', '03:30 PM'] },
];

function accentFor(status: AppointmentStatus): string {
  switch (status) {
    case 'Completed':
      return 'is-completed';
    case 'Cancelled':
      return 'is-cancelled';
    case 'Checked In':
      return 'is-checkedin';
    case 'Pending':
      return 'is-pending';
    default:
      return 'is-scheduled';
  }
}

interface GenieOrigin {
  dx: number;
  dy: number;
}

interface ScheduleCalendarSectionProps {
  role: UserRole;
  defaultAxis?: 'doctors' | 'weekdays';
  searchQuery?: string;
}

export function ScheduleCalendarSection({
  role,
  defaultAxis = 'doctors',
  searchQuery = '',
}: ScheduleCalendarSectionProps) {
  const {
    doctors,
    patients,
    appointments,
    isSlotTaken,
    bookAppointment,
    rescheduleAppointment,
    removeAppointment,
    updateAppointmentStatus,
    saveClinicalNote,
  } = useClinicStore();

  const [axisMode, setAxisMode] = useState<'doctors' | 'weekdays'>(defaultAxis);
  const [selectedDate, setSelectedDate] = useState<string>(TODAY_ISO);
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [deptFilter, setDeptFilter] = useState<string>('All');

  // Drag & Drop State
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  // macOS Genie-Zoom Focus Modal State
  const [selectedApt, setSelectedApt] = useState<ClinicAppointment | null>(null);
  const [genieClosing, setGenieClosing] = useState(false);
  const [genieOrigin, setGenieOrigin] = useState<GenieOrigin>({ dx: 0, dy: -160 });
  const [noteDraft, setNoteDraft] = useState('');
  const [sentReminders, setSentReminders] = useState<Record<string, string[]>>({});

  // Add New Appointment Modal State
  const [addOpen, setAddOpen] = useState(false);
  const [patientId, setPatientId] = useState(patients[0]?.id ?? 'PT-2026-001');
  const [doctorId, setDoctorId] = useState(doctors[0]?.id ?? 'doc-dube');
  const [bookDate, setBookDate] = useState(TODAY_ISO);
  const [bookSlot, setBookSlot] = useState<TimeSlot>('11:00 AM');
  const [visitType, setVisitType] = useState('General Consultation');
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'info' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!selectedApt) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeGenieModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedApt]);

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
        !doc?.name.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  function openAptFromCard(apt: ClinicAppointment, el: HTMLElement | null) {
    if (el) {
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      setGenieOrigin({
        dx: Math.round(cx - window.innerWidth / 2),
        dy: Math.round(cy - window.innerHeight / 2),
      });
    } else {
      setGenieOrigin({ dx: 0, dy: -160 });
    }
    setGenieClosing(false);
    setSelectedApt(apt);
    setNoteDraft(apt.clinicalDiagnosis ?? '');
  }

  function closeGenieModal() {
    if (!selectedApt || genieClosing) return;
    setGenieClosing(true);
    window.setTimeout(() => {
      setSelectedApt(null);
      setGenieClosing(false);
    }, 240);
  }

  function triggerReminder(channel: 'SMS' | 'Call' | 'Email') {
    if (!selectedApt) return;
    const entry = `${channel} reminder sent`;
    setSentReminders((prev) => {
      const list = prev[selectedApt.id] ?? [];
      if (list.includes(entry)) return prev;
      return { ...prev, [selectedApt.id]: [...list, entry] };
    });
    setToast({
      type: 'info',
      text: `${channel} reminder logged for ${selectedApt.patientName} (${selectedApt.date} · ${selectedApt.timeSlot}).`,
    });
  }

  function openAddForSlot(prefillDoctorId: string, prefillDate: string, prefillSlot: TimeSlot) {
    if (role === 'manager') return;
    setDoctorId(prefillDoctorId);
    setBookDate(prefillDate);
    setBookSlot(prefillSlot);
    setFormError(null);
    setAddOpen(true);
  }

  function handleDragStart(e: DragEvent<HTMLDivElement>, aptId: string) {
    setDraggingId(aptId);
    e.dataTransfer.setData('text/plain', aptId);
    e.dataTransfer.effectAllowed = 'move';
  }

  function handleDragEnd() {
    setDraggingId(null);
    setDragOverKey(null);
  }

  function handleCellDragOver(e: DragEvent<HTMLDivElement>, cellKey: string) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverKey !== cellKey) {
      setDragOverKey(cellKey);
    }
  }

  function handleCellDrop(
    e: DragEvent<HTMLDivElement>,
    target: { doctorId?: string; date?: string; timeSlot: TimeSlot },
  ) {
    e.preventDefault();
    const aptId = e.dataTransfer.getData('text/plain') || draggingId;
    setDraggingId(null);
    setDragOverKey(null);
    if (!aptId) return;

    const res = rescheduleAppointment(aptId, target);
    if (!res.ok) {
      setToast({ type: 'error', text: res.error ?? 'Could not move appointment.' });
      return;
    }
    setToast({
      type: 'info',
      text: `Rescheduled to ${target.timeSlot}${target.date ? ` (${target.date})` : ''}.`,
    });
  }

  function handleQuickRemove(e: React.MouseEvent, apt: ClinicAppointment) {
    e.stopPropagation();
    removeAppointment(apt.id);
    setToast({ type: 'info', text: `Removed ${apt.patientName} from schedule.` });
  }

  async function handleAddSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const res = await bookAppointment({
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
    setToast({
      type: 'info',
      text: `Added ${visitType} on ${bookDate} at ${bookSlot}.`,
    });
  }

  function renderDraggableCard(apt: ClinicAppointment) {
    const tone = accentFor(apt.status);
    return (
      <div
        key={apt.id}
        draggable
        onDragStart={(e) => handleDragStart(e, apt.id)}
        onDragEnd={handleDragEnd}
        onClick={(e) => {
          e.stopPropagation();
          openAptFromCard(apt, e.currentTarget);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openAptFromCard(apt, e.currentTarget);
          }
        }}
        className={`mc2-flip-wrap ${draggingId === apt.id ? 'is-dragging' : ''}`}
      >
        <div className="mc2-flip-inner">
          {/* Front Face: Minimal Color-Only Card (No written status label!) */}
          <div className={`mc2-flip-face mc2-flip-front ${tone}`}>
            <span className="mc2-block__title">
              <GripVertical size={12} className="mc2-block__grip" />
              <strong>{apt.patientName}</strong>
            </span>
          </div>

          {/* Back Face: Smooth Hover Flip reveals more info & quick remove */}
          <div className={`mc2-flip-face mc2-flip-back ${tone}`}>
            <div className="mc2-flip-back__top">
              <strong>{apt.visitType}</strong>
              <button
                type="button"
                className="mc2-flip-remove"
                aria-label={`Remove ${apt.patientName}`}
                title="Remove"
                onClick={(e) => handleQuickRemove(e, apt)}
              >
                <X size={11} />
              </button>
            </div>
            <span className="mc2-flip-back__meta">
              {apt.roomCode} · {apt.timeSlot} · Click for reminders
            </span>
          </div>
        </div>
      </div>
    );
  }

  const activeDoc = selectedApt
    ? doctors.find((d) => d.id === selectedApt.doctorId)
    : undefined;
  const activeReminders = selectedApt ? sentReminders[selectedApt.id] ?? [] : [];

  return (
    <div className="mc2-schedule-wrap">
      {/* Compact Single-Line Header */}
      <div className="mc2-page-bar">
        <div className="mc2-page-bar__left">
          <h1 className="mc2-title">
            {role === 'clinician' ? 'My Schedule' : 'Schedule'}
          </h1>

          <div className="mc2-segmented" role="group" aria-label="Schedule view mode">
            <button
              type="button"
              className={`mc2-seg-btn ${axisMode === 'doctors' ? 'is-active' : ''}`}
              onClick={() => setAxisMode('doctors')}
            >
              Doctors Grid
            </button>
            <button
              type="button"
              className={`mc2-seg-btn ${axisMode === 'weekdays' ? 'is-active' : ''}`}
              onClick={() => setAxisMode('weekdays')}
            >
              Week View
            </button>
          </div>
        </div>

        <div className="mc2-page-bar__right">
          <div className="mc2-filter-chip">
            <Calendar size={13} />
            <button
              type="button"
              aria-label="Previous day"
              onClick={() => setSelectedDate('2026-10-20')}
            >
              <ChevronLeft size={13} />
            </button>
            <span>{axisMode === 'doctors' ? selectedDate : 'Oct 19 – 23, 2026'}</span>
            <button
              type="button"
              aria-label="Next day"
              onClick={() => setSelectedDate(TODAY_ISO)}
            >
              <ChevronRight size={13} />
            </button>
          </div>

          <select
            className="mc2-select-chip"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Checked In">Checked In</option>
            <option value="Pending">Pending</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <select
            className="mc2-select-chip"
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

          {role !== 'manager' && (
            <button
              type="button"
              className="mc2-btn-black"
              onClick={() => openAddForSlot(doctors[0].id, selectedDate, '11:00 AM')}
            >
              <Plus size={15} />
              <span>Add New</span>
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div
          className={`mc2-toast ${toast.type === 'error' ? 'is-error' : ''}`}
          role="status"
        >
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>
            Dismiss
          </button>
        </div>
      )}

      {/* Full-Width Blank-White Notion Calendar Canvas */}
      <section className="mc2-notion-board" aria-label="Interactive drag and drop clinic schedule">
        <div className="mc2-notion-hint">
          <span>Drag blocks to reschedule · Hover for details · Click for reminders</span>
          <div className="mc2-color-key" aria-label="Status color key">
            <span>
              <i className="mc2-key-dot is-completed" />
              Completed
            </span>
            <span>
              <i className="mc2-key-dot is-checkedin" />
              Checked In
            </span>
            <span>
              <i className="mc2-key-dot is-scheduled" />
              Scheduled / Pending
            </span>
            <span>
              <i className="mc2-key-dot is-cancelled" />
              Cancelled
            </span>
          </div>
        </div>

        <div className="mc2-notion-scroll">
          {axisMode === 'doctors' ? (
            <div className="mc2-notion-grid mc2-notion-grid--4">
              <div className="mc2-notion-head">
                <div className="mc2-notion-corner" />
                {doctors.map((doc) => (
                  <div key={doc.id} className="mc2-notion-doc-col">
                    <ClinicalAvatar
                      initials={doc.initials}
                      name={doc.name}
                      portrait={doc.portrait}
                      size={28}
                    />
                    <div>
                      <strong>{doc.name}</strong>
                      <span>{doc.specialty}</span>
                    </div>
                  </div>
                ))}
              </div>

              {GRID_HOURS.map((row) => (
                <div key={row.hourLabel} className="mc2-notion-row">
                  <div className="mc2-notion-hour">{row.hourLabel}</div>

                  {doctors.map((doc) => {
                    const cellKey = `doc:${doc.id}:${row.hourLabel}`;
                    if (row.isBreak) {
                      return (
                        <div
                          key={cellKey}
                          className="mc2-notion-cell is-break"
                          aria-hidden="true"
                        />
                      );
                    }

                    const cellAppts = visibleAppointments.filter(
                      (a) => a.doctorId === doc.id && row.slots.includes(a.timeSlot),
                    );
                    const isOver = dragOverKey === cellKey;

                    return (
                      <div
                        key={cellKey}
                        className={`mc2-notion-cell ${isOver ? 'is-drop-target' : ''}`}
                        onDragOver={(e) => handleCellDragOver(e, cellKey)}
                        onDragLeave={() => setDragOverKey(null)}
                        onDrop={(e) =>
                          handleCellDrop(e, {
                            doctorId: doc.id,
                            timeSlot: row.primarySlot,
                          })
                        }
                        onClick={() => {
                          if (cellAppts.length === 0) {
                            openAddForSlot(doc.id, selectedDate, row.primarySlot);
                          }
                        }}
                      >
                        {cellAppts.map(renderDraggableCard)}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : (
            <div className="mc2-notion-grid mc2-notion-grid--5">
              <div className="mc2-notion-head">
                <div className="mc2-notion-corner" />
                {ACTIVE_WEEK_DATES.map((day) => (
                  <button
                    key={day.iso}
                    type="button"
                    className={`mc2-notion-day-col ${day.iso === selectedDate ? 'is-today' : ''}`}
                    onClick={() => setSelectedDate(day.iso)}
                  >
                    {day.label}
                  </button>
                ))}
              </div>

              {GRID_HOURS.map((row) => (
                <div key={row.hourLabel} className="mc2-notion-row">
                  <div className="mc2-notion-hour">{row.hourLabel}</div>

                  {ACTIVE_WEEK_DATES.map((day) => {
                    const cellKey = `day:${day.iso}:${row.hourLabel}`;
                    if (row.isBreak) {
                      return (
                        <div
                          key={cellKey}
                          className="mc2-notion-cell is-break"
                          aria-hidden="true"
                        />
                      );
                    }

                    const cellAppts = visibleAppointments.filter(
                      (a) => a.date === day.iso && row.slots.includes(a.timeSlot),
                    );
                    const isOver = dragOverKey === cellKey;

                    return (
                      <div
                        key={cellKey}
                        className={`mc2-notion-cell ${isOver ? 'is-drop-target' : ''}`}
                        onDragOver={(e) => handleCellDragOver(e, cellKey)}
                        onDragLeave={() => setDragOverKey(null)}
                        onDrop={(e) =>
                          handleCellDrop(e, {
                            date: day.iso,
                            timeSlot: row.primarySlot,
                          })
                        }
                        onClick={() => {
                          if (cellAppts.length === 0) {
                            openAddForSlot(doctors[0].id, day.iso, row.primarySlot);
                          }
                        }}
                      >
                        {cellAppts.map(renderDraggableCard)}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* macOS Genie-Zoom Focus Modal with Blurred Backdrop & SMS / Call / Email Reminders */}
      {selectedApt && (
        <div
          className={`mc2-genie-backdrop ${genieClosing ? 'is-closing' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="genie-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeGenieModal();
          }}
        >
          <div
            className={`mc2-genie-sheet ${genieClosing ? 'is-closing' : ''}`}
            style={
              {
                '--genie-dx': `${genieOrigin.dx}px`,
                '--genie-dy': `${genieOrigin.dy}px`,
              } as CSSProperties
            }
          >
            <div className="mc2-genie-head">
              <div>
                <span className="mc2-genie-eyebrow">
                  <i className={`mc2-key-dot ${accentFor(selectedApt.status)}`} />
                  {selectedApt.status} · {selectedApt.department}
                </span>
                <h2 id="genie-title">{selectedApt.patientName}</h2>
                <p className="mc2-genie-sub">{selectedApt.visitType}</p>
              </div>

              <button
                type="button"
                className="mc2-genie-close"
                aria-label="Close appointment details"
                onClick={closeGenieModal}
              >
                <X size={16} />
              </button>
            </div>

            <div className="mc2-detail-grid">
              <div>
                <span>Date & Time</span>
                <strong>
                  {selectedApt.date} · {selectedApt.timeRangeLabel}
                </strong>
              </div>
              <div>
                <span>Clinician & Suite</span>
                <strong>
                  {activeDoc?.name ?? 'Clinician'} ({selectedApt.roomCode})
                </strong>
              </div>
            </div>

            {/* Reminder Controls: SMS / Call / Email */}
            <div className="mc2-reminder-box">
              <span className="mc2-reminder-box__label">Send Patient Reminder</span>
              <div className="mc2-reminder-btns">
                <button
                  type="button"
                  className={`mc2-rem-btn ${
                    activeReminders.includes('SMS reminder sent') ? 'is-sent' : ''
                  }`}
                  onClick={() => triggerReminder('SMS')}
                >
                  {activeReminders.includes('SMS reminder sent') ? (
                    <Check size={14} />
                  ) : (
                    <MessageSquare size={14} />
                  )}
                  <span>Send SMS</span>
                </button>

                <button
                  type="button"
                  className={`mc2-rem-btn ${
                    activeReminders.includes('Call reminder sent') ? 'is-sent' : ''
                  }`}
                  onClick={() => triggerReminder('Call')}
                >
                  {activeReminders.includes('Call reminder sent') ? (
                    <Check size={14} />
                  ) : (
                    <Phone size={14} />
                  )}
                  <span>Call Reminder</span>
                </button>

                <button
                  type="button"
                  className={`mc2-rem-btn ${
                    activeReminders.includes('Email reminder sent') ? 'is-sent' : ''
                  }`}
                  onClick={() => triggerReminder('Email')}
                >
                  {activeReminders.includes('Email reminder sent') ? (
                    <Check size={14} />
                  ) : (
                    <Mail size={14} />
                  )}
                  <span>Send Email</span>
                </button>
              </div>
            </div>

            {role === 'clinician' && (
              <div className="hb-modal-field" style={{ marginTop: 12 }}>
                <label htmlFor="case-note">Clinical Diagnosis & Case Notes</label>
                <textarea
                  id="case-note"
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Record diagnosis, vitals, or follow-up care plan..."
                />
                <button
                  type="button"
                  className="mc2-btn-black"
                  style={{ marginTop: 6 }}
                  onClick={() => {
                    saveClinicalNote(selectedApt.id, noteDraft);
                    closeGenieModal();
                    setToast({ type: 'info', text: 'Updated clinical case notes.' });
                  }}
                >
                  Save Case Notes
                </button>
              </div>
            )}

            <div className="mc2-genie-footer">
              <div className="hb-modal-actions-row" style={{ marginTop: 0 }}>
                {selectedApt.status === 'Pending' && role === 'reception' && (
                  <button
                    type="button"
                    className="mc2-btn-black"
                    onClick={() => {
                      updateAppointmentStatus(selectedApt.id, 'Scheduled');
                      closeGenieModal();
                    }}
                  >
                    Confirm Slot
                  </button>
                )}
                {selectedApt.status === 'Scheduled' && role === 'reception' && (
                  <button
                    type="button"
                    className="mc2-btn-black"
                    onClick={() => {
                      updateAppointmentStatus(selectedApt.id, 'Checked In');
                      closeGenieModal();
                    }}
                  >
                    Check In
                  </button>
                )}
                {selectedApt.status !== 'Completed' && role === 'clinician' && (
                  <button
                    type="button"
                    className="mc2-btn-outline"
                    onClick={() => {
                      updateAppointmentStatus(selectedApt.id, 'Completed');
                      closeGenieModal();
                    }}
                  >
                    Mark Completed
                  </button>
                )}
                <button
                  type="button"
                  className="hb-btn-danger-soft"
                  onClick={() => {
                    removeAppointment(selectedApt.id);
                    closeGenieModal();
                    setToast({ type: 'info', text: 'Removed appointment block.' });
                  }}
                >
                  <Trash2 size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />
                  Remove
                </button>
              </div>

              <button type="button" className="mc2-btn-outline" onClick={closeGenieModal}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add New Appointment Modal */}
      <ModalDialog
        open={addOpen}
        eyebrow="ADD TO SCHEDULE"
        title="New Appointment Block"
        onClose={() => setAddOpen(false)}
      >
        <form className="hb-form-grid" onSubmit={handleAddSubmit}>
          {formError && <div className="hb-alert hb-alert--error">{formError}</div>}

          {role !== 'patient' && (
            <div className="hb-modal-field">
              <label htmlFor="add-pat">Patient</label>
              <select
                id="add-pat"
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
            <label htmlFor="add-doc">Clinician</label>
            <select
              id="add-doc"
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
              <label htmlFor="add-date">Date</label>
              <select
                id="add-date"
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
              <label htmlFor="add-slot">Time Slot</label>
              <select
                id="add-slot"
                value={bookSlot}
                onChange={(e) => setBookSlot(e.target.value as TimeSlot)}
              >
                {CLINIC_TIME_SLOTS.map((s) => {
                  const taken = isSlotTaken(doctorId, bookDate, s);
                  return (
                    <option key={s} value={s} disabled={taken}>
                      {s} {taken ? '(Occupied)' : ''}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          <div className="hb-modal-field">
            <label htmlFor="add-type">Visit Type</label>
            <select
              id="add-type"
              value={visitType}
              onChange={(e) => setVisitType(e.target.value)}
            >
              <option>General Consultation</option>
              <option>Routine Heart Checkup</option>
              <option>Follow-up Review</option>
              <option>Specialist Referral Request</option>
            </select>
          </div>

          <button
            type="submit"
            className="mc2-btn-black"
            style={{ width: '100%', justifyContent: 'center' }}
          >
            Add to Calendar
          </button>
        </form>
      </ModalDialog>
    </div>
  );
}
