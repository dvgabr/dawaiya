const TIME_RE = /^([01]?\d|2[0-3]):([0-5]\d)$/;

export function pad2(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

export function parseTimeKey(value: string): { hour: number; minute: number } | null {
  if (typeof value !== 'string') return null;
  const match = TIME_RE.exec(value.trim());
  if (!match) return null;
  return { hour: Number(match[1]), minute: Number(match[2]) };
}

export function isValidTimeKey(value: string): boolean {
  return parseTimeKey(value) !== null;
}

export function makeTimeKey(hour: number, minute: number): string {
  return `${pad2(hour)}:${pad2(minute)}`;
}

/** "HH:mm" in the device's local time. */
export function timeKeyOf(date: Date): string {
  return makeTimeKey(date.getHours(), date.getMinutes());
}

/** "YYYY-MM-DD" in the device's local time. */
export function dateKeyOf(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDateKey(key: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

/** Local midnight of that calendar day. */
export function dateFromKey(key: string): Date | null {
  const parsed = parseDateKey(key);
  if (!parsed) return null;
  return new Date(parsed.year, parsed.month - 1, parsed.day, 0, 0, 0, 0);
}

/** Local Date for a calendar day + "HH:mm". */
export function combineDateTime(dateKey: string, timeKey: string): Date | null {
  const date = parseDateKey(dateKey);
  const time = parseTimeKey(timeKey);
  if (!date || !time) return null;
  return new Date(date.year, date.month - 1, date.day, time.hour, time.minute, 0, 0);
}

/** Calendar-day arithmetic that survives month, year and DST boundaries. */
export function addDaysToKey(key: string, days: number): string {
  const date = dateFromKey(key);
  if (!date) return key;
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12, 0, 0, 0);
  return dateKeyOf(next);
}

export function diffInDays(fromKey: string, toKey: string): number {
  const from = dateFromKey(fromKey);
  const to = dateFromKey(toKey);
  if (!from || !to) return 0;
  return Math.round((to.getTime() - from.getTime()) / 86_400_000);
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

export function endOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

export function compareDateKeys(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
