import idiomsData from '../data/idioms.json';
import type { Idiom, LearningHistoryEntry } from '../types/idiom';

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

function getLocalDayNumber(date: Date): number {
  const utcMidnight = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.floor(utcMidnight / 86_400_000);
}

/**
 * Deterministic daily index:
 * - Same local date + same dataset => identical idiom across Chrome, Edge, Firefox, Safari.
 * - Uses a coprime stride so consecutive days never repeat back-to-back.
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

export function getDailyIdiom(
  date: Date = new Date(),
  catalog: Idiom[] = idioms,
): Idiom {
  const index = getDailyIdiomIndex(catalog.length, date);
  const selected = catalog[index];
  if (!selected) {
    throw new Error('Idiom dataset is empty.');
  }
  return selected;
}

export function getIdiomByIndex(
  index: number,
  catalog: Idiom[] = idioms,
): Idiom {
  const safeIndex = ((index % catalog.length) + catalog.length) % catalog.length;
  const selected = catalog[safeIndex];
  if (!selected) {
    throw new Error('Idiom dataset is empty.');
  }
  return selected;
}

export function getIdiomById(
  id: string,
  catalog: Idiom[] = idioms,
): Idiom | undefined {
  return catalog.find((item) => item.id === id);
}

/**
 * Picks the next idiom in the catalog when the user manually switches today's idiom.
 */
export function getNextSwitchIdiom(
  currentId: string,
  catalog: Idiom[] = idioms,
): Idiom {
  const currentIdx = catalog.findIndex((item) => item.id === currentId);
  const nextIdx = currentIdx >= 0 ? (currentIdx + 1) % catalog.length : 0;
  return getIdiomByIndex(nextIdx, catalog);
}

/**
 * Builds up to 7 idioms from the user's recent learning history for the Weekly Review Quiz.
 * Falls back to the past 7 deterministic daily idioms if history has fewer than 7 entries.
 */
export function getWeeklyQuizIdioms(
  history: LearningHistoryEntry[],
  catalog: Idiom[] = idioms,
  referenceDate: Date = new Date(),
): Idiom[] {
  const seen = new Set<string>();
  const selected: Idiom[] = [];

  const recentHistory = [...history].reverse();
  for (const entry of recentHistory) {
    if (seen.has(entry.idiomId)) continue;
    const found = getIdiomById(entry.idiomId, catalog);
    if (found) {
      seen.add(found.id);
      selected.push(found);
    }
    if (selected.length >= 7) break;
  }

  for (let offset = 0; selected.length < Math.min(7, catalog.length) && offset < 14; offset++) {
    const pastDate = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() - offset,
    );
    const candidate = getDailyIdiom(pastDate, catalog);
    if (!seen.has(candidate.id)) {
      seen.add(candidate.id);
      selected.push(candidate);
    }
  }

  return selected;
}
