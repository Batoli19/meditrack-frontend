import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Download,
  MoreHorizontal,
  Plus,
  Search,
} from 'lucide-react';
import { ClinicalAvatar } from '../../components/ClinicalAvatar';
import { ModalDialog } from '../../components/ModalDialog';
import type { UserRole } from '../auth/authTypes';
import {
  CLINIC_TIME_SLOTS,
  TODAY_ISO,
  useClinicStore,
  type ClinicAppointment,
  type DoctorProfile,
  type TimeSlot,
} from './clinicStore';

const WEEK_DAYS_HEADER = [
  { short: 'MON', dayNum: 19, iso: '2026-10-19' },
  { short: 'TUE', dayNum: 20, iso: '2026-10-20' },
  { short: 'WED', dayNum: 21, iso: '2026-10-21' },
  { short: 'THU', dayNum: 22, iso: '2026-10-22' },
  { short: 'FRI', dayNum: 23, iso: '2026-10-23' },
  { short: 'SAT', dayNum: 24, iso: '2026-10-24' },
  { short: 'SUN', dayNum: 25, iso: '2026-10-25' },
];

const HOURLY_ROWS: Array<{ label: string; slots: TimeSlot[] }> = [
  { label: '09:00 AM', slots: ['09:00 AM', '09:30 AM'] },
  { label: '10:00 AM', slots: ['10:00 AM', '10:30 AM'] },
  { label: '11:00 AM', slots: ['11:00 AM', '11:30 AM'] },
  { label: '01:00 PM', slots: ['01:00 PM', '01:30 PM'] },
  { label: '02:00 PM', slots: ['02:00 PM', '02:30 PM'] },
  { label: '03:00 PM', slots: ['03:00 PM', '03:30 PM'] },
];

const MINI_CAL_DAYS = [
  { d: 27, muted: true, iso: '2026-09-27' },
  { d: 28, muted: true, iso: '2026-09-28' },
  { d: 29, muted: true, iso: '2026-09-29' },
  { d: 30, muted: true, iso: '2026-09-30' },
  ...Array.from({ length: 31 }, (_, i) => ({
    d: i + 1,
    muted: false,
    iso: `2026-10-${String(i + 1).padStart(2, '0')}`,
  })),
];

