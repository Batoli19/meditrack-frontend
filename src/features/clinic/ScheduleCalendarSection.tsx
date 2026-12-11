import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type FormEvent,
} from 'react';
import {
  Check,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Inbox,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Trash2,
  X,
  Users,
} from 'lucide-react';
import { ClinicalAvatar } from '../../components/ClinicalAvatar';
import { ModalDialog } from '../../components/ModalDialog';
import type { UserRole } from '../auth/authTypes';
import {
  ACTIVE_WEEK_DATES,
  CLINICS,
  CLINIC_TIME_SLOTS,
  TODAY_ISO,
  useClinicStore,
  type AppointmentStatus,
  type ClinicAppointment,
  type TimeSlot,
} from './clinicStore';
import { calendarDays, dateKey, shiftMonth, weekDates } from './calendarDates';
import { ContactReviewDialog, type ContactDraft } from './ContactReviewDialog';
import { PatientDirectoryDialog } from './PatientDirectoryDialog';

function displayDate(
  date: string,
  options: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  },
) {
  return new Intl.DateTimeFormat('en-GB', options).format(
    new Date(`${date}T12:00:00`),
  );
}

const GRID_HOURS: Array<{
  hourLabel: string;
  primarySlot: TimeSlot;
  slots: TimeSlot[];
  showNowLine?: boolean;
}> = [
  {
    hourLabel: '9:00',
    primarySlot: '09:00 AM',
    slots: ['09:00 AM', '09:30 AM'],
  },
  {
    hourLabel: '10:00',
    primarySlot: '10:00 AM',
    slots: ['10:00 AM', '10:30 AM'],
  },
  {
    hourLabel: '11:00',
    primarySlot: '11:00 AM',
    slots: ['11:00 AM', '11:30 AM'],
    showNowLine: true,
  },
  { hourLabel: '12:00', primarySlot: '12:00 PM', slots: ['12:00 PM'] },
  { hourLabel: '13:00', primarySlot: '01:00 PM', slots: ['01:00 PM'] },
  {
    hourLabel: '14:00',
    primarySlot: '02:00 PM',
    slots: ['02:00 PM', '02:30 PM'],
  },
  {
    hourLabel: '15:00',
    primarySlot: '03:00 PM',
    slots: ['03:00 PM', '03:30 PM'],
  },
];

function short24h(slot: TimeSlot): string {
  const map: Record<TimeSlot, string> = {
    '09:00 AM': '9:00',
    '09:30 AM': '9:30',
    '10:00 AM': '10:00',
    '10:30 AM': '10:30',
    '11:00 AM': '11:00',
    '11:30 AM': '11:30',
    '12:00 PM': '12:00',
    '01:00 PM': '13:00',
    '02:00 PM': '14:00',
    '02:30 PM': '14:30',
    '03:00 PM': '15:00',
    '03:30 PM': '15:30',
  };
  return map[slot] ?? slot;
}

function pastelToneFor(status: AppointmentStatus): string {
  switch (status) {
    case 'Completed':
      return 'is-mint is-completed';
    case 'Checked In':
      return 'is-mint is-checked-in';
    case 'Pending':
      return 'is-lavender is-pending';
    case 'Cancelled':
      return 'is-blush is-cancelled';
    default:
      return 'is-indigo is-scheduled';
  }
}

interface GenieOrigin {
  dx: number;
  dy: number;
}

interface ScheduleCalendarSectionProps {
  role: UserRole;
  defaultAxis?: 'doctors' | 'weekdays' | 'month';
  searchQuery?: string;
  showRequestDrawer?: boolean;
  embedded?: boolean;
}

