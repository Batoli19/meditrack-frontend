import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { calendarDays, dateKey, shiftMonth } from '../clinic/calendarDates';

interface AppointmentCalendarProps {
  value: string;
  minDate: string;
  onChange: (date: string) => void;
  label: string;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function AppointmentCalendar({
  value,
  minDate,
  onChange,
  label,
}: AppointmentCalendarProps) {
  const [month, setMonth] = useState(() => shiftMonth(value, 0));
  const [focusedDate, setFocusedDate] = useState(value);
  const gridRef = useRef<HTMLDivElement>(null);
  const focusPending = useRef(false);
  const headingId = useId();
  const days = calendarDays(month);
  const selectedInMonth = days.includes(value) && value >= minDate;
  const tabbableDate =
    days.includes(focusedDate) && focusedDate >= minDate
      ? focusedDate
      : selectedInMonth
        ? value
        : days.find((day) => day !== null && day >= minDate);

  useEffect(() => {
    setMonth(shiftMonth(value, 0));
    setFocusedDate(value);
  }, [value]);

  useEffect(() => {
    if (!focusPending.current) return;
    gridRef.current
      ?.querySelector<HTMLButtonElement>(`[data-date="${focusedDate}"]`)
      ?.focus();
    focusPending.current = false;
  }, [focusedDate, month]);

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, date: string) {
    const offsets: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    const offset = offsets[event.key];
    if (offset === undefined) return;
    event.preventDefault();
    const target = new Date(`${date}T12:00:00`);
    target.setDate(target.getDate() + offset);
    const nextDate = dateKey(target);
    if (nextDate < minDate) return;
    focusPending.current = true;
    setMonth(shiftMonth(nextDate, 0));
    setFocusedDate(nextDate);
  }

  return (
    <div className="patient-calendar">
      <div className="patient-calendar-heading">
        <h2 id={headingId} aria-live="polite">
          {new Intl.DateTimeFormat('en-GB', {
            month: 'long',
            year: 'numeric',
          }).format(new Date(`${month}T12:00:00`))}
        </h2>
        <div className="patient-calendar-controls">
          <button
            type="button"
            aria-label="Previous month"
            disabled={month <= shiftMonth(minDate, 0)}
            onClick={() => setMonth(shiftMonth(month, -1))}
          >
            <ChevronLeft size={17} />
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setMonth(shiftMonth(month, 1))}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>
      <div className="patient-calendar-weekdays" aria-hidden="true">
        {WEEKDAYS.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div
        ref={gridRef}
        className="patient-calendar-days"
        role="group"
        aria-label={label}
      >
        {days.map((day, index) =>
          day === null ? (
            <span key={`blank-${index}`} aria-hidden="true" />
          ) : (
            <button
              type="button"
              key={day}
              data-date={day}
              disabled={day < minDate}
              tabIndex={day === tabbableDate ? 0 : -1}
              className={day === value ? 'is-selected' : ''}
              aria-pressed={day === value}
              aria-current={day === minDate ? 'date' : undefined}
              aria-label={new Intl.DateTimeFormat('en-GB', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              }).format(new Date(`${day}T12:00:00`))}
              onClick={() => onChange(day)}
              onKeyDown={(event) => moveFocus(event, day)}
            >
              {Number(day.slice(-2))}
            </button>
          ),
        )}
      </div>
    </div>
  );
}
