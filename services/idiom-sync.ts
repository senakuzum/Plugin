import type {
  DifficultyLevel,
  ExamPack,
  Idiom,
  IdiomCategory,
  IdiomQuiz,
  IdiomTranslation,
  IllustrationKey,
  LearningHistoryEntry,
  SupabaseIdiomRow,
} from '../types/idiom';
import { getSupabaseClient } from '../utils/supabase/client';
import { loadCachedRemoteIdioms, saveCachedRemoteIdioms } from './storage';

const TOPIC_TO_CATEGORY: Record<string, IdiomCategory> = {
  'Success and failure': 'problem-solving',
  'Decisions and choices': 'problem-solving',
  Health: 'daily-life',
  'People and personality': 'social-culture',
  Food: 'daily-life',
  Animals: 'social-culture',
  Weather: 'daily-life',
  Colors: 'social-culture',
  Communication: 'communication',
  Sports: 'problem-solving',
  Feelings: 'emotions-mindset',
  'Love and relationships': 'social-culture',
  Money: 'work-business',
  Work: 'work-business',
  Body: 'daily-life',
  'School and learning': 'work-business',
  Travel: 'daily-life',
  Time: 'daily-life',
};

const TOPIC_TO_ILLUSTRATION: Record<string, IllustrationKey> = {
  'Success and failure': 'mountain',
  'Decisions and choices': 'compass',
  Health: 'feather',
  'People and personality': 'bridge',
  Food: 'flame',
  Animals: 'feather',
  Weather: 'weather-cloud',
  Colors: 'lightbulb',
  Communication: 'ice-break',
  Sports: 'flame',
  Feelings: 'anchor',
  'Love and relationships': 'bridge',
  Money: 'scales',
  Work: 'puzzle',
  Body: 'anchor',
  'School and learning': 'lightbulb',
  Travel: 'compass',
  Time: 'hourglass',
};