export function ScheduleCalendarSection({
  role,
  defaultAxis = 'weekdays',
  searchQuery = '',
  embedded = false,
}: ScheduleCalendarSectionProps) {
  const isReception = role === 'reception';
  const today = isReception ? dateKey(new Date()) : TODAY_ISO;
  const {
    doctors,
    patients,
    appointments,
    isSlotTaken,
    bookAppointment,
    rescheduleAppointment,
    removeAppointment,
    updateAppointmentStatus,
    approveRequest,
    saveClinicalNote,
    logReminder,
    registerQuickPatient,
  } = useClinicStore();

  const [axisMode, setAxisMode] = useState<'doctors' | 'weekdays' | 'month'>(
    defaultAxis,
  );
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [doctorFilter, setDoctorFilter] = useState('all');
  const [clinicFilter, setClinicFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editingAppointment, setEditingAppointment] = useState(false);
  const [moveDate, setMoveDate] = useState(today);
  const [moveSlot, setMoveSlot] = useState<TimeSlot>('09:00 AM');
  const [detailError, setDetailError] = useState<string | null>(null);
  const [contactDraft, setContactDraft] = useState<ContactDraft | null>(null);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [declineTarget, setDeclineTarget] = useState<ClinicAppointment | null>(
    null,
  );
  const [declineReason, setDeclineReason] = useState('');

  // Drag & Drop State (with ref fallback so drops never fail across browsers)
  const dragAptIdRef = useRef<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  // Clean Focus / Reminder Modal State
  const [selectedApt, setSelectedApt] = useState<ClinicAppointment | null>(
    null,
  );
  const [genieClosing, setGenieClosing] = useState(false);
  const [genieOrigin, setGenieOrigin] = useState<GenieOrigin>({
    dx: 0,
    dy: -120,
  });
  const [noteDraft, setNoteDraft] = useState('');
  const [sentReminders, setSentReminders] = useState<Record<string, string[]>>(
    {},
  );

  // Pending Requests Pop-Up Modal (replaces crowded right column!)
  const [requestsOpen, setRequestsOpen] = useState(false);
  const [assignMap, setAssignMap] = useState<Record<string, string>>({});

  // Clean Centered 2-Column Create Appointment Modal (exact Image 4)
  const [addOpen, setAddOpen] = useState(false);
  const [patientSearch, setPatientSearch] = useState('');
  const [newPatientMode, setNewPatientMode] = useState(false);
  const [newPatName, setNewPatName] = useState('');
  const [newPatPhone, setNewPatPhone] = useState('');
  const [newPatDob, setNewPatDob] = useState('1994-05-12');
  const [newPatId, setNewPatId] = useState('');
  const [newPatError, setNewPatError] = useState<string | null>(null);
  const [patientId, setPatientId] = useState(patients[0]?.id ?? 'PT-2026-001');
  const [doctorId, setDoctorId] = useState(doctors[0]?.id ?? 'doc-dube');
  const [clinicName, setClinicName] = useState<string>(CLINICS[0]);
  const [bookingChannel, setBookingChannel] = useState<
    'Phone' | 'Walk-in' | 'Online'
  >('Phone');
  const [bookDate, setBookDate] = useState(today);
  const [bookSlot, setBookSlot] = useState<TimeSlot>('10:00 AM');
  const [visitType, setVisitType] = useState('General Consultation');
  const [reminderPref, setReminderPref] = useState<'SMS' | 'Email'>('SMS');
  const [formError, setFormError] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    type: 'info' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!isReception || !toast || toast.type === 'error') return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [isReception, toast]);

  useEffect(() => {
    if (!selectedApt || isReception) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeGenieModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedApt]);

  const visibleAppointments = appointments.filter((a) => {
    if (doctorFilter !== 'all' && a.doctorId !== doctorFilter) return false;
    if (clinicFilter !== 'all' && (a.clinicName ?? CLINICS[0]) !== clinicFilter)
      return false;
    if (statusFilter !== 'all' && a.status !== statusFilter) return false;
    if (role === 'patient' && a.patientId !== 'PT-2026-001') return false;
    if (role === 'clinician' && a.doctorId !== 'doc-dube') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const doc = doctors.find((d) => d.id === a.doctorId);
      const hit =
        a.patientName.toLowerCase().includes(q) ||
        a.visitType.toLowerCase().includes(q) ||
        (doc?.name.toLowerCase().includes(q) ?? false);
      if (!hit) return false;
    }
    return true;
  });

  const pendingQueue = appointments.filter((a) => a.status === 'Pending');
  const calendarDoctors = doctors.filter(
    (doctor) => doctorFilter === 'all' || doctor.id === doctorFilter,
  );
  const calendarWeek = isReception
    ? weekDates(selectedDate).map((iso) => ({
        iso,
        short: displayDate(iso, { weekday: 'short' }),
        label: displayDate(iso),
        dayNum: Number(iso.slice(-2)),
        isToday: iso === today,
      }))
    : ACTIVE_WEEK_DATES;
  const monthStart = new Date(`${shiftMonth(selectedDate, 0)}T12:00:00`);
  const monthOffset = (monthStart.getDay() + 6) % 7;
  const monthCells = calendarDays(selectedDate).map((_, index) => {
    const date = new Date(monthStart);
    date.setDate(index - monthOffset + 1);
    return dateKey(date);
  });
  const gridColumns =
    axisMode === 'weekdays'
      ? `60px repeat(${calendarWeek.length}, minmax(${isReception ? 190 : 156}px, 1fr))`
      : `60px repeat(${calendarDoctors.length}, minmax(${isReception ? 230 : 175}px, 1fr))`;

  function navigateCalendar(direction: number) {
    if (axisMode === 'month') {
      setSelectedDate(shiftMonth(selectedDate, direction));
    } else {
      const next = new Date(`${selectedDate}T12:00:00`);
      next.setDate(
        next.getDate() + direction * (axisMode === 'weekdays' ? 7 : 1),
      );
      setSelectedDate(dateKey(next));
    }
  }

  function openAptFromCard(apt: ClinicAppointment, el: HTMLElement | null) {
    setEditingAppointment(false);
    setMoveDate(apt.date);
    setMoveSlot(apt.timeSlot);
    setDetailError(null);
    if (el) {
      const rect = el.getBoundingClientRect();
      setGenieOrigin({
        dx: Math.round(rect.left + rect.width / 2 - window.innerWidth / 2),
        dy: Math.round(rect.top + rect.height / 2 - window.innerHeight / 2),
      });
    }
    setGenieClosing(false);
    setSelectedApt(apt);
    setNoteDraft(apt.clinicalDiagnosis ?? '');
  }

  function closeGenieModal() {
    if (isReception) {
      setSelectedApt(null);
      return;
    }
    setGenieClosing(true);
    window.setTimeout(() => {
      setSelectedApt(null);
      setGenieClosing(false);
    }, 220);
  }

  function handleSendReminder(channel: 'SMS' | 'Call' | 'Email') {
    if (!selectedApt) return;
    if (isReception) {
      setContactDraft({ channel, appointment: selectedApt });
      return;
    }
    logReminder(selectedApt.id, channel);
    setSentReminders((prev) => {
      const list = prev[selectedApt.id] ?? [];
      if (list.includes(channel)) return prev;
      return { ...prev, [selectedApt.id]: [...list, channel] };
    });
    setToast({
      type: 'info',
      text: isReception
        ? `${channel} logged for ${selectedApt.patientName}.`
        : `${channel} sent to ${selectedApt.patientName} and logged in outreach.`,
    });
  }

  function openAddForSlot(
    prefillDoctorId: string,
    prefillDate: string,
    prefillSlot: TimeSlot,
  ) {
    if (role === 'manager') return;
    setDoctorId(prefillDoctorId);
    setBookDate(prefillDate);
    setBookSlot(
      isReception && isSlotTaken(prefillDoctorId, prefillDate, prefillSlot)
        ? (CLINIC_TIME_SLOTS.find(
            (slot) => !isSlotTaken(prefillDoctorId, prefillDate, slot),
          ) ?? prefillSlot)
        : prefillSlot,
    );
    if (clinicFilter !== 'all') setClinicName(clinicFilter);
    setFormError(null);
    setNewPatientMode(false);
    setAddOpen(true);
  }

  function handleDragStart(e: DragEvent<HTMLDivElement>, aptId: string) {
    dragAptIdRef.current = aptId;
    setDraggingId(aptId);
    e.dataTransfer.setData('application/x-meditrack-apt', aptId);
    e.dataTransfer.setData('text/plain', aptId);
    e.dataTransfer.effectAllowed = 'move';
  }

  function handleCellDragOver(e: DragEvent<HTMLDivElement>, cellKey: string) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverKey !== cellKey) setDragOverKey(cellKey);
  }

  function handleCellDragLeave(e: DragEvent<HTMLDivElement>, cellKey: string) {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setDragOverKey((prev) => (prev === cellKey ? null : prev));
    }
  }

  function handleCellDrop(
    e: DragEvent<HTMLDivElement>,
    target: { doctorId?: string; date?: string; timeSlot: TimeSlot },
  ) {
    e.preventDefault();
    e.stopPropagation();
    const aptId =
      e.dataTransfer.getData('application/x-meditrack-apt') ||
      e.dataTransfer.getData('text/plain') ||
      dragAptIdRef.current ||
      draggingId;
    dragAptIdRef.current = null;
    setDraggingId(null);
    setDragOverKey(null);
    if (!aptId) return;
    const res = rescheduleAppointment(aptId, target);
    if (!res.ok) {
      setToast({ type: 'error', text: res.error ?? 'Slot already occupied.' });
      return;
    }
    const dayLabel = target.date
      ? (ACTIVE_WEEK_DATES.find((d) => d.iso === target.date)?.label ??
        target.date)
      : '';
    setToast({
      type: 'info',
      text: `Rescheduled appointment to ${dayLabel ? `${dayLabel} · ` : ''}${target.timeSlot}.`,
    });
  }

  async function handleAddSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const res = await bookAppointment({
      patientId,
      doctorId,
      clinicName,
      bookingChannel,
      date: bookDate,
      timeSlot: bookSlot,
      visitType,
      reminderChannel: reminderPref,
      requireApproval: role === 'patient',
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Slot unavailable.');
      return;
    }
    setAddOpen(false);
    setToast({
      type: 'info',
      text: `Booked ${visitType} on ${bookDate} at ${bookSlot}.`,
    });
  }

  function handleQuickRegisterPatient() {
    setNewPatError(null);
    if (!newPatName.trim() || !newPatPhone.trim()) {
      setNewPatError('Enter full name and phone number first.');
      return;
    }
    const res = registerQuickPatient({
      fullName: newPatName,
      phone: newPatPhone,
      dateOfBirth: newPatDob,
      nationalId: newPatId,
    });
    if (!res.ok) {
      setNewPatError(res.error ?? 'Duplicate patient detected.');
      return;
    }
    if (res.patient) {
      setPatientId(res.patient.id);
      setPatientSearch(res.patient.fullName);
    }
    setNewPatientMode(false);
    setNewPatName('');
    setNewPatPhone('');
    setNewPatId('');
  }

  function renderEventCard(apt: ClinicAppointment) {
    const tone = pastelToneFor(apt.status);
    const doc = doctors.find((d) => d.id === apt.doctorId);
    return (
      <div
        key={apt.id}
        draggable={!embedded && axisMode !== 'month'}
        onDragStart={(e) => handleDragStart(e, apt.id)}
        onDragEnd={() => {
          dragAptIdRef.current = null;
          setDraggingId(null);
          setDragOverKey(null);
        }}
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
        className={`cal-ev ${tone} ${draggingId === apt.id ? 'is-dragging' : ''}`}
        aria-label={`${apt.patientName}, ${apt.timeSlot}, ${apt.status}`}
      >
        <div className="cal-ev__summary">
          <div className="cal-ev__lines">
            <strong>{apt.patientName}</strong>
            <span>
              {isReception
                ? `${short24h(apt.timeSlot)} · ${apt.visitType}`
                : `${apt.visitType} · ${short24h(apt.timeSlot)}`}
            </span>
          </div>
          {!embedded && (
            <GripVertical
              size={13}
              className="cal-ev__grip"
              aria-hidden="true"
            />
          )}
        </div>

        {/* Smooth Hover Reveal Drawer (Exact Maya Chen Hover Card Reference) */}
        <div className="cal-ev__reveal">
          <div className="cal-ev__reveal-inner">
            <div className="cal-ev__docrow">
              <ClinicalAvatar
                portrait={doc?.portrait}
                initials={doc?.initials ?? 'DR'}
                name={doc?.name}
                size={20}
              />
              <span>{doc?.name ?? apt.department}</span>
            </div>
            <div className="cal-ev__reveal-foot">
              <span className="cal-ev__status-pill">
                {apt.status} · {apt.roomCode}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const matchedPatients = patients.filter((p) => {
    if (!patientSearch.trim()) return true;
    const q = patientSearch.toLowerCase();
    return (
      p.fullName.toLowerCase().includes(q) ||
      p.phone.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q)
    );
  });

  const activeDoc = selectedApt
    ? doctors.find((d) => d.id === selectedApt.doctorId)
    : undefined;
  const activeReminders = selectedApt
    ? (sentReminders[selectedApt.id] ?? [])
    : [];

  return (
    <div className="cal-shell">
      {isReception ? (
        <div className="reception-calendar-toolbar">
          <div className="cal-header">
            <h1 className="cal-title">Calendar</h1>
            <div className="cal-header-actions">
              <button
                type="button"
                className="cal-btn-outline"
                onClick={() => setDirectoryOpen(true)}
              >
                <Users size={16} /> Patients
              </button>
              <button
                type="button"
                className="cal-btn-outline"
                onClick={() => setRequestsOpen(true)}
              >
                <Inbox size={16} /> Requests{' '}
                <span className="reception-count">{pendingQueue.length}</span>
              </button>
              <button
                type="button"
                className="cal-btn-dark"
                onClick={() =>
                  openAddForSlot(
                    doctorFilter === 'all' ? doctors[0].id : doctorFilter,
                    selectedDate,
                    '09:00 AM',
                  )
                }
              >
                <Plus size={16} /> New appointment
              </button>
            </div>
          </div>
          <div className="reception-calendar-navigation">
            <div className="reception-date-controls">
              <div className="cal-today-pill">
                <button
                  type="button"
                  aria-label="Previous period"
                  onClick={() => navigateCalendar(-1)}
                >
                  <ChevronLeft size={17} />
                </button>
                <button type="button" onClick={() => setSelectedDate(today)}>
                  Today
                </button>
                <button
                  type="button"
                  aria-label="Next period"
                  onClick={() => navigateCalendar(1)}
                >
                  <ChevronRight size={17} />
                </button>
              </div>
              <h2>
                {displayDate(
                  selectedDate,
                  axisMode === 'doctors'
                    ? { day: 'numeric', month: 'long', year: 'numeric' }
                    : { month: 'long', year: 'numeric' },
                )}
              </h2>
              <input
                type="date"
                aria-label="Calendar date"
                value={selectedDate}
                onChange={(event) => {
                  if (event.target.value) setSelectedDate(event.target.value);
                }}
              />
            </div>
            <div
              className="reception-view-tabs"
              role="group"
              aria-label="Calendar view"
            >
              {(
                [
                  { value: 'weekdays', label: 'Week' },
                  { value: 'month', label: 'Month' },
                ] as const
              ).map((view) => (
                <button
                  key={view.value}
                  type="button"
                  aria-pressed={axisMode === view.value}
                  className={axisMode === view.value ? 'is-active' : ''}
                  onClick={() => setAxisMode(view.value)}
                >
                  {view.label}
                </button>
              ))}
            </div>
          </div>
          <div className="reception-calendar-filters">
            <select
              aria-label="Filter by clinician"
              value={doctorFilter}
              onChange={(event) => setDoctorFilter(event.target.value)}
            >
              <option value="all">All clinicians</option>
              {doctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  {doctor.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by clinic"
              value={clinicFilter}
              onChange={(event) => setClinicFilter(event.target.value)}
            >
              <option value="all">All clinics</option>
              {CLINICS.map((clinic) => (
                <option key={clinic}>{clinic}</option>
              ))}
            </select>
            <div
              className="reception-status-filters"
              role="group"
              aria-label="Appointment status"
            >
              <button
                type="button"
                aria-pressed={statusFilter === 'all'}
                onClick={() => setStatusFilter('all')}
              >
                All
              </button>
              {(
                [
                  'Scheduled',
                  'Pending',
                  'Checked In',
                  'Completed',
                  'Cancelled',
                ] as const
              ).map((status) => (
                <button
                  key={status}
                  type="button"
                  className={pastelToneFor(status)}
                  aria-pressed={statusFilter === status}
                  onClick={() => setStatusFilter(status)}
                >
                  <span aria-hidden="true" />
                  {status}
                </button>
              ))}
            </div>
            {(doctorFilter !== 'all' ||
              clinicFilter !== 'all' ||
              statusFilter !== 'all') && (
              <button
                type="button"
                className="reception-clear-filters"
                onClick={() => {
                  setDoctorFilter('all');
                  setClinicFilter('all');
                  setStatusFilter('all');
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Top Header Row — Exact AI Manager Calendar & Booking */}
          <div className="cal-header">
            <h1 className="cal-title">
              {role === 'clinician' ? (
                <>
                  My Schedule <span>&amp; Visits</span>
                </>
              ) : (
                <>
                  Calendar <span>&amp; Booking</span>
                </>
              )}
            </h1>

            <div className="cal-header-actions">
              <button
                type="button"
                className="cal-btn-dark"
                onClick={() =>
                  openAddForSlot(doctors[0].id, selectedDate, '10:00 AM')
                }
              >
                <Plus size={14} />
                <span>New Appointment</span>
              </button>
            </div>
          </div>

          {/* Sub-Header Date & View Bar */}
          <div className="cal-subbar">
            <div className="cal-month-group">
              <strong>October 2026</strong>
              <span>Oct 19, 2026 – Oct 23, 2026</span>
            </div>

            <div className="cal-controls">
              <div className="cal-today-pill">
                <button
                  type="button"
                  aria-label="Previous day"
                  onClick={() => setSelectedDate('2026-10-20')}
                >
                  <ChevronLeft size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDate(TODAY_ISO)}
                >
                  Today
                </button>
                <button
                  type="button"
                  aria-label="Next day"
                  onClick={() => setSelectedDate('2026-10-22')}
                >
                  <ChevronRight size={13} />
                </button>
              </div>

              <select
                className="cal-view-select"
                aria-label="Calendar view mode"
                value={axisMode}
                onChange={(e) =>
                  setAxisMode(e.target.value as 'weekdays' | 'doctors')
                }
              >
                <option value="weekdays">Week View</option>
                <option value="doctors">Doctors Grid</option>
              </select>
            </div>
          </div>
        </>
      )}

      {toast && (
        <div
          className={`cal-toast ${toast.type === 'error' ? 'is-error' : ''}`}
        >
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)}>
            Dismiss
          </button>
        </div>
      )}

      {axisMode === 'month' ? (
        <div className="cal-board reception-month-board">
          <div className="reception-month-weekdays">
            {[
              'Monday',
              'Tuesday',
              'Wednesday',
              'Thursday',
              'Friday',
              'Saturday',
              'Sunday',
            ].map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
          <div
            className="reception-month-grid"
            style={
              { '--calendar-weeks': monthCells.length / 7 } as CSSProperties
            }
          >
            {monthCells.map((date) => {
              const dayAppointments = visibleAppointments
                .filter((appointment) => appointment.date === date)
                .sort(
                  (a, b) =>
                    CLINIC_TIME_SLOTS.indexOf(a.timeSlot) -
                    CLINIC_TIME_SLOTS.indexOf(b.timeSlot),
                );
              return (
                <div
                  key={date}
                  className={`reception-month-day ${date.slice(0, 7) !== selectedDate.slice(0, 7) ? 'is-outside' : ''} ${date === today ? 'is-today' : ''}`}
                >
                  <div className="reception-month-day-head">
                    <button
                      type="button"
                      aria-label={`View ${displayDate(date)}`}
                      onClick={() => {
                        setSelectedDate(date);
                        setAxisMode('weekdays');
                      }}
                    >
                      {Number(date.slice(-2))}
                    </button>
                    <button
                      type="button"
                      className="reception-day-add"
                      aria-label={`New appointment on ${displayDate(date)}`}
                      onClick={() =>
                        openAddForSlot(
                          doctorFilter === 'all' ? doctors[0].id : doctorFilter,
                          date,
                          '09:00 AM',
                        )
                      }
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  <div className="cal-ev-stack">
                    {dayAppointments.slice(0, 3).map(renderEventCard)}
                  </div>
                  {dayAppointments.length > 3 && (
                    <button
                      type="button"
                      className="reception-more"
                      onClick={() => {
                        setSelectedDate(date);
                        setAxisMode('weekdays');
                      }}
                    >
                      +{dayAppointments.length - 3} more
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          {/* Minimalist Clean Weekly Schedule Grid (Hover Reveal + Drag-and-Drop) */}
          <div className="cal-board">
            <div className="cal-board-inner">
              {/* Column Headers — MON 19 / TUE 20 / WED 21 (purple today) / THU 22 / FRI 23 */}
              <div
                className="cal-grid-head"
                style={{
                  gridTemplateColumns: gridColumns,
                }}
              >
                <div />
                {axisMode === 'weekdays'
                  ? calendarWeek.map((d) => (
                      <div
                        key={d.iso}
                        className={`cal-col-head is-daystack ${d.isToday ? 'is-today' : ''}`}
                      >
                        <span className="cal-col-day">
                          {d.short.toUpperCase()}
                        </span>
                        <strong className="cal-col-num">{d.dayNum}</strong>
                      </div>
                    ))
                  : calendarDoctors.map((doc) => (
                      <div key={doc.id} className="cal-col-head is-doc">
                        <div className="cal-doc-head-row">
                          <ClinicalAvatar
                            portrait={doc.portrait}
                            initials={doc.initials}
                            name={doc.name}
                            size={26}
                          />
                          <div>
                            <strong>{doc.name}</strong>
                            <span>{doc.department}</span>
                          </div>
                        </div>
                      </div>
                    ))}
              </div>

              {/* Time Rows */}
              <div className="cal-grid-body">
                {GRID_HOURS.map((row) => (
                  <div
                    key={row.hourLabel}
                    className="cal-row"
                    style={{
                      gridTemplateColumns: gridColumns,
                    }}
                  >
                    <div className="cal-time-cell">
                      <span>{row.hourLabel}</span>
                    </div>

                    {axisMode === 'weekdays'
                      ? calendarWeek.map((d) => {
                          const cellKey = `${d.iso}-${row.hourLabel}`;
                          const cellApts = visibleAppointments.filter(
                            (a) =>
                              a.date === d.iso &&
                              row.slots.includes(a.timeSlot),
                          );
                          return (
                            <div
                              key={cellKey}
                              className={`cal-cell ${dragOverKey === cellKey ? 'is-over' : ''}`}
                              onDragEnter={(e) =>
                                handleCellDragOver(e, cellKey)
                              }
                              onDragOver={(e) => handleCellDragOver(e, cellKey)}
                              onDragLeave={(e) =>
                                handleCellDragLeave(e, cellKey)
                              }
                              onDrop={(e) =>
                                handleCellDrop(e, {
                                  date: d.iso,
                                  timeSlot: row.primarySlot,
                                })
                              }
                              onClick={() => {
                                if (cellApts.length === 0) {
                                  openAddForSlot(
                                    doctors[0].id,
                                    d.iso,
                                    row.primarySlot,
                                  );
                                }
                              }}
                            >
                              {!isReception && row.showNowLine && d.isToday && (
                                <div className="cal-red-now" aria-hidden="true">
                                  <span className="cal-red-dot" />
                                  <span className="cal-red-bar" />
                                </div>
                              )}

                              {cellApts.length > 0 ? (
                                <div className="cal-ev-stack">
                                  {cellApts.map((apt) => renderEventCard(apt))}
                                </div>
                              ) : (
                                <div
                                  className="cal-empty-add"
                                  aria-hidden="true"
                                >
                                  <Plus size={13} />
                                </div>
                              )}
                            </div>
                          );
                        })
                      : calendarDoctors.map((doc) => {
                          const cellKey = `${doc.id}-${row.hourLabel}`;
                          const cellApts = visibleAppointments.filter(
                            (a) =>
                              a.doctorId === doc.id &&
                              a.date === selectedDate &&
                              row.slots.includes(a.timeSlot),
                          );
                          return (
                            <div
                              key={cellKey}
                              className={`cal-cell ${dragOverKey === cellKey ? 'is-over' : ''}`}
                              onDragEnter={(e) =>
                                handleCellDragOver(e, cellKey)
                              }
                              onDragOver={(e) => handleCellDragOver(e, cellKey)}
                              onDragLeave={(e) =>
                                handleCellDragLeave(e, cellKey)
                              }
                              onDrop={(e) =>
                                handleCellDrop(e, {
                                  doctorId: doc.id,
                                  date: selectedDate,
                                  timeSlot: row.primarySlot,
                                })
                              }
                              onClick={() => {
                                if (cellApts.length === 0) {
                                  openAddForSlot(
                                    doc.id,
                                    selectedDate,
                                    row.primarySlot,
                                  );
                                }
                              }}
                            >
                              {cellApts.length > 0 ? (
                                <div className="cal-ev-stack">
                                  {cellApts.map((apt) => renderEventCard(apt))}
                                </div>
                              ) : (
                                <div
                                  className="cal-empty-add"
                                  aria-hidden="true"
                                >
                                  <Plus size={13} />
                                </div>
                              )}
                            </div>
                          );
                        })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Pending Requests Pop-Up Modal (Confirm Slot pop-up instead of crowded sidebar!) */}
      <ModalDialog
        open={requestsOpen}
        eyebrow={isReception ? undefined : 'PENDING REQUESTS'}
        title={`Requests (${pendingQueue.length})`}
        onClose={() => setRequestsOpen(false)}
        className={isReception ? 'reception-requests-dialog' : undefined}
        footer={isReception ? null : undefined}
      >
        {pendingQueue.length === 0 ? (
          <p className="mc2-empty">No pending requests</p>
        ) : (
          <div className="cal-req-modal-list">
            {pendingQueue.map((req) => {
              const chosenDoc = assignMap[req.id] ?? req.doctorId;
              return (
                <div key={req.id} className="cal-req-row">
                  <div className="cal-req-info">
                    <strong>{req.patientName}</strong>
                    <span>
                      {req.visitType} · {req.date} at {req.timeSlot}
                    </span>
                  </div>
                  <div className="cal-req-controls">
                    <select
                      aria-label={`Clinician for ${req.patientName}`}
                      value={chosenDoc}
                      onChange={(e) =>
                        setAssignMap((prev) => ({
                          ...prev,
                          [req.id]: e.target.value,
                        }))
                      }
                    >
                      {doctors.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="cal-btn-dark"
                      onClick={() => {
                        const res = approveRequest(req.id, chosenDoc);
                        if (!res.ok) {
                          setToast({
                            type: 'error',
                            text: res.error ?? 'Slot conflict.',
                          });
                        } else {
                          setToast({
                            type: 'info',
                            text: `Confirmed ${req.patientName} on ${req.date} at ${req.timeSlot}.`,
                          });
                        }
                      }}
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      className="cal-btn-outline"
                      onClick={() => {
                        if (isReception) {
                          setDeclineReason('');
                          setDeclineTarget(req);
                          return;
                        }
                        updateAppointmentStatus(
                          req.id,
                          'Cancelled',
                          'Declined',
                        );
                        setToast({
                          type: 'info',
                          text: `Declined ${req.patientName}.`,
                        });
                      }}
                    >
                      Decline
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ModalDialog>

      {isReception && directoryOpen && (
        <PatientDirectoryDialog
          onClose={() => setDirectoryOpen(false)}
          onBook={(id) => {
            setPatientId(id);
            setPatientSearch(
              patients.find((patient) => patient.id === id)?.fullName ?? '',
            );
            setDirectoryOpen(false);
            openAddForSlot(doctors[0].id, selectedDate, '09:00 AM');
          }}
        />
      )}
      {isReception && contactDraft && (
        <ContactReviewDialog
          draft={contactDraft}
          onClose={() => setContactDraft(null)}
          onSaved={(text) => {
            setSelectedApt(null);
            setToast({ type: 'info', text });
          }}
        />
      )}
      {isReception && (
        <ModalDialog
          open={Boolean(declineTarget)}
          title="Decline request"
          onClose={() => setDeclineTarget(null)}
          footer={null}
        >
          <form
            className="hb-form-grid"
            onSubmit={(event) => {
              event.preventDefault();
              if (!declineTarget || !declineReason.trim()) return;
              updateAppointmentStatus(
                declineTarget.id,
                'Cancelled',
                declineReason.trim(),
              );
              setDeclineTarget(null);
              setToast({ type: 'info', text: 'Request declined.' });
            }}
          >
            <strong>{declineTarget?.patientName}</strong>
            <label className="hb-modal-field">
              Reason
              <textarea
                required
                rows={3}
                value={declineReason}
                onChange={(event) => setDeclineReason(event.target.value)}
              />
            </label>
            <div className="reception-dialog-actions">
              <button
                type="button"
                className="cal-btn-outline"
                onClick={() => setDeclineTarget(null)}
              >
                Back
              </button>
              <button type="submit" className="cal-btn-dark">
                Decline request
              </button>
            </div>
          </form>
        </ModalDialog>
      )}

      {isReception && (
        <ModalDialog
          open={Boolean(selectedApt)}
          title={selectedApt?.patientName ?? 'Appointment'}
          className="reception-appointment-dialog"
          onClose={closeGenieModal}
          footer={null}
        >
          {selectedApt && (
            <>
              <div className="reception-appointment-person">
                <ClinicalAvatar
                  portrait={selectedApt.patientPortrait}
                  initials={selectedApt.patientInitials}
                  name={selectedApt.patientName}
                  size={58}
                />
                <div>
                  <strong>{selectedApt.visitType}</strong>
                  <span>{selectedApt.id}</span>
                </div>
                <span
                  className={`reception-status ${pastelToneFor(selectedApt.status)}`}
                >
                  {selectedApt.status}
                </span>
              </div>
              <dl className="reception-appointment-details">
                <div>
                  <dt>Date</dt>
                  <dd>{displayDate(selectedApt.date)}</dd>
                </div>
                <div>
                  <dt>Time</dt>
                  <dd>{selectedApt.timeSlot}</dd>
                </div>
                <div>
                  <dt>Clinician</dt>
                  <dd>{activeDoc?.name ?? 'Unassigned'}</dd>
                </div>
                <div>
                  <dt>Clinic</dt>
                  <dd>{selectedApt.clinicName ?? CLINICS[0]}</dd>
                </div>
                <div>
                  <dt>Room</dt>
                  <dd>{selectedApt.roomCode}</dd>
                </div>
                <div>
                  <dt>Channel</dt>
                  <dd>{selectedApt.bookingChannel ?? 'Online'}</dd>
                </div>
              </dl>
              {detailError && (
                <p className="reception-error" role="alert">
                  {detailError}
                </p>
              )}
              {editingAppointment ? (
                <form
                  className="reception-reschedule-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const result = rescheduleAppointment(selectedApt.id, {
                      date: moveDate,
                      timeSlot: moveSlot,
                    });
                    if (!result.ok) {
                      setDetailError(result.error ?? 'Time unavailable.');
                      return;
                    }
                    setSelectedDate(moveDate);
                    setSelectedApt(null);
                    setToast({
                      type: 'info',
                      text: 'Appointment rescheduled.',
                    });
                  }}
                >
                  <div className="hb-two-col">
                    <label className="hb-modal-field">
                      New date
                      <input
                        type="date"
                        required
                        autoFocus
                        value={moveDate}
                        onChange={(event) => setMoveDate(event.target.value)}
                      />
                    </label>
                    <label className="hb-modal-field">
                      New time
                      <select
                        value={moveSlot}
                        onChange={(event) =>
                          setMoveSlot(event.target.value as TimeSlot)
                        }
                      >
                        {CLINIC_TIME_SLOTS.map((slot) => (
                          <option
                            key={slot}
                            disabled={isSlotTaken(
                              selectedApt.doctorId,
                              moveDate,
                              slot,
                              selectedApt.id,
                            )}
                          >
                            {slot}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="reception-detail-actions">
                    <button
                      type="button"
                      className="cal-btn-outline"
                      onClick={() => setEditingAppointment(false)}
                    >
                      Back
                    </button>
                    <button type="submit" className="cal-btn-dark">
                      Save changes
                    </button>
                  </div>
                </form>
              ) : (
                <div className="reception-detail-actions">
                  {selectedApt.status === 'Pending' && (
                    <button
                      type="button"
                      className="cal-btn-dark"
                      onClick={() => {
                        const result = approveRequest(
                          selectedApt.id,
                          selectedApt.doctorId,
                        );
                        if (!result.ok) {
                          setDetailError(result.error ?? 'Time unavailable.');
                          return;
                        }
                        setSelectedApt(null);
                        setToast({
                          type: 'info',
                          text: 'Appointment confirmed.',
                        });
                      }}
                    >
                      <Check size={16} />
                      Confirm appointment
                    </button>
                  )}
                  {selectedApt.status === 'Scheduled' && (
                    <button
                      type="button"
                      className="cal-btn-dark"
                      onClick={() => {
                        updateAppointmentStatus(selectedApt.id, 'Checked In');
                        setSelectedApt(null);
                        setToast({ type: 'info', text: 'Patient checked in.' });
                      }}
                    >
                      <Check size={16} />
                      Check in
                    </button>
                  )}
                  {!['Cancelled', 'Completed'].includes(selectedApt.status) && (
                    <button
                      type="button"
                      className="cal-btn-outline"
                      onClick={() => setEditingAppointment(true)}
                    >
                      <CalendarClock size={16} />
                      Reschedule
                    </button>
                  )}
                </div>
              )}
              <div className="reception-contact-actions">
                <button
                  type="button"
                  onClick={() => handleSendReminder('Call')}
                >
                  <Phone size={16} />
                  Log call
                </button>
                <button type="button" onClick={() => handleSendReminder('SMS')}>
                  <MessageSquare size={16} />
                  SMS
                </button>
                <button
                  type="button"
                  onClick={() => handleSendReminder('Email')}
                >
                  <Mail size={16} />
                  Email
                </button>
              </div>
              <button
                type="button"
                className="reception-remove"
                onClick={() => {
                  removeAppointment(selectedApt.id);
                  setSelectedApt(null);
                }}
              >
                <Trash2 size={14} />
                Remove appointment
              </button>
            </>
          )}
        </ModalDialog>
      )}

      {/* Other role workspaces retain their existing appointment detail view. */}
      {selectedApt && !isReception && (
        <div
          className={`mc2-genie-backdrop ${genieClosing ? 'is-closing' : ''}`}
          onClick={closeGenieModal}
          role="dialog"
          aria-modal="true"
        >
          <div
            className={`mc2-genie-sheet ${genieClosing ? 'is-closing' : ''}`}
            style={
              {
                '--genie-dx': `${genieOrigin.dx}px`,
                '--genie-dy': `${genieOrigin.dy}px`,
              } as CSSProperties
            }
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mc2-genie-head">
              <div>
                <span className="mc2-genie-eyebrow">
                  {selectedApt.department} · {selectedApt.roomCode}
                </span>
                <h2>{selectedApt.patientName}</h2>
                <p>
                  {selectedApt.visitType} · {selectedApt.date} at{' '}
                  {selectedApt.timeSlot}
                </p>
              </div>
              <button
                type="button"
                className="mc2-genie-close"
                aria-label="Close"
                onClick={closeGenieModal}
              >
                <X size={16} />
              </button>
            </div>

            <div className="mc2-genie-meta">
              <div>
                <span>Clinician</span>
                <strong>{activeDoc?.name ?? 'Assigned Clinician'}</strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{selectedApt.status}</strong>
              </div>
              <div>
                <span>Clinic</span>
                <strong>{selectedApt.clinicName ?? CLINICS[0]}</strong>
              </div>
            </div>

            {/* Real-Time Reminders (logs directly to People Contacted & Emails Sent!) */}
            <div className="mc2-genie-reminders">
              <span className="mc2-genie-section-label">
                Send Patient Reminder (Real-Time)
              </span>
              <div className="mc2-reminder-grid">
                <button
                  type="button"
                  className={`mc2-rem-btn ${activeReminders.includes('SMS') ? 'is-sent' : ''}`}
                  onClick={() => handleSendReminder('SMS')}
                >
                  {activeReminders.includes('SMS') ? (
                    <Check size={15} />
                  ) : (
                    <MessageSquare size={15} />
                  )}
                  <span>
                    {activeReminders.includes('SMS') ? 'SMS Sent' : 'Send SMS'}
                  </span>
                </button>
                <button
                  type="button"
                  className={`mc2-rem-btn ${activeReminders.includes('Call') ? 'is-sent' : ''}`}
                  onClick={() => handleSendReminder('Call')}
                >
                  {activeReminders.includes('Call') ? (
                    <Check size={15} />
                  ) : (
                    <Phone size={15} />
                  )}
                  <span>
                    {activeReminders.includes('Call')
                      ? 'Called'
                      : 'Call Patient'}
                  </span>
                </button>
                <button
                  type="button"
                  className={`mc2-rem-btn ${activeReminders.includes('Email') ? 'is-sent' : ''}`}
                  onClick={() => handleSendReminder('Email')}
                >
                  {activeReminders.includes('Email') ? (
                    <Check size={15} />
                  ) : (
                    <Mail size={15} />
                  )}
                  <span>
                    {activeReminders.includes('Email')
                      ? 'Email Sent'
                      : 'Send Email'}
                  </span>
                </button>
              </div>
            </div>

            {role === 'clinician' && (
              <div className="mc2-genie-notes">
                <label htmlFor="genie-diag">Confidential Diagnosis Notes</label>
                <textarea
                  id="genie-diag"
                  rows={2}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Clinician-only medical notes..."
                />
                <button
                  type="button"
                  className="cal-btn-dark"
                  onClick={() => {
                    saveClinicalNote(selectedApt.id, noteDraft);
                    setToast({ type: 'info', text: 'Saved clinician note.' });
                  }}
                >
                  Save Note
                </button>
              </div>
            )}

            <div className="mc2-genie-foot">
              <div className="mc2-genie-foot__left">
                {selectedApt.status === 'Pending' && (
                  <button
                    type="button"
                    className="cal-btn-dark"
                    onClick={() => {
                      updateAppointmentStatus(selectedApt.id, 'Scheduled');
                      closeGenieModal();
                    }}
                  >
                    Confirm Slot
                  </button>
                )}
                {selectedApt.status === 'Scheduled' && (
                  <button
                    type="button"
                    className="cal-btn-dark"
                    onClick={() => {
                      updateAppointmentStatus(selectedApt.id, 'Checked In');
                      closeGenieModal();
                    }}
                  >
                    Check In
                  </button>
                )}
                <button
                  type="button"
                  className="hb-btn-danger-soft"
                  onClick={() => {
                    removeAppointment(selectedApt.id);
                    closeGenieModal();
                  }}
                >
                  <Trash2 size={13} /> Remove
                </button>
              </div>
              <button
                type="button"
                className="cal-btn-outline"
                onClick={closeGenieModal}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clean Centered 2-Column Create Appointment Modal (Exact Image 4) */}
      <ModalDialog
        open={addOpen}
        eyebrow={isReception ? undefined : 'CREATE APPOINTMENT'}
        title="New appointment"
        className={isReception ? 'reception-booking-dialog' : undefined}
        footer={isReception ? null : undefined}
        onClose={() => setAddOpen(false)}
      >
        <form className="hb-form-grid" onSubmit={handleAddSubmit}>
          {formError && (
            <div className="hb-alert hb-alert--error">{formError}</div>
          )}

          {role !== 'patient' && (
            <div className="hb-modal-field">
              <div className="mc2-modal-label-row">
                <label htmlFor="pat-search">Patient</label>
                <button
                  type="button"
                  className="mc2-link-btn"
                  onClick={() => setNewPatientMode((v) => !v)}
                >
                  {newPatientMode ? 'Existing patient' : '+ New patient'}
                </button>
              </div>
              {!newPatientMode ? (
                <>
                  <input
                    id="pat-search"
                    type="search"
                    placeholder="Search patient name, phone, or ID..."
                    value={patientSearch}
                    onChange={(e) => setPatientSearch(e.target.value)}
                  />
                  <div className="mc2-pat-matches">
                    {matchedPatients.slice(0, 4).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        className={`mc2-pat-chip ${patientId === p.id ? 'is-selected' : ''}`}
                        onClick={() => setPatientId(p.id)}
                      >
                        <strong>{p.fullName}</strong>
                        <span>{p.phone}</span>
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div className="mc2-new-pat-box">
                  {newPatError && (
                    <div className="hb-alert hb-alert--error">
                      {newPatError}
                    </div>
                  )}
                  <div className="hb-two-col">
                    <input
                      type="text"
                      placeholder="Full name"
                      value={newPatName}
                      onChange={(e) => setNewPatName(e.target.value)}
                    />
                    <input
                      type="tel"
                      placeholder="Phone"
                      value={newPatPhone}
                      onChange={(e) => setNewPatPhone(e.target.value)}
                    />
                  </div>
                  <div className="hb-two-col">
                    <input
                      type="date"
                      value={newPatDob}
                      onChange={(e) => setNewPatDob(e.target.value)}
                    />
                    <input
                      type="text"
                      placeholder="Omang / ID"
                      value={newPatId}
                      onChange={(e) => setNewPatId(e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className="cal-btn-dark"
                    onClick={handleQuickRegisterPatient}
                  >
                    Save Patient
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="hb-two-col">
            <div className="hb-modal-field">
              <label htmlFor="add-doc">Clinician</label>
              <select
                id="add-doc"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
              >
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="hb-modal-field">
              <label htmlFor="add-date">Date</label>
              {isReception ? (
                <input
                  id="add-date"
                  type="date"
                  value={bookDate}
                  required
                  onChange={(event) => setBookDate(event.target.value)}
                />
              ) : (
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
              )}
            </div>
          </div>

          <div className="hb-two-col">
            <div className="hb-modal-field">
              <label htmlFor="add-slot">Start Time</label>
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
          </div>

          <div className="hb-two-col">
            <div className="hb-modal-field">
              <label htmlFor="add-channel">Channel</label>
              <select
                id="add-channel"
                value={bookingChannel}
                onChange={(e) =>
                  setBookingChannel(
                    e.target.value as 'Phone' | 'Walk-in' | 'Online',
                  )
                }
              >
                <option value="Phone">Phone</option>
                <option value="Walk-in">Walk-in</option>
                <option value="Online">Online</option>
              </select>
            </div>
            <div className="hb-modal-field">
              <label htmlFor="add-clinic">Clinic</label>
              <select
                id="add-clinic"
                value={clinicName}
                onChange={(e) => setClinicName(e.target.value)}
              >
                {CLINICS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mc2-modal-footer">
            <button
              type="button"
              className="cal-btn-outline"
              onClick={() => setAddOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="cal-btn-dark">
              Create Appointment
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
