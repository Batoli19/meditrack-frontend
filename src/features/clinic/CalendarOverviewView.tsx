import { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  List,
  Plus,
  Search,
} from 'lucide-react';
import { ClinicalAvatar } from '../../components/ClinicalAvatar';
import { ModalDialog } from '../../components/ModalDialog';
import type { UserRole } from '../auth/authTypes';
import {
  ALL_DEPARTMENTS,
  TODAY_ISO,
  useClinicStore,
  type Department,
} from './clinicStore';

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

interface CalendarCell {
  iso: string;
  day: number;
  inCurrentMonth: boolean;
  dayOfWeek: number;
}

function buildMonthGrid(year: number, monthIndex: number): CalendarCell[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startOffset = firstOfMonth.getDay(); // 0 = Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, monthIndex, 0).getDate();

  const cells: CalendarCell[] = [];

  for (let i = startOffset - 1; i >= 0; i--) {
    const day = daysInPrevMonth - i;
    const prevDate = new Date(year, monthIndex - 1, day);
    cells.push({
      iso: toIsoDate(prevDate.getFullYear(), prevDate.getMonth(), prevDate.getDate()),
      day,
      inCurrentMonth: false,
      dayOfWeek: prevDate.getDay(),
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, monthIndex, day);
    cells.push({
      iso: toIsoDate(year, monthIndex, day),
      day,
      inCurrentMonth: true,
      dayOfWeek: d.getDay(),
    });
  }

  while (cells.length % 7 !== 0 || cells.length < 35) {
    const nextIdx = cells.length - (startOffset + daysInMonth) + 1;
    const nextDate = new Date(year, monthIndex + 1, nextIdx);
    cells.push({
      iso: toIsoDate(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate()),
      day: nextDate.getDate(),
      inCurrentMonth: false,
      dayOfWeek: nextDate.getDay(),
    });
  }

  return cells;
}

export function CalendarOverviewView({ role }: { role: UserRole }) {
  const {
    doctors,
    appointments,
    openDoctorSchedule,
    startBookingFlow,
    updateAppointmentStatus,
  } = useClinicStore();

  const [viewYear, setViewYear] = useState(2026);
  const [viewMonth, setViewMonth] = useState(9); // 9 = October 2026
  const [displayMode, setDisplayMode] = useState<'calendar' | 'list'>('calendar');
  const [selectedDepartments, setSelectedDepartments] = useState<Department[]>(ALL_DEPARTMENTS);
  const [doctorQuery, setDoctorQuery] = useState('');
  const [selectedDoctorIds, setSelectedDoctorIds] = useState<string[]>(() =>
    doctors.map((d) => d.id),
  );
  const [inspectedDate, setInspectedDate] = useState<string | null>(null);

  const allDeptsChecked = selectedDepartments.length === ALL_DEPARTMENTS.length;

  function toggleAllDepartments() {
    setSelectedDepartments(allDeptsChecked ? [] : ALL_DEPARTMENTS);
  }

  function toggleDepartment(dept: Department) {
    setSelectedDepartments((prev) =>
      prev.includes(dept) ? prev.filter((d) => d !== dept) : [...prev, dept],
    );
  }

  function toggleDoctorFilter(docId: string) {
    setSelectedDoctorIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId],
    );
  }

  function stepMonth(delta: number) {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  }

  function jumpToToday() {
    setViewYear(2026);
    setViewMonth(9);
  }

  const sidebarDoctors = useMemo(() => {
    const q = doctorQuery.trim().toLowerCase();
    return doctors.filter(
      (d) =>
        selectedDepartments.includes(d.department) &&
        (!q || d.name.toLowerCase().includes(q) || d.specialty.toLowerCase().includes(q)),
    );
  }, [doctors, selectedDepartments, doctorQuery]);

  const filteredAppointments = useMemo(() => {
    return appointments.filter((apt) => {
      if (apt.status === 'Cancelled' || apt.isBlock) return false;
      if (!selectedDepartments.includes(apt.department)) return false;
      if (!selectedDoctorIds.includes(apt.doctorId)) return false;
      if (role === 'patient' && apt.patientId !== 'PT-2026-001') return false;
      return true;
    });
  }, [appointments, selectedDepartments, selectedDoctorIds, role]);

  const cells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  const inspectedDayAppointments = useMemo(() => {
    if (!inspectedDate) return [];
    return filteredAppointments.filter((a) => a.date === inspectedDate);
  }, [filteredAppointments, inspectedDate]);

  return (
    <div className="mc-calendar-layout">
      {/* Left Filter Sidebar matching Screenshot 3 */}
      <aside className="mc-card mc-filter-sidebar" aria-label="Schedule filters">
        <div className="mc-filter-group">
          <h2 className="mc-sidebar-heading">Filter by Department</h2>

          <div className="mc-check-list">
            <button
              type="button"
              className="mc-check-row"
              role="checkbox"
              aria-checked={allDeptsChecked}
              onClick={toggleAllDepartments}
            >
              <span className={`mc-checkbox ${allDeptsChecked ? 'is-checked' : ''}`}>
                {allDeptsChecked && <Check size={12} strokeWidth={3} />}
              </span>
              <span className="mc-check-row__label is-strong">All Departments</span>
            </button>

            {ALL_DEPARTMENTS.map((dept) => {
              const checked = selectedDepartments.includes(dept);
              return (
                <button
                  key={dept}
                  type="button"
                  className="mc-check-row"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggleDepartment(dept)}
                >
                  <span className={`mc-checkbox ${checked ? 'is-checked' : ''}`}>
                    {checked && <Check size={12} strokeWidth={3} />}
                  </span>
                  <span className="mc-check-row__label">{dept}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mc-divider" />

        <div className="mc-filter-group">
          <h2 className="mc-sidebar-heading">Doctors</h2>

          <div className="mc-search-pill">
            <Search size={14} className="mc-search-pill__icon" />
            <input
              type="search"
              placeholder="Search doctor..."
              aria-label="Search doctor"
              value={doctorQuery}
              onChange={(e) => setDoctorQuery(e.target.value)}
            />
          </div>

          <div className="mc-doctor-filter-list">
            {sidebarDoctors.map((doc) => {
              const checked = selectedDoctorIds.includes(doc.id);
              return (
                <div key={doc.id} className="mc-doc-filter-item">
                  <button
                    type="button"
                    className="mc-doc-filter-item__profile"
                    onClick={() => openDoctorSchedule(doc.id)}
                    title={`Open ${doc.name}'s weekly schedule`}
                  >
                    <ClinicalAvatar initials={doc.initials} tone={doc.tone} size={32} />
                    <div>
                      <strong>{doc.name}</strong>
                      <span>{doc.department}</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    className={`mc-checkbox ${checked ? 'is-checked' : ''}`}
                    role="checkbox"
                    aria-checked={checked}
                    aria-label={`Include ${doc.name}`}
                    onClick={() => toggleDoctorFilter(doc.id)}
                  >
                    {checked && <Check size={12} strokeWidth={3} />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Right Main Calendar / List Card matching Screenshot 3 */}
      <section className="mc-card mc-calendar-card" aria-labelledby="mc-month-heading">
        <div className="mc-calendar-toolbar">
          <div className="mc-calendar-toolbar__left">
            <h1 id="mc-month-heading" className="mc-month-title">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </h1>

            <div className="mc-month-stepper" role="group" aria-label="Calendar navigation">
              <button
                type="button"
                className="mc-stepper-btn"
                aria-label="Previous month"
                onClick={() => stepMonth(-1)}
              >
                <ChevronLeft size={15} />
              </button>
              <button type="button" className="mc-stepper-today" onClick={jumpToToday}>
                Today
              </button>
              <button
                type="button"
                className="mc-stepper-btn"
                aria-label="Next month"
                onClick={() => stepMonth(1)}
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>

          <div className="mc-calendar-toolbar__right">
            <button
              type="button"
              className="mc-btn-dark"
              onClick={() => startBookingFlow({ date: TODAY_ISO })}
            >
              <Plus size={15} />
              <span>Book Appointment</span>
            </button>

            <div className="mc-view-toggle" role="group" aria-label="Display mode">
              <button
                type="button"
                className={`mc-view-toggle__btn ${displayMode === 'list' ? 'is-active' : ''}`}
                onClick={() => setDisplayMode('list')}
              >
                <List size={14} />
                <span>List</span>
              </button>
              <button
                type="button"
                className={`mc-view-toggle__btn ${displayMode === 'calendar' ? 'is-active' : ''}`}
                onClick={() => setDisplayMode('calendar')}
              >
                <CalendarIcon size={14} />
                <span>Calendar</span>
              </button>
            </div>
          </div>
        </div>

        {displayMode === 'calendar' ? (
          <div className="mc-month-grid-wrap">
            <div className="mc-weekday-row">
              {WEEKDAYS.map((wd, idx) => (
                <div
                  key={wd}
                  className={`mc-weekday-cell ${idx === 5 && viewYear === 2026 && viewMonth === 9 ? 'is-today-col' : ''}`}
                >
                  {wd}
                </div>
              ))}
            </div>

            <div className="mc-month-cells">
              {cells.map((cell) => {
                const dayAppts = filteredAppointments.filter((a) => a.date === cell.iso);
                const pendingCount = dayAppts.filter((a) => a.status === 'Pending').length;
                const isToday = cell.iso === TODAY_ISO;
                const isWeekend = cell.dayOfWeek === 0 || cell.dayOfWeek === 6;

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    className={`mc-day-cell ${!cell.inCurrentMonth ? 'is-muted' : ''} ${
                      isToday ? 'is-today' : ''
                    }`}
                    onClick={() => setInspectedDate(cell.iso)}
                  >
                    <div className="mc-day-cell__top">
                      <span
                        className={`mc-day-num ${isWeekend && cell.inCurrentMonth ? 'is-weekend' : ''}`}
                      >
                        {cell.day}
                      </span>
                      {isToday && <span className="mc-today-dot" />}
                    </div>

                    <div className="mc-day-cell__badges">
                      {dayAppts.length > 0 && (
                        <span
                          className={`mc-appt-pill ${isToday ? 'mc-appt-pill--today' : ''}`}
                        >
                          {dayAppts.length} {dayAppts.length === 1 ? 'Appt' : 'Appts'}
                          {isToday ? ' Today' : ''}
                        </span>
                      )}
                      {pendingCount > 0 && (
                        <span className="mc-pending-pill">{pendingCount} Pending</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mc-table-wrap">
            <table className="mc-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Attending Doctor</th>
                  <th>Department</th>
                  <th>Date & Time</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredAppointments.map((apt) => {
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
                              Approve
                            </button>
                          )}
                          {apt.status === 'Confirmed' && role === 'reception' && (
                            <button
                              type="button"
                              className="mc-mini-btn"
                              onClick={() => updateAppointmentStatus(apt.id, 'Checked In')}
                            >
                              Check in
                            </button>
                          )}
                          <button
                            type="button"
                            className="mc-mini-btn mc-mini-btn--danger"
                            onClick={() => updateAppointmentStatus(apt.id, 'Cancelled')}
                          >
                            Cancel
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Day Drill-down Modal */}
      <ModalDialog
        open={Boolean(inspectedDate)}
        eyebrow="DAILY CLINIC SCHEDULE"
        title={`Appointments for ${inspectedDate ?? ''}`}
        onClose={() => setInspectedDate(null)}
      >
        {inspectedDayAppointments.length === 0 ? (
          <p>No active appointments match your current filters on this date.</p>
        ) : (
          <div className="mc-day-modal-list">
            {inspectedDayAppointments.map((apt) => {
              const doc = doctors.find((d) => d.id === apt.doctorId);
              return (
                <div key={apt.id} className="mc-day-modal-item">
                  <div>
                    <strong>
                      {apt.timeSlot} · {apt.patientName}
                    </strong>
                    <span>
                      {doc?.name} ({apt.department}) — {apt.visitType}
                    </span>
                  </div>
                  <div className="mc-row-actions">
                    <span
                      className={`mc-status-badge mc-status-badge--${apt.status
                        .toLowerCase()
                        .replace(/\s+/g, '-')}`}
                    >
                      {apt.status}
                    </span>
                    {apt.status === 'Pending' && role !== 'patient' && (
                      <button
                        type="button"
                        className="mc-mini-btn mc-mini-btn--approve"
                        onClick={() => updateAppointmentStatus(apt.id, 'Confirmed')}
                      >
                        Approve
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <button
          type="button"
          className="mc-btn-dark"
          style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
          onClick={() => {
            const targetDate = inspectedDate ?? TODAY_ISO;
            setInspectedDate(null);
            startBookingFlow({ date: targetDate });
          }}
        >
          <Plus size={15} />
          <span>Book New Appointment on {inspectedDate}</span>
        </button>
      </ModalDialog>
    </div>
  );
}
