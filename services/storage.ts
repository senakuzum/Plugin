import { browser } from 'wxt/browser';
import type { QuizStats, UserSettings } from '../types/idiom';

const KEYS = {
  FAVORITES: 'daily_idiom_favorites_v1',
  SETTINGS: 'daily_idiom_settings_v1',
  QUIZ_STATS: 'daily_idiom_quiz_stats_v1',
} as const;

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'light',
  learningLanguage: 'tr',
  dailyReminder: false,
};

export const DEFAULT_QUIZ_STATS: QuizStats = {
  answeredIds: [],
  correctCount: 0,
  totalAttempts: 0,
};

function hasExtensionStorage(): boolean {
  return typeof browser !== 'undefined' && Boolean(browser?.storage?.local);
}

async function readKey<T>(key: string, fallback: T): Promise<T> {
  try {
    if (hasExtensionStorage()) {
      const result = await browser.storage.local.get(key);
      return result[key] !== undefined ? (result[key] as T) : fallback;
    }
    const raw = globalThis.localStorage?.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

async function writeKey<T>(key: string, value: T): Promise<void> {
  try {
    if (hasExtensionStorage()) {
      await browser.storage.local.set({ [key]: value });
      return;
    }
    globalThis.localStorage?.setItem(key, JSON.stringify(value));
  } catch {
    // Gracefully ignore storage failures in restricted contexts
  }
}

export async function loadFavorites(): Promise<string[]> {
  const data = await readKey<unknown>(KEYS.FAVORITES, []);
  if (!Array.isArray(data)) return [];
  return data.filter((item): item is string => typeof item === 'string');
}

export async function saveFavorites(ids: string[]): Promise<void> {
  const unique = Array.from(new Set(ids));
  await writeKey(KEYS.FAVORITES, unique);
}

export async function loadSettings(): Promise<UserSettings> {
  const data = await readKey<Partial<UserSettings>>(KEYS.SETTINGS, DEFAULT_SETTINGS);
  const theme =
    data.theme === 'light' || data.theme === 'dark' || data.theme === 'system'
      ? data.theme
      : DEFAULT_SETTINGS.theme;
  return {
    theme,
    learningLanguage: 'tr',
    dailyReminder: Boolean(data.dailyReminder),
  };
}

export async function saveSettings(settings: UserSettings): Promise<void> {
  await writeKey(KEYS.SETTINGS, settings);
}

export async function loadQuizStats(): Promise<QuizStats> {
  const data = await readKey<Partial<QuizStats>>(KEYS.QUIZ_STATS, DEFAULT_QUIZ_STATS);
  return {
    answeredIds: Array.isArray(data.answeredIds)
      ? data.answeredIds.filter((id): id is string => typeof id === 'string')
      : [],
    correctCount: typeof data.correctCount === 'number' ? data.correctCount : 0,
    totalAttempts: typeof data.totalAttempts === 'number' ? data.totalAttempts : 0,
  };
}

export async function saveQuizStats(stats: QuizStats): Promise<void> {
  await writeKey(KEYS.QUIZ_STATS, stats);
}

export async function resetLearningProgress(): Promise<void> {
  await Promise.all([
    writeKey(KEYS.FAVORITES, []),
    writeKey(KEYS.QUIZ_STATS, DEFAULT_QUIZ_STATS),
  ]);
}