const VALID_LEVELS = new Set<DifficultyLevel>(['A2', 'B1', 'B2', 'C1', 'C2']);

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function formatExpression(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function deriveId(row: SupabaseIdiomRow): string {
  const url = row.data.url?.trim();
  if (url) {
    const lastSegment = url.split('/').filter(Boolean).pop();
    if (lastSegment) return lastSegment;
  }
  const slug = toSlug(row.data.idiom);
  return slug || String(row.id);
}

function normalizeLevel(rawLevel?: string): DifficultyLevel {
  const upper = rawLevel?.toUpperCase().trim() as DifficultyLevel | undefined;
  return upper && VALID_LEVELS.has(upper) ? upper : 'B1';
}

function normalizeTranslations(
  raw?: Record<string, IdiomTranslation>,
): Record<string, IdiomTranslation> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const cleaned: Record<string, IdiomTranslation> = {};
  for (const [lang, value] of Object.entries(raw)) {
    if (!value || typeof value !== 'object') continue;
    const entry: IdiomTranslation = {};
    if (typeof value.meaning === 'string' && value.meaning.trim()) {
      entry.meaning = value.meaning.trim();
    }
    if (typeof value.example === 'string' && value.example.trim()) {
      entry.example = value.example.trim();
    }
    if (typeof value.explanation === 'string' && value.explanation.trim()) {
      entry.explanation = value.explanation.trim();
    }
    if (Object.keys(entry).length > 0) {
      cleaned[lang.toLowerCase()] = entry;
    }
  }
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

function buildFallbackQuiz(
  meaning: string,
  expression: string,
  allMeanings: string[],
  seed: number,
): IdiomQuiz {
  const distractors = allMeanings.filter(
    (candidate) => candidate && candidate.toLowerCase() !== meaning.toLowerCase(),
  );
  const picked: string[] = [];
  for (let i = 0; i < distractors.length && picked.length < 3; i++) {
    const candidate = distractors[(seed + i * 7) % distractors.length];
    if (candidate && !picked.includes(candidate)) {
      picked.push(candidate);
    }
  }
  while (picked.length < 3) {
    picked.push(`Unrelated meaning option ${picked.length + 1}`);
  }
  const correctIndex = (seed % 4) as 0 | 1 | 2 | 3;
  const options = [...picked];
  options.splice(correctIndex, 0, meaning);

  return {
    options: [options[0]!, options[1]!, options[2]!, options[3]!],
    correctIndex,
    explanation: `"${expression}" means: ${meaning}.`,
  };
}

function normalizeQuiz(
  rowQuiz: SupabaseIdiomRow['data']['quiz'],
  meaning: string,
  expression: string,
  allMeanings: string[],
  seed: number,
): IdiomQuiz {
  if (
    rowQuiz &&
    Array.isArray(rowQuiz.options) &&
    rowQuiz.options.length === 4 &&
    rowQuiz.options.every((opt) => typeof opt === 'string' && opt.trim().length > 0) &&
    typeof rowQuiz.correctIndex === 'number' &&
    rowQuiz.correctIndex >= 0 &&
    rowQuiz.correctIndex <= 3
  ) {
    return {
      options: [
        rowQuiz.options[0]!,
        rowQuiz.options[1]!,
        rowQuiz.options[2]!,
        rowQuiz.options[3]!,
      ],
      correctIndex: rowQuiz.correctIndex as 0 | 1 | 2 | 3,
      explanation:
        typeof rowQuiz.explanation === 'string' && rowQuiz.explanation.trim()
          ? rowQuiz.explanation.trim()
          : `"${expression}" means: ${meaning}.`,
    };
  }
  return buildFallbackQuiz(meaning, expression, allMeanings, seed);
}

export function mapSupabaseRowToIdiom(
  row: SupabaseIdiomRow,
  allMeanings: string[] = [],
  index = 0,
): Idiom | null {
  const data = row.data;
  if (!data || typeof data.idiom !== 'string' || !data.idiom.trim()) {
    return null;
  }
  const expression = formatExpression(data.idiom);
  const definition = typeof data.meaning === 'string' ? data.meaning.trim() : '';
  if (!definition) {
    return null;
  }
  const level = normalizeLevel(data.level);
  const topic = typeof data.topic === 'string' && data.topic.trim() ? data.topic.trim() : 'Everyday English';
  const examPack: ExamPack =
    data.examPack === 'toefl-ielts' || level === 'C1' || level === 'C2'
      ? 'toefl-ielts'
      : 'general';

  return {
    id: deriveId(row),
    expression,
    pronunciation: typeof data.pronunciation === 'string' && data.pronunciation.trim()
      ? data.pronunciation.trim()
      : undefined,
    definition,
    example: typeof data.example === 'string' ? data.example.trim() : '',
    level,
    topic,
    register: typeof data.register === 'string' && data.register.trim() ? data.register.trim() : undefined,
    similar: typeof data.similar === 'string' && data.similar.trim() ? data.similar.trim() : undefined,
    url: typeof data.url === 'string' && data.url.trim() ? data.url.trim() : undefined,
    category: TOPIC_TO_CATEGORY[topic] ?? 'daily-life',
    illustration: TOPIC_TO_ILLUSTRATION[topic] ?? 'lightbulb',
    examPack,
    translations: normalizeTranslations(data.translations),
    quiz: normalizeQuiz(data.quiz, definition, expression, allMeanings, index),
  };
}

function isRowActive(status: SupabaseIdiomRow['status']): boolean {
  if (status === null || status === undefined) return true;
  if (typeof status === 'number') {
    return status !== -1;
  }
  const normalized = String(status).toLowerCase().trim();
  return (
    normalized !== '-1' &&
    normalized !== 'inactive' &&
    normalized !== 'archived' &&
    normalized !== 'deleted'
  );
}

export function mapSupabaseRowsToIdioms(rows: SupabaseIdiomRow[]): Idiom[] {
  const activeRows = rows.filter((row) => isRowActive(row.status));

  const allMeanings = activeRows
    .map((r) => (typeof r.data?.meaning === 'string' ? r.data.meaning.trim() : ''))
    .filter(Boolean);

  const mapped: Idiom[] = [];
  const seenIds = new Set<string>();

  for (let i = 0; i < activeRows.length; i++) {
    const idiom = mapSupabaseRowToIdiom(activeRows[i]!, allMeanings, i);
    if (idiom && !seenIds.has(idiom.id)) {
      seenIds.add(idiom.id);
      mapped.push(idiom);
    }
  }

  return mapped;
}

export interface SyncResult {
  idioms: Idiom[];
  syncedFromRemote: boolean;
  error?: string;
}

/**
 * Loads locally cached idioms immediately for fast startup.
 */
export async function getCachedIdioms(): Promise<Idiom[]> {
  return loadCachedRemoteIdioms();
}

/**
 * Fetches idioms directly from the Supabase `idioms` table (`id, data, status`)
 * and caches them in extension local storage for offline availability.
 */
export async function syncIdiomsFromSupabase(): Promise<SyncResult> {
  const cached = await loadCachedRemoteIdioms();
  const supabase = getSupabaseClient();

  if (!supabase) {
    return {
      idioms: cached,
      syncedFromRemote: false,
      error: 'Supabase environment variables are not configured.',
    };
  }

  try {
    const { data, error } = await supabase
      .from('idioms')
      .select('id, data, status, created_at, updated_at')
      .order('id', { ascending: true });

    if (error) {
      return {
        idioms: cached,
        syncedFromRemote: false,
        error: error.message,
      };
    }

    const rows = (data ?? []) as SupabaseIdiomRow[];
    const mapped = mapSupabaseRowsToIdioms(rows);

    if (mapped.length === 0) {
      return {
        idioms: cached,
        syncedFromRemote: false,
        error:
          'Supabase returned 0 idioms. Check that the idioms table has rows and an anon SELECT RLS policy.',
      };
    }

    await saveCachedRemoteIdioms(mapped);
    return {
      idioms: mapped,
      syncedFromRemote: true,
    };
  } catch (err) {
    return {
      idioms: cached,
      syncedFromRemote: false,
      error: err instanceof Error ? err.message : 'Failed to connect to Supabase.',
    };
  }
}

export type { LearningHistoryEntry };
