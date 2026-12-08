import { describe, expect, it } from 'vitest';
import {
  getAllIdioms,
  getDailyIdiom,
  getDailyIdiomIndex,
  toLocalDateKey,
} from '../services/daily-idiom';

describe('Daily Idiom dataset and selection algorithm', () => {
  it('contains at least 50 curated idioms with required fields', () => {
    const idioms = getAllIdioms();
    expect(idioms.length).toBeGreaterThanOrEqual(50);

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
});
