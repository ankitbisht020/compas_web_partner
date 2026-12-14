/** Formatting for Indian rupees and the API's "YYYY-MM-DD" dates (calendar days in India). */

const rupees = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

/** ₹4,32,444 */
export const inr = (amount: number) => `₹${rupees.format(amount)}`;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS_LONG = [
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

function parts(iso: string) {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return { y, m: m - 1, d, weekday: new Date(Date.UTC(y, m - 1, d)).getUTCDay() };
}

/** "18 Dec" */
export function dayMonth(iso: string) {
  const { d, m } = parts(iso);
  return `${d} ${MONTHS[m]}`;
}

/** "Fri 18 Dec" */
export function weekdayDayMonth(iso: string) {
  const { d, m, weekday } = parts(iso);
  return `${WEEKDAYS[weekday]} ${d} ${MONTHS[m]}`;
}

/** "18–21 Dec", or "29 Dec – 2 Jan" across months. */
export function dateRange(start: string, end: string) {
  const a = parts(start);
  const b = parts(end);
  if (a.m === b.m && a.y === b.y) return `${a.d}–${b.d} ${MONTHS[b.m]}`;
  return `${a.d} ${MONTHS[a.m]} – ${b.d} ${MONTHS[b.m]}`;
}

/** "Fri 18 – Mon 21 Dec" */
export function longDateRange(start: string, end: string) {
  const a = parts(start);
  const b = parts(end);
  const left = a.m === b.m ? `${WEEKDAYS[a.weekday]} ${a.d}` : `${WEEKDAYS[a.weekday]} ${a.d} ${MONTHS[a.m]}`;
  return `${left} – ${WEEKDAYS[b.weekday]} ${b.d} ${MONTHS[b.m]}`;
}

/** Today in India as "YYYY-MM-DD". */
export function todayInIndia(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
}

/** "Wednesday, 9 December" for today in India. */
export function longToday(now = new Date()) {
  const { d, m, weekday } = parts(todayInIndia(now));
  return `${WEEKDAYS_LONG[weekday]}, ${d} ${MONTHS_LONG[m]}`;
}

/** "Good morning" / "Good afternoon" / "Good evening" in India. */
export function greeting(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: 'numeric', hour12: false }).format(now));
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function addDaysIso(iso: string, days: number) {
  const { y, m, d } = parts(iso);
  return new Date(Date.UTC(y, m, d + days)).toISOString().slice(0, 10);
}

/** "+91 98110 22334" */
export function phone(digits: string) {
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

/** "Rohit Negi" → "RN" */
export function initialsOf(name: string | null | undefined) {
  return (name ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
}

/** A copy of `record` without `key` (for clearing one field's error). */
export function withoutKey<T extends Record<string, unknown>>(record: T, key: string): T {
  const copy = { ...record };
  delete copy[key];
  return copy;
}

export const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ');
