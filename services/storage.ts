import { browser } from 'wxt/browser';
import type {
  DailySelectionState,
  EntitlementState,
  Idiom,
  LearningHistoryEntry,
  LearningLanguage,
  QuizStats,
  UserSettings,
} from '../types/idiom';

const KEYS = {
  FAVORITES: 'daily_idiom_favorites_v1',
  SETTINGS: 'daily_idiom_settings_v1',
  QUIZ_STATS: 'daily_idiom_quiz_stats_v1',
  DAILY_SELECTION: 'daily_idiom_selection_v1',
  LEARNING_HISTORY: 'daily_idiom_history_v1',
  ENTITLEMENT: 'daily_idiom_entitlement_v1',
  REMOTE_CACHE: 'daily_idiom_remote_cache_v1',
} as const;

export function detectDefaultLanguage(): LearningLanguage {
  const navLang =
    typeof navigator !== 'undefined' && typeof navigator.language === 'string'
      ? navigator.language.toLowerCase()
      : 'en';
  return navLang.startsWith('tr') ? 'tr' : 'en';
}

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'light',
  learningLanguage: detectDefaultLanguage(),
  dailyReminder: false,
};

export const DEFAULT_QUIZ_STATS: QuizStats = {
  answeredIds: [],
  correctCount: 0,
  totalAttempts: 0,
};

export const DEFAULT_ENTITLEMENT: EntitlementState = {
  tier: 'free',
  licenseKey: null,
  activatedAt: null,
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
  const learningLanguage =
    typeof data.learningLanguage === 'string' && data.learningLanguage.trim()
      ? data.learningLanguage.trim().toLowerCase()
      : DEFAULT_SETTINGS.learningLanguage;
  return {
    theme,
    learningLanguage,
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

export async function loadDailySelection(): Promise<DailySelectionState | null> {
  const data = await readKey<Partial<DailySelectionState> | null>(
    KEYS.DAILY_SELECTION,
    null,
  );
  if (
    data &&
    typeof data.date === 'string' &&
    typeof data.idiomId === 'string' &&
    typeof data.switchesUsed === 'number'
  ) {
    return {
      date: data.date,
      idiomId: data.idiomId,
      switchesUsed: data.switchesUsed,
    };
  }
  return null;
}

export async function saveDailySelection(selection: DailySelectionState): Promise<void> {
  await writeKey(KEYS.DAILY_SELECTION, selection);
}

export async function loadLearningHistory(): Promise<LearningHistoryEntry[]> {
  const data = await readKey<unknown>(KEYS.LEARNING_HISTORY, []);
  if (!Array.isArray(data)) return [];
  return data.filter(
    (item): item is LearningHistoryEntry =>
      Boolean(item) &&
      typeof (item as LearningHistoryEntry).date === 'string' &&
      typeof (item as LearningHistoryEntry).idiomId === 'string',
  );
}

export async function recordDailyLearning(
  date: string,
  idiomId: string,
): Promise<LearningHistoryEntry[]> {
  const existing = await loadLearningHistory();
  const filtered = existing.filter((entry) => entry.date !== date);
  const updated = [...filtered, { date, idiomId }].slice(-30);
  await writeKey(KEYS.LEARNING_HISTORY, updated);
  return updated;
}

export async function loadEntitlement(): Promise<EntitlementState> {
  const data = await readKey<Partial<EntitlementState>>(
    KEYS.ENTITLEMENT,
    DEFAULT_ENTITLEMENT,
  );
  return {
    tier: data.tier === 'pro' ? 'pro' : 'free',
    licenseKey: typeof data.licenseKey === 'string' ? data.licenseKey : null,
    activatedAt: typeof data.activatedAt === 'string' ? data.activatedAt : null,
  };
}

export async function saveEntitlement(entitlement: EntitlementState): Promise<void> {
  await writeKey(KEYS.ENTITLEMENT, entitlement);
}

export async function loadCachedRemoteIdioms(): Promise<Idiom[]> {
  const data = await readKey<unknown>(KEYS.REMOTE_CACHE, []);
  if (!Array.isArray(data)) return [];
  return data.filter(
    (item): item is Idiom =>
      Boolean(item) &&
      typeof (item as Idiom).id === 'string' &&
      typeof (item as Idiom).expression === 'string',
  );
}

export async function saveCachedRemoteIdioms(idioms: Idiom[]): Promise<void> {
  await writeKey(KEYS.REMOTE_CACHE, idioms);
}

export async function resetLearningProgress(): Promise<void> {
  await Promise.all([
    writeKey(KEYS.FAVORITES, []),
    writeKey(KEYS.QUIZ_STATS, DEFAULT_QUIZ_STATS),
    writeKey(KEYS.LEARNING_HISTORY, []),
    writeKey(KEYS.DAILY_SELECTION, null),
  ]);
}
