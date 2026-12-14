import type { Idiom, LearningHistoryEntry, LearningLanguage } from '../types/idiom';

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

export function getDailyIdiom(
  date: Date = new Date(),
  catalog: Idiom[] = [],
): Idiom | undefined {
  if (catalog.length === 0) return undefined;
  const index = getDailyIdiomIndex(catalog.length, date);
  return catalog[index];
}

export function getIdiomByIndex(
  index: number,
  catalog: Idiom[] = [],
): Idiom | undefined {
  if (catalog.length === 0) return undefined;
  const safeIndex = ((index % catalog.length) + catalog.length) % catalog.length;
  return catalog[safeIndex];
}

export function getIdiomById(
  id: string,
  catalog: Idiom[] = [],
): Idiom | undefined {
  return catalog.find((item) => item.id === id);
}

/**
 * Picks the next idiom in the catalog when the user manually switches today's idiom.
 */
export function getNextSwitchIdiom(
  currentId: string,
  catalog: Idiom[] = [],
): Idiom | undefined {
  if (catalog.length === 0) return undefined;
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
  catalog: Idiom[] = [],
  referenceDate: Date = new Date(),
): Idiom[] {
  if (catalog.length === 0) return [];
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
    if (candidate && !seen.has(candidate.id)) {
      seen.add(candidate.id);
      selected.push(candidate);
    }
  }

  return selected;
}

export interface LocalizedIdiomView {
  translatedMeaning?: string;
  translatedExample?: string;
  quizExplanation: string;
  languageTag: string;
}

/**
 * Resolves localized explanations and translations for the user's selected language,
 * falling back cleanly to English when a language pack is not present on the idiom.
 */
export function getLocalizedIdiomView(
  idiom: Idiom,
  language: LearningLanguage,
): LocalizedIdiomView {
  const normalizedLang = language.toLowerCase().trim();
  const translation =
    normalizedLang !== 'en' ? idiom.translations?.[normalizedLang] : undefined;

  return {
    translatedMeaning: translation?.meaning,
    translatedExample: translation?.example,
    quizExplanation: translation?.explanation || idiom.quiz.explanation,
    languageTag: normalizedLang.toUpperCase(),
  };
}
