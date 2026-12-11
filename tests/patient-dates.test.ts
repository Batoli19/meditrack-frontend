import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  calendarDays,
  dateKey,
  isFutureSlot,
  shiftMonth,
  weekDates,
} from '../src/features/clinic/calendarDates.ts';

test('calendar covers complete months with Monday-first alignment', () => {
  const february = calendarDays('2028-02-01');
  assert.equal(february[0], null);
  assert.equal(february[1], '2028-02-01');
  assert.equal(february.filter(Boolean).length, 29);
  assert.equal(february.length % 7, 0);
  const august = calendarDays('2026-08-01');
  assert.equal(august[5], '2026-08-01');
  assert.equal(august.filter(Boolean).at(-1), '2026-08-31');
  assert.equal(august.length, 42);
});

test('month navigation crosses years without skipping short months', () => {
  assert.equal(shiftMonth('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftMonth('2027-01-31', 1), '2027-02-01');
  assert.equal(shiftMonth('2027-01-01', -1), '2026-12-01');
});

test('schedule weeks include every day across month and year boundaries', () => {
  assert.deepEqual(weekDates('2027-01-01'), [
    '2026-12-28',
    '2026-12-29',
    '2026-12-30',
    '2026-12-31',
    '2027-01-01',
    '2027-01-02',
    '2027-01-03',
  ]);
  assert.equal(weekDates('2026-12-13')[0], '2026-12-07');
});

test('date keys use local calendar dates', () => {
  assert.equal(dateKey(new Date(2027, 0, 1, 0, 15)), '2027-01-01');
  assert.equal(dateKey(new Date(2026, 11, 31, 23, 55)), '2026-12-31');
});

test('booking rejects past dates and elapsed times, including noon boundaries', () => {
  const noon = new Date(2026, 11, 11, 12, 0);
  assert.equal(isFutureSlot('2026-12-10', '03:00 PM', noon), false);
  assert.equal(isFutureSlot('2026-12-11', '12:00 AM', noon), false);
  assert.equal(isFutureSlot('2026-12-11', '12:00 PM', noon), false);
  assert.equal(isFutureSlot('2026-12-11', '01:00 PM', noon), true);
  assert.equal(isFutureSlot('2027-01-01', '09:00 AM', noon), true);
});

test('invalid dates and times are not bookable', () => {
  const now = new Date(2026, 0, 1);
  for (const [date, time] of [
    ['2026-02-30', '09:00 AM'],
    ['', '09:00 AM'],
    ['2027-01-01', '13:00 PM'],
    ['2027-01-01', '09:70 AM'],
  ]) {
    assert.equal(isFutureSlot(date, time, now), false);
  }
});
