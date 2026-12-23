/**
 * Local-timezone date helpers ensuring calendar days never shift across UTC boundaries.
 * Includes Sunday rest-day protection so rest days never break workout streaks.
 */

export const WEEKDAY_NAMES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

/** Formats a Date as YYYY-MM-DD in the user's local timezone. */
export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Parses YYYY-MM-DD into a local midnight Date instance. */
export function parseLocalDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** Converts JS getDay() (Sun=0) to Monday-first index (Mon=0 ... Sun=6). */
export function getMondayDayIndex(date: Date = new Date()): number {
  return (date.getDay() + 6) % 7;
}

/** Returns true if the given YYYY-MM-DD date key falls on a Sunday. */
export function isSundayDateKey(dateKey: string): boolean {
  return parseLocalDateKey(dateKey).getDay() === 0;
}

/** Returns a new YYYY-MM-DD date shifted by `deltaDays`. */
export function addDays(dateKey: string, deltaDays: number): string {
  const d = parseLocalDateKey(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return toLocalDateKey(d);
}

/** Returns the 7 YYYY-MM-DD date keys for the Monday–Sunday week containing `anchorDate`. */
export function getCurrentWeekKeys(anchorDate: Date = new Date()): string[] {
  const mondayOffset = -getMondayDayIndex(anchorDate);
  const base = toLocalDateKey(anchorDate);
  return Array.from({ length: 7 }, (_, i) => addDays(base, mondayOffset + i));
}

/** Formats a date key into a friendly label like "Wed, Dec 23". */
export function formatReadableDate(dateKey: string): string {
  return parseLocalDateKey(dateKey).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

/** Formats a date key into a compact chart label like "Dec 18". */
export function formatShortDate(dateKey: string): string {
  return parseLocalDateKey(dateKey).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

/** Formats seconds into MM:SS with zero padding. */
export function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Calculates consecutive workout streak ending today or yesterday.
 * Rule: Sunday is a scheduled rest day and does NOT break the streak.
 */
export function calculateStreak(
  completedWorkoutDates: Set<string>,
  todayKey: string = toLocalDateKey()
): number {
  let streak = 0;
  let cursor =
    completedWorkoutDates.has(todayKey) || isSundayDateKey(todayKey)
      ? todayKey
      : addDays(todayKey, -1);

  // Guard against infinite loops even in extreme cases
  let safety = 0;
  while (safety < 730) {
    safety += 1;
    if (completedWorkoutDates.has(cursor)) {
      streak += 1;
      cursor = addDays(cursor, -1);
      continue;
    }
    if (isSundayDateKey(cursor)) {
      // Skip Sunday rest day without breaking or artificially inflating streak
      cursor = addDays(cursor, -1);
      continue;
    }
    break;
  }

  return streak;
}

/** Returns all calendar cells for a given year and month (0-indexed), Monday-first. */
export function getMonthCalendarCells(year: number, month: number): (string | null)[] {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const leadingBlanks = (firstDay.getDay() + 6) % 7;
  const cells: (string | null)[] = Array(leadingBlanks).fill(null);

  for (let d = 1; d <= lastDay.getDate(); d += 1) {
    cells.push(toLocalDateKey(new Date(year, month, d)));
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

/** Returns a deterministic daily tip index based on local date. */
export function getDailyTipIndex(totalTips: number, dateKey: string = toLocalDateKey()): number {
  const d = parseLocalDateKey(dateKey);
  const dayOfYear = Math.floor(
    (d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24)
  );
  return Math.abs(dayOfYear) % Math.max(1, totalTips);
}
