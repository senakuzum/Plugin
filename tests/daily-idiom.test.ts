import { describe, expect, it, vi } from 'vitest';

vi.mock('wxt/browser', () => ({
  browser: undefined,
}));
import {
  getAllIdioms,
  getDailyIdiom,
  getDailyIdiomIndex,
  getNextSwitchIdiom,
  getWeeklyQuizIdioms,
  toLocalDateKey,
} from '../services/daily-idiom';
import { mergeIdiomCatalog } from '../services/idiom-sync';
import type { Idiom } from '../types/idiom';

describe('Daily Idiom dataset and selection algorithm', () => {
  it('contains at least 50 curated idioms including TOEFL/IELTS exam pack', () => {
    const idioms = getAllIdioms();
    expect(idioms.length).toBeGreaterThanOrEqual(50);

    const examIdioms = idioms.filter((item) => item.examPack === 'toefl-ielts');
    expect(examIdioms.length).toBeGreaterThanOrEqual(4);

    for (const item of idioms) {
      expect(item.id).toBeTruthy();
      expect(item.expression).toBeTruthy();
      expect(item.pronunciation).toBeTruthy();
      expect(item.definition).toBeTruthy();
      expect(item.turkishMeaning).toBeTruthy();
      expect(item.example).toBeTruthy();
      expect(item.exampleTranslation).toBeTruthy();
      expect(['B1', 'B2', 'C1', 'C2']).toContain(item.level);
      expect(item.quiz.options).toHaveLength(4);
    }
  });

  it('returns the exact same idiom for the same local calendar day', () => {
    const morning = new Date(2026, 11, 8, 8, 15, 0);
    const night = new Date(2026, 11, 8, 23, 45, 0);

    expect(toLocalDateKey(morning)).toBe(toLocalDateKey(night));
    expect(getDailyIdiom(morning).id).toBe(getDailyIdiom(night).id);
  });

  it('advances to a different idiom on the next calendar day without consecutive repeats', () => {
    const idioms = getAllIdioms();
    let prevId = getDailyIdiom(new Date(2026, 0, 1)).id;

    for (let day = 2; day <= 30; day++) {
      const currentId = getDailyIdiom(new Date(2026, 0, day)).id;
      expect(currentId).not.toBe(prevId);
      prevId = currentId;
    }

    expect(getDailyIdiomIndex(idioms.length, new Date(2026, 0, 1))).toBeGreaterThanOrEqual(0);
  });

  it('switches to a different idiom and builds a 7-item weekly quiz list', () => {
    const idioms = getAllIdioms();
    const first = idioms[0]!;
    const switched = getNextSwitchIdiom(first.id, idioms);
    expect(switched.id).not.toBe(first.id);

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

  it('merges remote synced idioms over bundled catalog by id', () => {
    const idioms = getAllIdioms();
    const updatedFirst: Idiom = {
      ...idioms[0]!,
      definition: 'Updated remote definition for testing.',
    };
    const merged = mergeIdiomCatalog([updatedFirst]);
    expect(merged.find((i) => i.id === updatedFirst.id)?.definition).toBe(
      'Updated remote definition for testing.',
    );
  });
});