export function DoctorsView({ role }: { role: UserRole }) {
  const {
    doctors,
    appointments,
    selectedDoctorId,
    openDoctorSchedule,
    closeDoctorSchedule,
    startBookingFlow,
    addScheduleBlock,
  } = useClinicStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedCardDayByDoc, setSelectedCardDayByDoc] = useState<Record<string, number>>({
    'doc-dube': 23,
  });

  // Weekly view state (Screenshot 2)
  const [granularity, setGranularity] = useState<'day' | 'week' | 'month'>('week');
  const [activeMiniIso, setActiveMiniIso] = useState(TODAY_ISO);
  const [inspectedApt, setInspectedApt] = useState<ClinicAppointment | null>(null);

  // Add Block / Schedule Modal
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [blockDoctorId, setBlockDoctorId] = useState(doctors[0]?.id ?? 'doc-dube');
  const [blockDate, setBlockDate] = useState(TODAY_ISO);
  const [blockSlot, setBlockSlot] = useState<TimeSlot>('11:30 AM');
  const [blockLabel, setBlockLabel] = useState('Clinic Leave / Rota Block');
  const [blockError, setBlockError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const selectedDoctor: DoctorProfile | undefined = doctors.find(
    (d) => d.id === selectedDoctorId,
  );

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return doctors;
    return doctors.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.specialty.toLowerCase().includes(q) ||
        d.department.toLowerCase().includes(q),
    );
  }, [doctors, searchQuery]);

  function openBlockModalFor(docId: string) {
    setBlockDoctorId(docId);
    setBlockError(null);
    setBlockModalOpen(true);
  }

  function handleBlockSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const res = addScheduleBlock({
      doctorId: blockDoctorId,
      date: blockDate,
      timeSlot: blockSlot,
      label: blockLabel,
    });
    if (!res.ok) {
      setBlockError(res.error ?? 'Slot unavailable.');
      return;
    }
    setBlockModalOpen(false);
    setBlockError(null);
  }

  function handleExportCsv(doc: DoctorProfile) {
    const docAppts = appointments.filter((a) => a.doctorId === doc.id && a.status !== 'Cancelled');
    setExportNotice(
      `Prepared schedule summary for ${doc.name} (${docAppts.length} scheduled items).`,
    );
  }

  /* =========================================================
     SCREEN C: Individual Doctor Schedule (Screenshot 2)
     ========================================================= */
  if (selectedDoctor) {
    const docAppts = appointments.filter(
      (a) => a.doctorId === selectedDoctor.id && a.status !== 'Cancelled',
    );
    const todayPatientsCount = docAppts.filter(
      (a) => a.date === TODAY_ISO && !a.isBlock,
    ).length;

    const displayedDays =
      granularity === 'day'
        ? WEEK_DAYS_HEADER.filter((d) => d.iso === activeMiniIso || (activeMiniIso < '2026-10-19' && d.iso === TODAY_ISO))
        : WEEK_DAYS_HEADER;

    return (
      <div>
        <div className="mc-page-top">
          <button
            type="button"
            className="mc-back-link"
            onClick={closeDoctorSchedule}
          >
            <ArrowLeft size={15} />
            <span>Back to Medical Staff</span>
          </button>

          <div className="mc-page-header">
            <div>
              <h1 className="mc-page-title">Doctor Schedule</h1>
              <p className="mc-page-subtitle">
                Manage daily appointments and availability for {selectedDoctor.name}.
              </p>
            </div>

            <div className="mc-header-btns">
              <button
                type="button"
                className="mc-btn-outline"
                onClick={() => handleExportCsv(selectedDoctor)}
              >
                <Download size={15} />
                <span>Export Schedule</span>
              </button>

              {role !== 'patient' ? (
                <button
                  type="button"
                  className="mc-btn-dark"
                  onClick={() => openBlockModalFor(selectedDoctor.id)}
                >
                  <Plus size={15} />
                  <span>Add Block/Leave</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="mc-btn-dark"
                  onClick={() =>
                    startBookingFlow({ doctorId: selectedDoctor.id, date: TODAY_ISO })
                  }
                >
                  <Plus size={15} />
                  <span>Book with Doctor</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {exportNotice && (
          <div className="mc-banner mc-banner--success" role="status">
            <span>{exportNotice}</span>
            <button
              type="button"
              className="mc-mini-btn"
              onClick={() => setExportNotice(null)}
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="mc-doc-schedule-layout">
          {/* Left Profile + Mini Calendar Column */}
          <div className="mc-doc-left-stack">
            <aside className="mc-card mc-doc-profile-card">
              <div className="mc-doc-profile-card__avatar">
                <ClinicalAvatar
                  initials={selectedDoctor.initials}
                  tone={selectedDoctor.tone}
                  size={74}
                />
              </div>
              <h2>{selectedDoctor.name}</h2>
              <p className="mc-doc-profile-card__spec">{selectedDoctor.specialty}</p>
              <span className="mc-duty-pill">{selectedDoctor.dutyStatus}</span>

              <div className="mc-doc-stats">
                <div>
                  <strong>{Math.max(todayPatientsCount, 4)}</strong>
                  <span>Patients Today</span>
                </div>
                <div>
                  <strong>{selectedDoctor.availableHoursLabel}</strong>
                  <span>Available</span>
                </div>
              </div>

              <button
                type="button"
                className="mc-btn-outline"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() =>
                  startBookingFlow({ doctorId: selectedDoctor.id, date: activeMiniIso })
                }
              >
                <CalendarIcon size={15} />
                <span>Book Appointment</span>
              </button>
            </aside>

            <aside className="mc-card mc-mini-cal-card" aria-label="October 2026 picker">
              <div className="mc-mini-cal-head">
                <strong>October 2026</strong>
                <div className="mc-doc-card__controls">
                  <button
                    type="button"
                    className="mc-circle-sm"
                    aria-label="Previous week"
                    onClick={() => setActiveMiniIso('2026-10-20')}
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <button
                    type="button"
                    className="mc-circle-sm"
                    aria-label="Next week"
                    onClick={() => setActiveMiniIso(TODAY_ISO)}
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>

              <div className="mc-mini-cal-grid">
                {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((w) => (
                  <span key={w} className="mc-mini-cal-wd">
                    {w}
                  </span>
                ))}
                {MINI_CAL_DAYS.map((cell) => (
                  <button
                    key={cell.iso}
                    type="button"
                    className={`mc-mini-cal-day ${cell.muted ? 'is-muted' : ''} ${
                      cell.iso === activeMiniIso ? 'is-selected' : ''
                    }`}
                    onClick={() => setActiveMiniIso(cell.iso)}
                  >
                    {cell.d}
                  </button>
                ))}
              </div>
            </aside>
          </div>

          {/* Right Weekly Time-Slot Grid */}
          <section className="mc-card mc-week-card" aria-label="Weekly schedule matrix">
            <div className="mc-week-toolbar">
              <span className="mc-range-pill">
                <CalendarIcon size={15} color="#16b364" />
                <span>Oct 19 - Oct 25, 2026</span>
              </span>

              <div className="mc-view-toggle" role="group" aria-label="Schedule range">
                {(['day', 'week', 'month'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    className={`mc-view-toggle__btn ${granularity === mode ? 'is-active' : ''}`}
                    onClick={() => setGranularity(mode)}
                  >
                    {mode[0].toUpperCase() + mode.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {granularity === 'month' ? (
              <div className="mc-table-wrap">
                <table className="mc-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Patient / Block</th>
                      <th>Visit Type</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {docAppts.map((a) => (
                      <tr key={a.id}>
                        <td>{a.date}</td>
                        <td>{a.timeSlot}</td>
                        <td>
                          <strong>{a.patientName}</strong>
                        </td>
                        <td>{a.visitType}</td>
                        <td>
                          <span
                            className={`mc-status-badge mc-status-badge--${a.status
                              .toLowerCase()
                              .replace(/\s+/g, '-')}`}
                          >
                            {a.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mc-week-table">
                <div
                  className="mc-week-head"
                  style={{
                    gridTemplateColumns: `78px repeat(${displayedDays.length}, minmax(0, 1fr))`,
                  }}
                >
                  <div />
                  {displayedDays.map((d) => (
                    <div
                      key={d.iso}
                      className={`mc-week-day-head ${d.iso === TODAY_ISO ? 'is-today' : ''}`}
                    >
                      <span>{d.short}</span>
                      <strong>{d.dayNum}</strong>
                    </div>
                  ))}
                </div>

                {HOURLY_ROWS.map((hourRow, rowIdx) => (
                  <div
                    key={hourRow.label}
                    className="mc-week-row"
                    style={{
                      gridTemplateColumns: `78px repeat(${displayedDays.length}, minmax(0, 1fr))`,
                    }}
                  >
                    <div className="mc-week-time">{hourRow.label}</div>

                    {rowIdx === 2 && (
                      <div className="mc-now-line" aria-hidden="true">
                        <span className="mc-now-badge">11:18</span>
                      </div>
                    )}

                    {displayedDays.map((d) => {
                      const cellEvents = docAppts.filter(
                        (a) => a.date === d.iso && hourRow.slots.includes(a.timeSlot),
                      );
                      return (
                        <div key={d.iso} className="mc-week-cell">
                          {cellEvents.map((ev) => (
                            <button
                              key={ev.id}
                              type="button"
                              className={`mc-event-chip mc-event-chip--${ev.colorTone}`}
                              onClick={() => setInspectedApt(ev)}
                            >
                              <strong>{ev.patientName}</strong>
                              <span>{ev.visitType}</span>
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Event Inspection Modal */}
        <ModalDialog
          open={Boolean(inspectedApt)}
          eyebrow="APPOINTMENT DETAILS"
          title={inspectedApt ? `${inspectedApt.patientName} · ${inspectedApt.timeSlot}` : ''}
          onClose={() => setInspectedApt(null)}
        >
          {inspectedApt && (
            <>
              <p>
                <strong>Date & Slot:</strong> {inspectedApt.date} ({inspectedApt.timeSlot} –{' '}
                {inspectedApt.endTimeLabel})
              </p>
              <p>
                <strong>Visit Type:</strong> {inspectedApt.visitType} ·{' '}
                <strong>Status:</strong> {inspectedApt.status}
              </p>
              <p>
                <strong>Reason:</strong> {inspectedApt.reason}
              </p>
              {role === 'clinician' && inspectedApt.clinicalNote && (
                <div className="auth-modal-note">
                  <strong>Authorised Clinical Note:</strong> {inspectedApt.clinicalNote}
                </div>
              )}
            </>
          )}
        </ModalDialog>

        {/* Add Block/Leave Modal */}
        <ModalDialog
          open={blockModalOpen}
          eyebrow="CLINICIAN ROTA MANAGEMENT"
          title="Add Schedule Block or Leave"
          onClose={() => setBlockModalOpen(false)}
        >
          <form onSubmit={handleBlockSubmit}>
            {blockError && <div className="mc-banner mc-banner--error">{blockError}</div>}
            <div className="mc-field">
              <label htmlFor="blk-date">Date</label>
              <select
                id="blk-date"
                value={blockDate}
                onChange={(e) => setBlockDate(e.target.value)}
              >
                {WEEK_DAYS_HEADER.map((d) => (
                  <option key={d.iso} value={d.iso}>
                    {d.short} Oct {d.dayNum}, 2026
                  </option>
                ))}
              </select>
            </div>

            <div className="mc-field">
              <label htmlFor="blk-slot">Time Slot</label>
              <select
                id="blk-slot"
                value={blockSlot}
                onChange={(e) => setBlockSlot(e.target.value as TimeSlot)}
              >
                {CLINIC_TIME_SLOTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="mc-field">
              <label htmlFor="blk-label">Block / Leave Title</label>
              <input
                id="blk-label"
                type="text"
                required
                value={blockLabel}
                onChange={(e) => setBlockLabel(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="mc-btn-dark"
              style={{ width: '100%', justifyContent: 'center' }}
            >
              Save Schedule Block
            </button>
          </form>
        </ModalDialog>
      </div>
    );
  }

  /* =========================================================
     SCREEN B: 3x3 Doctor's Schedule Cards Grid (Screenshot 1)
     ========================================================= */
  const baseStartDay = 19 + weekOffset * 7;
  const capsuleDays = Array.from({ length: 7 }, (_, idx) => {
    const raw = baseStartDay + idx;
    return ((raw - 1 + 31) % 31) + 1;
  });

  return (
    <div>
      <div className="mc-doctors-topbar">
        <div>
          <h1 className="mc-page-title">Doctor’s Schedule</h1>
          <p className="mc-page-subtitle">
            Select a date capsule to preview shift hours, or open any clinician’s full weekly rota.
          </p>
        </div>

        <div className="mc-header-btns">
          <div className="mc-doctors-search">
            <Search size={15} />
            <input
              type="search"
              placeholder="Search doctor or specialty..."
              aria-label="Search doctors"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {role !== 'patient' ? (
            <button
              type="button"
              className="mc-btn-outline"
              onClick={() => openBlockModalFor(doctors[0]?.id ?? 'doc-dube')}
            >
              <span>Add Schedule</span>
              <Plus size={15} />
            </button>
          ) : (
            <button
              type="button"
              className="mc-btn-dark"
              onClick={() => startBookingFlow({ date: TODAY_ISO })}
            >
              <Plus size={15} />
              <span>Book Appointment</span>
            </button>
          )}
        </div>
      </div>

      <div className="mc-doctors-grid">
        {filteredDoctors.map((doc) => {
          const selectedDay = selectedCardDayByDoc[doc.id] ?? null;
          const selectedIso = selectedDay
            ? `2026-10-${String(selectedDay).padStart(2, '0')}`
            : TODAY_ISO;

          return (
            <article key={doc.id} className="mc-card mc-doc-card">
              <div className="mc-doc-card__head">
                <span className="mc-doc-card__title">Schedule</span>
                <div className="mc-doc-card__controls">
                  <span className="mc-pill-tag">Oct</span>
                  <button
                    type="button"
                    className="mc-circle-sm"
                    aria-label="Previous days"
                    onClick={() => setWeekOffset((w) => w - 1)}
                  >
                    <ChevronLeft size={13} />
                  </button>
                  <button
                    type="button"
                    className="mc-circle-sm"
                    aria-label="Next days"
                    onClick={() => setWeekOffset((w) => w + 1)}
                  >
                    <ChevronRight size={13} />
                  </button>
                </div>
              </div>

              <div className="mc-day-capsules" role="group" aria-label={`${doc.name} dates`}>
                {capsuleDays.map((dayNum, idx) => {
                  const isSelected = selectedDay === dayNum;
                  const weekdayNum = ((idx + 1) % 7); // 1=Mon..6=Sat,0=Sun
                  const hasSlots = doc.activeDaysOfWeek.includes(weekdayNum);

                  return (
                    <button
                      key={dayNum}
                      type="button"
                      className={`mc-capsule ${hasSlots ? 'has-slots' : ''} ${
                        isSelected ? 'is-selected' : ''
                      }`}
                      onClick={() =>
                        setSelectedCardDayByDoc((prev) => ({
                          ...prev,
                          [doc.id]: prev[doc.id] === dayNum ? 0 : dayNum,
                        }))
                      }
                    >
                      <span className="mc-capsule__dot" />
                      <span className="mc-capsule__num">{dayNum}</span>
                    </button>
                  );
                })}
              </div>

              <div
                className={`mc-doc-card__body ${selectedDay ? 'is-highlighted' : ''}`}
              >
                <div className="mc-doc-card__person">
                  <div className="mc-doc-card__person-left">
                    <ClinicalAvatar initials={doc.initials} tone={doc.tone} size={38} />
                    <div>
                      <strong>{doc.name}</strong>
                      <span>{doc.specialty}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="mc-circle-sm"
                    aria-label={`Open ${doc.name} weekly schedule`}
                    title="Open full weekly schedule"
                    onClick={() => openDoctorSchedule(doc.id)}
                  >
                    <MoreHorizontal size={15} />
                  </button>
                </div>

                <div className="mc-doc-card__meta">
                  <CalendarIcon size={13} />
                  <span>
                    {selectedDay ? `${selectedDay} Oct 2026` : '23 Oct 2026'} · {doc.shiftWindow}
                  </span>
                </div>

                <div className="mc-doc-card__actions">
                  <span className="mc-chip-online">{doc.dutyStatus}</span>
                  <button
                    type="button"
                    className="mc-chip-action"
                    onClick={() => openDoctorSchedule(doc.id)}
                  >
                    View Rota
                  </button>
                  <button
                    type="button"
                    className="mc-chip-action"
                    onClick={() =>
                      startBookingFlow({ doctorId: doc.id, date: selectedIso })
                    }
                  >
                    Book Visit
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Add Schedule Block Modal from Grid Header */}
      <ModalDialog
        open={blockModalOpen}
        eyebrow="ADD DOCTOR SCHEDULE BLOCK"
        title="Schedule Shift Block or Leave"
        onClose={() => setBlockModalOpen(false)}
      >
        <form onSubmit={handleBlockSubmit}>
          {blockError && <div className="mc-banner mc-banner--error">{blockError}</div>}
          <div className="mc-field">
            <label htmlFor="grid-blk-doc">Attending Doctor</label>
            <select
              id="grid-blk-doc"
              value={blockDoctorId}
              onChange={(e) => setBlockDoctorId(e.target.value)}
            >
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.specialty})
                </option>
              ))}
            </select>
          </div>

          <div className="mc-grid-2">
            <div className="mc-field">
              <label htmlFor="grid-blk-date">Date</label>
              <select
                id="grid-blk-date"
                value={blockDate}
                onChange={(e) => setBlockDate(e.target.value)}
              >
                {WEEK_DAYS_HEADER.map((d) => (
                  <option key={d.iso} value={d.iso}>
                    {d.short} Oct {d.dayNum}, 2026
                  </option>
                ))}
              </select>
            </div>

            <div className="mc-field">
              <label htmlFor="grid-blk-slot">Time Slot</label>
              <select
                id="grid-blk-slot"
                value={blockSlot}
                onChange={(e) => setBlockSlot(e.target.value as TimeSlot)}
              >
                {CLINIC_TIME_SLOTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mc-field">
            <label htmlFor="grid-blk-label">Schedule Label</label>
            <input
              id="grid-blk-label"
              type="text"
              required
              value={blockLabel}
              onChange={(e) => setBlockLabel(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="mc-btn-dark"
            style={{ width: '100%', justifyContent: 'center' }}
          >
            Save to Doctor Rota
          </button>
        </form>
      </ModalDialog>
    </div>
  );
}
