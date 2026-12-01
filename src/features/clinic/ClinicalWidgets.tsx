import { useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, MoreVertical, TrendingUp } from 'lucide-react';
import type { ClinicAppointment } from './clinicStore';

/* =========================================================
   1. Right Lateral Panel: "Monthly Activity" (Matches Image 2!)
   ========================================================= */
const OCT_DAYS = [
  { num: 27, muted: true, iso: '2026-09-27' },
  { num: 28, muted: true, iso: '2026-09-28' },
  { num: 29, muted: true, iso: '2026-09-29' },
  { num: 30, muted: true, iso: '2026-09-30' },
  ...Array.from({ length: 31 }, (_, i) => ({
    num: i + 1,
    muted: false,
    iso: `2026-10-${String(i + 1).padStart(2, '0')}`,
  })),
];

interface MonthlyActivityPanelProps {
  selectedDate: string;
  onSelectDate: (iso: string) => void;
  appointments: ClinicAppointment[];
  stat1?: { label: string; value: string };
  stat2?: { label: string; value: string };
  stat3?: { label: string; value: string };
}

export function MonthlyActivityPanel({
  selectedDate,
  onSelectDate,
  appointments,
  stat1 = { label: 'Active Time', value: '5h 30m' },
  stat2 = { label: 'Booked Visits', value: '18 slots' },
  stat3 = { label: 'Busiest day', value: 'Wednesday' },
}: MonthlyActivityPanelProps) {
  const [monthOffset, setMonthOffset] = useState(0);
  const dayNum = Number(selectedDate.split('-')[2] || 21);
  const monthLabel = monthOffset === 0 ? `October ${dayNum}, 2026` : `November ${dayNum}, 2026`;

  const dayEvents = appointments
    .filter((a) => a.date === selectedDate && a.status !== 'Cancelled')
    .slice(0, 3);

  return (
    <aside className="hb-lateral-panel" aria-label="Monthly activity">
      <div className="hb-lateral-panel__head">
        <h3>Monthly Activity</h3>
        <div className="hb-lateral-legend">
          <span>
            <i className="hb-dot hb-dot--blue" />
            Appointment
          </span>
          <span>
            <i className="hb-dot hb-dot--coral" />
            Pending
          </span>
        </div>
      </div>

      <div className="hb-lateral-date-nav">
        <button
          type="button"
          className="hb-plain-icon-btn"
          aria-label="Previous month"
          onClick={() => setMonthOffset((m) => (m === 0 ? -1 : 0))}
        >
          <ChevronLeft size={16} />
        </button>
        <strong>{monthLabel}</strong>
        <button
          type="button"
          className="hb-plain-icon-btn"
          aria-label="Next month"
          onClick={() => setMonthOffset((m) => (m === 0 ? 1 : 0))}
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="hb-lateral-cal">
        {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((wd) => (
          <span key={wd} className="hb-lateral-cal__wd">
            {wd}
          </span>
        ))}
        {OCT_DAYS.map((d) => {
          const isSelected = d.iso === selectedDate;
          const hasAppt = appointments.some(
            (a) => a.date === d.iso && a.status !== 'Cancelled',
          );
          return (
            <button
              key={d.iso}
              type="button"
              disabled={d.muted}
              className={`hb-lateral-cal__day ${d.muted ? 'is-muted' : ''} ${
                isSelected ? 'is-selected' : ''
              } ${hasAppt && !isSelected ? 'has-appt' : ''}`}
              onClick={() => onSelectDate(d.iso)}
            >
              {d.num}
            </button>
          );
        })}
      </div>

      <div className="hb-lateral-stats">
        <div>
          <span>{stat1.label}</span>
          <strong>{stat1.value}</strong>
        </div>
        <div>
          <span>{stat2.label}</span>
          <strong>{stat2.value}</strong>
        </div>
        <div>
          <span>{stat3.label}</span>
          <strong>{stat3.value}</strong>
        </div>
      </div>

      <div className="hb-lateral-agenda">
        {dayEvents.length > 0 ? (
          dayEvents.map((ev) => (
            <div key={ev.id} className="hb-agenda-pill">
              <span
                className={`hb-agenda-ring ${
                  ev.status === 'Pending' ? 'hb-agenda-ring--coral' : 'hb-agenda-ring--blue'
                }`}
              />
              <strong className="hb-agenda-pill__title">
                {ev.visitType}: {ev.patientName}
              </strong>
              <span className="hb-agenda-pill__time">{ev.timeSlot}</span>
            </div>
          ))
        ) : (
          <div className="hb-agenda-pill">
            <span className="hb-agenda-ring hb-agenda-ring--blue" />
            <strong className="hb-agenda-pill__title">Open clinic slots available</strong>
            <span className="hb-agenda-pill__time">09:00 AM</span>
          </div>
        )}
      </div>
    </aside>
  );
}

/* =========================================================
   2. Top KPI Card (Matches Image 4!)
   ========================================================= */
interface KpiMetricCardProps {
  icon: React.ReactNode;
  title: string;
  value: string;
  trend: string;
  leftLabel: string;
  leftVal: string;
  rightLabel: string;
  rightVal: string;
}

