import { describe, expect, it, vi } from 'vitest';

vi.mock('wxt/browser', () => ({
  browser: undefined,
}));

import {
  getDailyIdiom,
  getDailyIdiomIndex,
  getLocalizedIdiomView,
  getNextSwitchIdiom,
  getWeeklyQuizIdioms,
  toLocalDateKey,
} from '../services/daily-idiom';
import { mapSupabaseRowsToIdioms } from '../services/idiom-sync';
import { mergeUserProgress } from '../services/user-progress';
import type { Idiom, SupabaseIdiomRow } from '../types/idiom';

const SAMPLE_ROWS: SupabaseIdiomRow[] = Array.from({ length: 12 }, (_, idx) => ({
  id: idx + 1,
  status: 'active',
  data: {
    url: `https://englishcue.app/idioms/sample-idiom-${idx + 1}`,
    idiom: `sample idiom ${idx + 1}`,
    level: idx % 4 === 0 ? 'C1' : idx % 3 === 0 ? 'A2' : 'B2',
    topic: idx % 2 === 0 ? 'Love and relationships' : 'Work',
    example: `Example using sample idiom ${idx + 1}.`,
    meaning: `meaning for sample idiom ${idx + 1}`,
    similar: idx === 0 ? 'get married' : '',
    register: 'informal',
    quiz:
      idx === 0
        ? {
            options: [
              'meaning for sample idiom 1',
              'unrelated option A',
              'unrelated option B',
              'unrelated option C',
            ],
            correctIndex: 0,
            explanation: '"Sample idiom 1" means: meaning for sample idiom 1.',
          }
        : undefined,
    translations: {
      tr: {
        meaning: `örnek deyim ${idx + 1} anlamı`,
        example: `örnek deyim ${idx + 1} cümlesi`,
        explanation: `"Sample idiom ${idx + 1}" deyimi Türkçe açıklaması.`,
      },
    },
  },
}));

describe('Supabase idiom mapping, localization, and daily selection', () => {
  it('maps Supabase rows (including fallback quiz and bigint/string archived filtering)', () => {
    const rowsWithArchived: SupabaseIdiomRow[] = [
      ...SAMPLE_ROWS.map((row) => ({ ...row, status: 1 })),
      {
        id: 998,
        status: -1,
        data: {
          url: 'https://englishcue.app/idioms/inactive-bigint',
          idiom: 'inactive bigint',
          meaning: 'should be excluded',
        },
      },
      {
        id: 999,
        status: 'archived',
        data: {
          url: 'https://englishcue.app/idioms/archived-one',
          idiom: 'archived one',
          meaning: 'should be excluded',
        },
      },
    ];

    const idioms = mapSupabaseRowsToIdioms(rowsWithArchived);
    expect(idioms).toHaveLength(12);
    expect(idioms.find((i) => i.id === 'inactive-bigint')).toBeUndefined();
    expect(idioms.find((i) => i.id === 'archived-one')).toBeUndefined();

    const first = idioms[0]!;
    expect(first.id).toBe('sample-idiom-1');
    expect(first.expression).toBe('Sample idiom 1');
    expect(first.examPack).toBe('toefl-ielts');
    expect(first.quiz.options).toHaveLength(4);

    // Row without quiz receives generated 4-option fallback
    const second = idioms[1]!;
    expect(second.quiz.options).toHaveLength(4);
    expect(second.quiz.options[second.quiz.correctIndex]).toBe(second.definition);
  });

  it('resolves localized explanations with English fallback', () => {
    const idioms: Idiom[] = mapSupabaseRowsToIdioms(SAMPLE_ROWS);
    const first = idioms[0]!;

    const enView = getLocalizedIdiomView(first, 'en');
    expect(enView.translatedMeaning).toBeUndefined();
    expect(enView.translatedExample).toBeUndefined();
    expect(enView.quizExplanation).toBe(first.quiz.explanation);

    const trView = getLocalizedIdiomView(first, 'tr');
    expect(trView.translatedMeaning).toBe('örnek deyim 1 anlamı');
    expect(trView.translatedExample).toBe('örnek deyim 1 cümlesi');
    expect(trView.quizExplanation).toContain('Türkçe açıklaması');

    const esFallback = getLocalizedIdiomView(first, 'es');
    expect(esFallback.translatedMeaning).toBeUndefined();
    expect(esFallback.quizExplanation).toBe(first.quiz.explanation);
  });

  it('returns the exact same idiom for the same local calendar day', () => {
    const idioms = mapSupabaseRowsToIdioms(SAMPLE_ROWS);
    const morning = new Date(2026, 11, 8, 8, 15, 0);
    const night = new Date(2026, 11, 8, 23, 45, 0);

    expect(toLocalDateKey(morning)).toBe(toLocalDateKey(night));
    expect(getDailyIdiom(morning, idioms)?.id).toBe(getDailyIdiom(night, idioms)?.id);
  });

  it('advances to a different idiom on the next calendar day without consecutive repeats', () => {
    const idioms = mapSupabaseRowsToIdioms(SAMPLE_ROWS);
    let prevId = getDailyIdiom(new Date(2026, 0, 1), idioms)?.id;

    for (let day = 2; day <= 30; day++) {
      const currentId = getDailyIdiom(new Date(2026, 0, day), idioms)?.id;
      expect(currentId).toBeTruthy();
      expect(currentId).not.toBe(prevId);
      prevId = currentId;
    }

    expect(getDailyIdiomIndex(idioms.length, new Date(2026, 0, 1))).toBeGreaterThanOrEqual(0);
  });

  it('switches to a different idiom and builds a 7-item weekly quiz list', () => {
    const idioms = mapSupabaseRowsToIdioms(SAMPLE_ROWS);
    const first = idioms[0]!;
    const switched = getNextSwitchIdiom(first.id, idioms);
    expect(switched?.id).not.toBe(first.id);

    const weekly = getWeeklyQuizIdioms(
      [
        { date: '2026-12-10', idiomId: idioms[0]!.id },
        { date: '2026-12-11', idiomId: idioms[1]!.id },
      ],
      idioms,
      new Date(2026, 11, 12),
    );
    expect(weekly).toHaveLength(7);
    expect(new Set(weekly.map((w) => w.id)).size).toBe(7);
  });

  it('merges local and remote user progress without losing favorites or history', () => {
    const merged = mergeUserProgress(
      {
        favorite_ids: ['tie-the-knot'],
        quiz_stats: { answeredIds: ['tie-the-knot'], correctCount: 1, totalAttempts: 1 },
        learning_history: [{ date: '2026-12-14', idiomId: 'tie-the-knot' }],
        settings: { theme: 'light', learningLanguage: 'tr', dailyReminder: false },
      },
      {
        favorite_ids: ['break-the-ice', 'tie-the-knot'],
        quiz_stats: { answeredIds: ['break-the-ice'], correctCount: 2, totalAttempts: 3 },
        learning_history: [{ date: '2026-12-13', idiomId: 'break-the-ice' }],
        settings: { theme: 'dark', learningLanguage: 'en', dailyReminder: true },
      },
    );

    expect(merged.favorite_ids).toEqual(['break-the-ice', 'tie-the-knot']);
    expect(merged.quiz_stats.answeredIds).toEqual(['break-the-ice', 'tie-the-knot']);
    expect(merged.quiz_stats.correctCount).toBe(2);
    expect(merged.quiz_stats.totalAttempts).toBe(3);
    expect(merged.learning_history).toHaveLength(2);
    expect(merged.settings.theme).toBe('dark');
  });
});
