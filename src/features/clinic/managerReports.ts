import type { AppointmentStatus, ClinicAppointment } from './clinicStore';

export const REPORT_STATUSES: AppointmentStatus[] = [
  'Scheduled',
  'Pending',
  'Checked In',
  'Completed',
  'Cancelled',
  'Missed',
];

export function createAppointmentReport(
  appointments: readonly ClinicAppointment[],
  filters: { from: string; to: string; clinic: string; doctor: string },
) {
  const selected = appointments.filter(
    (appointment) =>
      (!filters.from || appointment.date >= filters.from) &&
      (!filters.to || appointment.date <= filters.to) &&
      (filters.clinic === 'all' || appointment.clinicName === filters.clinic) &&
      (filters.doctor === 'all' || appointment.doctorId === filters.doctor),
  );
  const counts = Object.fromEntries(
    REPORT_STATUSES.map((status) => [
      status,
      selected.filter((appointment) => appointment.status === status).length,
    ]),
  ) as Record<AppointmentStatus, number>;
  const days = [...new Set(selected.map((appointment) => appointment.date))]
    .sort()
    .map((date) => {
      const visits = selected.filter((appointment) => appointment.date === date);
      return {
        date,
        total: visits.length,
        served: new Set(
          visits.filter((v) => v.status === 'Completed').map((v) => v.servedKey),
        ).size,
        counts: Object.fromEntries(
          REPORT_STATUSES.map((status) => [
            status,
            visits.filter((visit) => visit.status === status).length,
          ]),
        ) as Record<AppointmentStatus, number>,
      };
    });
  return {
    selected,
    counts,
    days,
    total: selected.length,
    lateCancellations: selected.filter(
      (appointment) =>
        appointment.status === 'Cancelled' && appointment.isLateCancellation,
    ).length,
  };
}
