import idiomsData from '../data/idioms.json';
import type { Idiom } from '../types/idiom';

const idioms = idiomsData as Idiom[];

/**
 * Formats a Date into local YYYY-MM-DD so daily rotation respects
 * the user's local calendar day across all timezones and browsers.
 */
export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats a Date into a calm editorial header string (e.g. "Tue, Dec 8").
 */
export function formatHeaderDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Converts a local calendar date into a monotonic day number (days since Unix epoch).
 * Using UTC components of the local Y/M/D avoids DST hour-shift bugs.
 */
function getLocalDayNumber(date: Date): number {
  const utcMidnight = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.floor(utcMidnight / 86_400_000);
}

/**
 * Deterministic daily index:
 * - Same local date + same dataset => identical idiom across Chrome, Edge, Firefox, Safari.
 * - Uses a coprime stride (7) when dataset length is not divisible by 7 so consecutive days
 *   feel varied and never repeat back-to-back.
 */
export function getDailyIdiomIndex(
  totalCount: number,
  date: Date = new Date(),
): number {
  if (totalCount <= 0) return 0;
  const dayNumber = getLocalDayNumber(date);
  const stride = totalCount % 7 !== 0 ? 7 : 5;
  return (((dayNumber * stride) % totalCount) + totalCount) % totalCount;
}

export function getAllIdioms(): Idiom[] {
  return idioms;
}

export function getDailyIdiom(date: Date = new Date()): Idiom {
  const index = getDailyIdiomIndex(idioms.length, date);
  const selected = idioms[index];
  if (!selected) {
    throw new Error('Idiom dataset is empty.');
  }
  return selected;
}

export function getIdiomByIndex(index: number): Idiom {
  const safeIndex = ((index % idioms.length) + idioms.length) % idioms.length;
  const selected = idioms[safeIndex];
  if (!selected) {
    throw new Error('Idiom dataset is empty.');
  }
  return selected;
}

export function getIdiomById(id: string): Idiom | undefined {
  return idioms.find((item) => item.id === id);
}
