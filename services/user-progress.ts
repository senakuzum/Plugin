import type {
  LearningHistoryEntry,
  QuizStats,
  UserSettings,
} from '../types/idiom';
import { getSupabaseClient } from '../utils/supabase/client';

export interface UserProgressPayload {
  favorite_ids: string[];
  quiz_stats: QuizStats;
  learning_history: LearningHistoryEntry[];
  settings: UserSettings;
}

export function mergeUserProgress(
  local: UserProgressPayload,
  remote: Partial<UserProgressPayload> | null,
): UserProgressPayload {
  if (!remote) return local;

  const favoriteIds = Array.from(
    new Set([
      ...(Array.isArray(remote.favorite_ids) ? remote.favorite_ids : []),
      ...local.favorite_ids,
    ]),
  );

  const remoteQuiz = remote.quiz_stats;
  const answeredIds = Array.from(
    new Set([
      ...(Array.isArray(remoteQuiz?.answeredIds) ? remoteQuiz.answeredIds : []),
      ...local.quiz_stats.answeredIds,
    ]),
  );
  const quizStats: QuizStats = {
    answeredIds,
    correctCount: Math.max(remoteQuiz?.correctCount ?? 0, local.quiz_stats.correctCount),
    totalAttempts: Math.max(remoteQuiz?.totalAttempts ?? 0, local.quiz_stats.totalAttempts),
  };

  const historyMap = new Map<string, string>();
  for (const item of remote.learning_history ?? []) {
    if (item?.date && item?.idiomId) historyMap.set(item.date, item.idiomId);
  }
  for (const item of local.learning_history) {
    if (item?.date && item?.idiomId) historyMap.set(item.date, item.idiomId);
  }
  const learningHistory = Array.from(historyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-30)
    .map(([date, idiomId]) => ({ date, idiomId }));

  const settings: UserSettings = {
    theme: remote.settings?.theme ?? local.settings.theme,
    learningLanguage:
      remote.settings?.learningLanguage ?? local.settings.learningLanguage,
    dailyReminder:
      remote.settings?.dailyReminder ?? local.settings.dailyReminder,
  };

  return {
    favorite_ids: favoriteIds,
    quiz_stats: quizStats,
    learning_history: learningHistory,
    settings,
  };
}

export async function loadRemoteUserProgress(
  userId: string,
): Promise<Partial<UserProgressPayload> | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('user_progress')
    .select('favorite_ids, quiz_stats, learning_history, settings')
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return data as Partial<UserProgressPayload>;
}

export async function saveRemoteUserProgress(
  userId: string,
  payload: Partial<UserProgressPayload>,
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  await supabase.from('user_progress').upsert(
    {
      user_id: userId,
      ...payload,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  );
}
