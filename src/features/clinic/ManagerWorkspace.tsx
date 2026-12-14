import { useState } from 'react';
import { AlertTriangle, Download } from 'lucide-react';
import { ClinicalAvatar } from '../../components/ClinicalAvatar';
import { WorkspaceShell } from '../../components/WorkspaceShell';
import { useClinicStore, type DoctorProfile } from './clinicStore';
import { dateKey } from './calendarDates';
import { createAppointmentReport, REPORT_STATUSES } from './managerReports';
import './staff.css';
import './management.css';

export function ManagerWorkspace() {
  const { audit,clinics:CLINICS, appointments, doctors, updateDoctorDutyStatus } = useClinicStore();
  const [view, setView] = useState('overview');
  const [search, setSearch] = useState('');
  const [clinic, setClinic] = useState('all');
  const [doctor, setDoctor] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const matchingDoctors = doctors.filter((entry) =>
    `${entry.name} ${entry.department}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  const report = createAppointmentReport(
    search.trim()
      ? appointments.filter((appointment) =>
          matchingDoctors.some((entry) => entry.id === appointment.doctorId),
        )
      : appointments,
    {
      clinic,
      doctor,
      from,
      to,
    },
  );
  const invalidRange = Boolean(from && to && from > to);
  const roster = doctors.filter((entry) =>
    `${entry.name} ${entry.department}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const today = dateKey(new Date());

  function exportReport() {
    const rows = [
      ['Date', 'Patients served', ...REPORT_STATUSES, 'Total'],
      ...report.days.map((day) => [
        day.date, day.served,
        ...REPORT_STATUSES.map((status) => day.counts[status]),
        day.total,
      ]),
    ];
    const url = URL.createObjectURL(
      new Blob([rows.map((row) => row.join(',')).join('\n')], {
        type: 'text/csv;charset=utf-8;',
      }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'meditrack-appointments.csv';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <WorkspaceShell
      role="manager"
      activeView={view}
      onSelectView={(next) => {
        setView(next);
        setSearch('');
      }}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search clinicians"
      glassTheme
      notificationTitle="Roster"
      notificationContent={
        <p>
          {doctors.filter((entry) => entry.dutyStatus === 'On Leave').length}{' '}
          health care specialists on leave
        </p>
      }
    >
      <section className="reception-page management-page">
        <div className="reception-page-heading">
          <h1>
            {view === 'roster'
              ? 'Health care specialist Roster'
              : view === 'reports'
                ? 'Reports'
                : 'Overview'}
          </h1>
          {view !== 'roster' && (
            <button
              type="button"
              className="cal-btn-outline"
              onClick={exportReport}
              disabled={invalidRange || !report.total}
            >
              <Download size={15} /> Export CSV
            </button>
          )}
        </div>
        {view === 'roster' ? (
          <div className="management-roster-grid">
            {audit.length>0 && <details><summary>Roster changes</summary>
              {audit.map(item=><p key={item.id}>{new Date(item.date).toLocaleString()} · {item.target} · {item.action}</p>)}
            </details>}
            {roster.map((entry) => {
              const affected = appointments.filter(
                (visit) =>
                  visit.doctorId === entry.id &&
                  visit.date >= today &&
                  !['Cancelled', 'Completed'].includes(visit.status),
              );
              const unavailable = entry.dutyStatus === 'On Leave';
              return (
                <article
                  key={entry.id}
                  className={`management-roster-card ${unavailable ? 'is-cancelled' : entry.dutyStatus === 'In Consultation' ? 'is-pending' : 'is-completed'}`}
                >
                  <div className="management-person">
                    <ClinicalAvatar
                      portrait={entry.portrait}
                      initials={entry.initials}
                      name={entry.name}
                      size={54}
                    />
                    <div>
                      <h2>{entry.name}</h2>
                      <span>{entry.department}</span>
                    </div>
                  </div>
                  <div className="management-roster-meta">
                    <span>Room {entry.room}</span>
                    <span>{affected.length} upcoming</span>
                  </div>
                  <label className="management-field">
                    Availability
                    <select
                      aria-label={`Availability for ${entry.name}`}
                      value={entry.dutyStatus}
                      onChange={(event) =>
                        updateDoctorDutyStatus(
                          entry.id,
                          event.target.value as DoctorProfile['dutyStatus'],
                        )
                      }
                    >
                      {[
                        'On Duty',
                        'In Consultation',
                        'Available',
                        'Afternoon Only',
                        'On Leave',
                      ].map((status) => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                  </label>
                  {unavailable && affected.length > 0 && (
                    <p className="management-alert">
                      <AlertTriangle size={15} />
                      {affected.length} appointments need rescheduling
                    </p>
                  )}
                </article>
              );
            })}
            {!roster.length && (
              <p className="reception-empty">No matching health care specialists.</p>
            )}
          </div>
        ) : (
          <>
            <div className="management-filters">
              <label className="management-field">
                Clinic
                <select
                  value={clinic}
                  onChange={(event) => setClinic(event.target.value)}
                >
                  <option value="all">All clinics</option>
                  {CLINICS.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
              </label>
              <label className="management-field">
                Health care specialist
                <select
                  value={doctor}
                  onChange={(event) => setDoctor(event.target.value)}
                >
                  <option value="all">All health care specialists</option>
                  {doctors.map((entry) => (
                    <option value={entry.id} key={entry.id}>
                      {entry.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="management-field">
                From
                <input
                  type="date"
                  value={from}
                  onChange={(event) => setFrom(event.target.value)}
                />
              </label>
              <label className="management-field">
                To
                <input
                  type="date"
                  value={to}
                  onChange={(event) => setTo(event.target.value)}
                />
              </label>
              {(from || to || clinic !== 'all' || doctor !== 'all') && (
                <button
                  type="button"
                  className="management-clear"
                  onClick={() => {
                    setFrom('');
                    setTo('');
                    setClinic('all');
                    setDoctor('all');
                  }}
                >
                  Clear
                </button>
              )}
            </div>
            {invalidRange && (
              <p role="alert" className="reception-error">
                End date must be on or after start date.
              </p>
            )}
            <div className="management-stats">
              {[
                {
                  label: 'Appointments',
                  value: report.total,
                  tone: 'is-scheduled',
                },
                {
                  label: 'Completed',
                  value: report.counts.Completed,
                  tone: 'is-completed',
                },
                {
                  label: 'Pending',
                  value: report.counts.Pending,
                  tone: 'is-pending',
                },
                {
                  label: 'Cancelled',
                  value: report.counts.Cancelled,
                  tone: 'is-cancelled',
                },
              ].map((stat) => (
                <article
                  className={`management-stat ${stat.tone}`}
                  key={stat.label}
                >
                  <span>
                    <i aria-hidden="true" />
                    {stat.label}
                  </span>
                  <strong>{stat.value}</strong>
                </article>
              ))}
            </div>
            {view === 'reports' ? (
              <section className="management-panel">
                <div className="management-panel-heading">
                  <h2>Daily appointments</h2>
                  <span>{report.lateCancellations} late cancellations</span>
                </div>
                <div className="management-table-scroll">
                  <table className="management-table">
                    <thead>
                      <tr>
                        <th>Date</th><th>Patients served</th>
                        {REPORT_STATUSES.map((status) => (
                          <th key={status}>{status}</th>
                        ))}
                        <th>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.days.map((day) => (
                        <tr key={day.date}>
                          <td>
                            {new Date(
                              `${day.date}T12:00:00`,
                            ).toLocaleDateString('en-GB', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                          <td>{day.served}</td>
                          {REPORT_STATUSES.map((status) => (
                            <td key={status}>{day.counts[status]}</td>
                          ))}
                          <td>
                            <strong>{day.total}</strong>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!report.days.length && (
                  <p className="reception-empty">
                    No appointments in this range.
                  </p>
                )}
              </section>
            ) : (
              <div className="management-overview-grid">
                <section className="management-panel">
                  <h2>Appointment status</h2>
                  <div className="management-status-chart">
                    {REPORT_STATUSES.map((status) => (
                      <div
                        key={status}
                        className={`management-status-row is-${status.toLowerCase().replaceAll(' ', '-')}`}
                      >
                        <div>
                          <span>{status}</span>
                          <strong>{report.counts[status]}</strong>
                        </div>
                        <div
                          className="management-status-track"
                          aria-hidden="true"
                        >
                          <span
                            style={{
                              width: `${report.total ? (report.counts[status] / report.total) * 100 : 0}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
                <section className="management-panel">
                  <h2>Health care specialist appointments</h2>
                  <div className="management-load-list">
                    {roster
                      .filter(
                        (entry) => doctor === 'all' || doctor === entry.id,
                      )
                      .map((entry) => (
                        <div key={entry.id} className="management-load-row">
                          <ClinicalAvatar
                            portrait={entry.portrait}
                            initials={entry.initials}
                            name={entry.name}
                            size={38}
                          />
                          <div>
                            <strong>{entry.name}</strong>
                            <span>{entry.dutyStatus}</span>
                          </div>
                          <b>
                            {
                              report.selected.filter(
                                (visit) => visit.doctorId === entry.id,
                              ).length
                            }
                          </b>
                        </div>
                      ))}
                    {!roster.length && (
                      <p className="reception-empty">No matching health care specialists.</p>
                    )}
                  </div>
                </section>
              </div>
            )}
          </>
        )}
      </section>
    </WorkspaceShell>
  );
}
