import React, { useMemo, useState } from 'react';
import { getLocalizedIdiomView } from '../services/daily-idiom';
import type { Idiom, LearningLanguage, QuizStats } from '../types/idiom';

interface QuizProps {
  idiom: Idiom;
  language: LearningLanguage;
  stats: QuizStats;
  onRecordAnswer: (idiomId: string, isCorrect: boolean) => void;
  onBack: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const Quiz: React.FC<QuizProps> = ({
  idiom,
  language,
  stats,
  onRecordAnswer,
  onBack,
}) => {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const answered = selectedIndex !== null;
  const localized = useMemo(() => getLocalizedIdiomView(idiom, language), [idiom, language]);

  const isCorrect = useMemo(
    () => selectedIndex !== null && selectedIndex === idiom.quiz.correctIndex,
    [selectedIndex, idiom.quiz.correctIndex],
  );

  const handleSelect = (idx: number) => {
    if (answered) return;
    setSelectedIndex(idx);
    onRecordAnswer(idiom.id, idx === idiom.quiz.correctIndex);
  };

  return (
    <section className="journal-card" aria-label="Idiom Quiz">
      <div className="subview-header">
        <span className="eyebrow">QUICK QUIZ</span>
        <span className="header-date">
          Score: {stats.correctCount}/{stats.totalAttempts}
        </span>
      </div>

      <h2 className="subview-title" style={{ marginBottom: '6px' }}>
        What does “{idiom.expression}” mean?
      </h2>

      <div className="quiz-options">
        {idiom.quiz.options.map((option, idx) => {
          let cls = 'quiz-option';
          if (answered) {
            if (idx === idiom.quiz.correctIndex) cls += ' correct';
            else if (idx === selectedIndex) cls += ' wrong';
          }
          return (
            <button
              key={idx}
              type="button"
              className={cls}
              onClick={() => handleSelect(idx)}
              disabled={answered}
            >
              <strong>{OPTION_LETTERS[idx]}.</strong> {option}
            </button>
          );
        })}
      </div>

      {answered && (
        <div className="quiz-explanation">
          <strong>{isCorrect ? 'Correct! ' : 'Not quite. '}</strong>
          {localized.quizExplanation}
        </div>
      )}

      <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'flex-end' }}>
        <button type="button" className="text-link-btn" onClick={onBack}>
          ← Back to Today's Idiom
        </button>
      </div>
    </section>
  );
};