export function KpiMetricCard({
  icon,
  title,
  value,
  trend,
  leftLabel,
  leftVal,
  rightLabel,
  rightVal,
}: KpiMetricCardProps) {
  return (
    <article className="hb-card hb-kpi-card">
      <div className="hb-kpi-card__top">
        <div className="hb-kpi-card__title-wrap">
          <span className="hb-kpi-card__icon">{icon}</span>
          <h3>{title}</h3>
        </div>
        <span className="hb-kpi-card__dots" aria-hidden="true">
          <MoreVertical size={15} />
        </span>
      </div>

      <div className="hb-kpi-card__main">
        <strong>{value}</strong>
        <span className="hb-trend-pill">
          <TrendingUp size={12} />
          <span>{trend}</span>
        </span>
      </div>

      <div className="hb-kpi-card__split">
        <span>
          {leftLabel} <b>{leftVal}</b>
        </span>
        <span>
          {rightLabel} <b>{rightVal}</b>
        </span>
      </div>
    </article>
  );
}

/* =========================================================
   3. 3-Tier Blue Analytics Bar Chart (Matches Image 4!)
   ========================================================= */
const WEEKLY_SERIES = [
  { day: 'Sun', base: 22, mid: 34, cap: 18 },
  { day: 'Mon', base: 22, mid: 30, cap: 14 },
  { day: 'Tue', base: 22, mid: 35, cap: 17 },
  { day: 'Wed', base: 22, mid: 46, cap: 20 },
  { day: 'Thu', base: 22, mid: 24, cap: 13 },
  { day: 'Fri', base: 20, mid: 36, cap: 18 },
  { day: 'Sat', base: 22, mid: 18, cap: 15 },
];

export function BlueAnalyticsChart({
  title = 'Analytics',
  headline = '48',
  delta = '+8.4% vs previous week',
}: {
  title?: string;
  headline?: string;
  delta?: string;
}) {
  return (
    <section className="hb-card hb-chart-card">
      <div className="hb-card-head">
        <div>
          <h3 className="hb-section-title">{title}</h3>
          <div className="hb-chart-kpi-row">
            <strong>{headline}</strong>
            <span className="hb-trend-pill">
              <TrendingUp size={12} />
              <span>{delta}</span>
            </span>
          </div>
        </div>

        <span className="hb-outline-pill">
          <Calendar size={13} />
          <span>Monthly</span>
        </span>
      </div>

      <div className="hb-bars-plot" role="img" aria-label="Weekly clinic appointment activity chart">
        <div className="hb-bars-yaxis" aria-hidden="true">
          <span>65</span>
          <span>45</span>
          <span>35</span>
          <span>25</span>
          <span>0</span>
        </div>

        <div className="hb-bars-columns">
          {WEEKLY_SERIES.map((col) => (
            <div key={col.day} className="hb-bar-group">
              <div className="hb-bar-stack">
                <span className="hb-bar-tier hb-bar-tier--cap" style={{ height: `${col.cap}%` }} />
                <span className="hb-bar-tier hb-bar-tier--mid" style={{ height: `${col.mid}%` }} />
                <span className="hb-bar-tier hb-bar-tier--base" style={{ height: `${col.base}%` }} />
              </div>
              <span className="hb-bar-day">{col.day}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* =========================================================
   4. Semi-Circular Blue Arc Gauge Card (Matches Image 4!)
   ========================================================= */
export function BlueSemiGaugeCard({
  title = 'Attendance & Mix',
  topMetric = '254',
  topUnit = 'Visits',
  leg1Label = 'Confirmed',
  leg1Val = '74%',
  leg2Label = 'Pending',
  leg2Val = '26%',
  centerTitle = 'Slot Utilisation',
  centerValue = '86%',
}: {
  title?: string;
  topMetric?: string;
  topUnit?: string;
  leg1Label?: string;
  leg1Val?: string;
  leg2Label?: string;
  leg2Val?: string;
  centerTitle?: string;
  centerValue?: string;
}) {
  return (
    <section className="hb-card hb-gauge-card">
      <div className="hb-card-head">
        <div>
          <h3 className="hb-section-title">{title}</h3>
          <div className="hb-gauge-kpi">
            <strong>{topMetric}</strong>
            <span>{topUnit}</span>
          </div>
        </div>
        <span className="hb-outline-pill">
          <Calendar size={13} />
          <span>Monthly</span>
        </span>
      </div>

      <div className="hb-gauge-legend">
        <span>
          <i className="hb-dot hb-dot--navy" />
          {leg1Label} <b>{leg1Val}</b>
        </span>
        <span>
          <i className="hb-dot hb-dot--cyan" />
          {leg2Label} <b>{leg2Val}</b>
        </span>
      </div>

      <div className="hb-gauge-svg-wrap">
        <svg viewBox="0 0 260 145" className="hb-gauge-svg" aria-hidden="true">
          <defs>
            <linearGradient id="hbCyanArc" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#bae6fd" />
              <stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>
            <linearGradient id="hbBlueArc" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#60a5fa" />
              <stop offset="100%" stopColor="#2563eb" />
            </linearGradient>
          </defs>
          <path
            d="M 24 132 A 106 106 0 0 1 236 132"
            fill="none"
            stroke="#e8f1fc"
            strokeWidth="28"
            strokeLinecap="round"
          />
          <path
            d="M 24 132 A 106 106 0 0 1 138 26"
            fill="none"
            stroke="url(#hbCyanArc)"
            strokeWidth="28"
          />
          <path
            d="M 138 26 A 106 106 0 0 1 236 132"
            fill="none"
            stroke="url(#hbBlueArc)"
            strokeWidth="28"
          />
          <path
            d="M 52 132 A 78 78 0 0 1 208 132"
            fill="none"
            stroke="#93c5fd"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />
        </svg>

        <div className="hb-gauge-center">
          <span>{centerTitle}</span>
          <strong>{centerValue}</strong>
        </div>
      </div>
    </section>
  );
}
