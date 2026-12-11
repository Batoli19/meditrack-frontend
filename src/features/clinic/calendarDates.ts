export function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function shiftMonth(date: string, offset: number) {
  const month = new Date(`${date}T12:00:00`);
  month.setDate(1);
  month.setMonth(month.getMonth() + offset);
  return dateKey(month);
}

export function calendarDays(month: string): (string | null)[] {
  const first = new Date(`${month}T12:00:00`);
  first.setDate(1);
  const leadingDays = (first.getDay() + 6) % 7;
  const count = new Date(
    first.getFullYear(),
    first.getMonth() + 1,
    0,
  ).getDate();
  const cells: (string | null)[] = Array(leadingDays).fill(null);
  for (let day = 1; day <= count; day++) {
    cells.push(
      dateKey(new Date(first.getFullYear(), first.getMonth(), day, 12)),
    );
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function weekDates(date: string) {
  const monday = new Date(`${date}T12:00:00`);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday);
    day.setDate(day.getDate() + index);
    return dateKey(day);
  });
}

export function isFutureSlot(date: string, time: string, now: Date) {
  const match = /^(\d{2}):(\d{2}) (AM|PM)$/.exec(time);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !match) return false;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 1 || hours > 12 || minutes > 59) return false;
  const start = new Date(`${date}T12:00:00`);
  if (dateKey(start) !== date) return false;
  start.setHours((hours % 12) + (match[3] === 'PM' ? 12 : 0), minutes, 0, 0);
  return start.getTime() > now.getTime();
}
