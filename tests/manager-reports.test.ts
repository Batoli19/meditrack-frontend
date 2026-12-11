import assert from 'node:assert/strict';
import test from 'node:test';
import { createAppointmentReport } from '../src/features/clinic/managerReports.ts';
import type { ClinicAppointment } from '../src/features/clinic/clinicStore.tsx';

const visits = [
  {
    date: '2026-12-10',
    status: 'Completed',
    clinicName: 'Central',
    doctorId: 'a',
  },
  {
    date: '2026-12-11',
    status: 'Scheduled',
    clinicName: 'Central',
    doctorId: 'a',
  },
  {
    date: '2026-12-11',
    status: 'Cancelled',
    clinicName: 'West',
    doctorId: 'b',
    isLateCancellation: true,
  },
  {
    date: '2026-12-12',
    status: 'Pending',
    clinicName: 'Central',
    doctorId: 'b',
  },
] as ClinicAppointment[];
const all = { from: '', to: '', clinic: 'all', doctor: 'all' };

test('report counts each appointment once and separates statuses', () => {
  const report = createAppointmentReport(visits, all);
  assert.equal(report.total, 4);
  assert.equal(report.counts.Completed, 1);
  assert.equal(report.counts.Scheduled, 1);
  assert.equal(report.lateCancellations, 1);
  assert.equal(report.days.find((day) => day.date === '2026-12-11')?.total, 2);
  assert.equal(
    report.days.reduce((sum, day) => sum + day.total, 0),
    report.total,
  );
});
test('date boundaries, clinic and clinician filters combine', () => {
  const report = createAppointmentReport(visits, {
    from: '2026-12-10',
    to: '2026-12-11',
    clinic: 'Central',
    doctor: 'a',
  });
  assert.equal(report.total, 2);
  assert.deepEqual(
    report.days.map((day) => day.date),
    ['2026-12-10', '2026-12-11'],
  );
  assert.equal(report.counts.Cancelled, 0);
});
test('empty ranges return zero totals without projected figures', () => {
  const report = createAppointmentReport(visits, {
    ...all,
    from: '2027-01-01',
  });
  assert.equal(report.total, 0);
  assert.deepEqual(report.days, []);
  assert.equal(
    Object.values(report.counts).reduce((sum, count) => sum + count, 0),
    0,
  );
});
