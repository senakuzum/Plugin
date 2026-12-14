import React, { useState } from 'react';
import { getLocalizedIdiomView } from '../services/daily-idiom';
import type { Idiom, LearningLanguage } from '../types/idiom';

interface WeeklyQuizProps {
  idioms: Idiom[];
  language: LearningLanguage;
  daysTracked: number;
  onComplete: (correctCount: number, totalCount: number) => void;
  onBack: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const WeeklyQuiz: React.FC<WeeklyQuizProps> = ({
  idioms,
  language,
  daysTracked,
  onComplete,
  onBack,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const current = idioms[stepIndex];
  const total = idioms.length;

  if (!current || finished) {
    const pct = total > 0 ? Math.round((score / total) * 100) : 0;
    return (
      <section className="journal-card" aria-label="Weekly Quiz Summary">
        <div className="subview-header">
          <span className="eyebrow">WEEKLY REVIEW COMPLETE</span>
          <span className="level-pill">{pct}%</span>
        </div>

        <h2 className="subview-title" style={{ marginBottom: '6px' }}>
          You scored {score} out of {total}
        </h2>

        <p className="idiom-definition">
          {pct >= 80
            ? 'Strong retention this week. These expressions are ready for real conversations and essays.'
            : 'Good effort. Reviewing missed idioms in your Favorites will lock them in for next week.'}
        </p>

        <div className="quiz-explanation">
          Weekly streak tracked: <strong>{Math.min(7, daysTracked)} / 7 days</strong>
        </div>

        <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'space-between' }}>
          <button
            type="button"
            className="text-link-btn"
            onClick={() => {
              setStepIndex(0);
              setSelectedOption(null);
              setScore(0);
              setFinished(false);
            }}
          >
            Retake Weekly Quiz
          </button>
          <button type="button" className="text-link-btn" onClick={onBack}>
            ← Back to Today
          </button>
        </div>
      </section>
    );
  }

  const answered = selectedOption !== null;
  const isCorrect = selectedOption === current.quiz.correctIndex;

  const handleSelect = (idx: number) => {
    if (answered) return;
    setSelectedOption(idx);
    if (idx === current.quiz.correctIndex) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    if (stepIndex + 1 >= total) {
      setFinished(true);
      onComplete(score, total);
      return;
    }
    setStepIndex((prev) => prev + 1);
    setSelectedOption(null);
  };

  return (
    <section className="journal-card" aria-label="Weekly Review Quiz">
      <div className="subview-header">
        <span className="eyebrow">
          WEEKLY REVIEW · {stepIndex + 1}/{total}
        </span>
        <span className="header-date">Score: {score}</span>
      </div>

      <h2 className="subview-title" style={{ marginBottom: '6px' }}>
        What does “{current.expression}” mean?
      </h2>

      <div className="quiz-options">
        {current.quiz.options.map((option, idx) => {
          let cls = 'quiz-option';
          if (answered) {
            if (idx === current.quiz.correctIndex) cls += ' correct';
            else if (idx === selectedOption) cls += ' wrong';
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
          {getLocalizedIdiomView(current, language).quizExplanation}
        </div>
      )}

      <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'space-between' }}>
        <button type="button" className="text-link-btn" onClick={onBack}>
          ← Exit
        </button>
        {answered && (
          <button type="button" className="btn-primary-inline" onClick={handleNext}>
            {stepIndex + 1 >= total ? 'See Weekly Result →' : 'Next Question →'}
          </button>
        )}
      </div>
    </section>
  );
};
