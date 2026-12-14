import React from 'react';
import { getLocalizedIdiomView } from '../services/daily-idiom';
import type { Idiom, LearningLanguage } from '../types/idiom';

interface ExampleCardProps {
  idiom: Idiom;
  language: LearningLanguage;
}

function renderHighlightedExample(example: string, expression: string): React.ReactNode {
  const escaped = expression.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'i');
  const parts = example.split(regex);

  if (parts.length === 1) {
    return example;
  }

  return parts.map((part, index) =>
    regex.test(part) ? (
      <mark key={index} className="idiom-highlight">
        {part}
      </mark>
    ) : (
      <React.Fragment key={index}>{part}</React.Fragment>
    ),
  );
}

export const ExampleCard: React.FC<ExampleCardProps> = ({ idiom, language }) => {
  const localized = getLocalizedIdiomView(idiom, language);

  return (
    <section className="journal-card" aria-label="Example Sentence">
      <div className="card-eyebrow-row" style={{ marginBottom: '6px' }}>
        <span className="eyebrow">IN CONTEXT</span>
      </div>
      <p className="example-english">
        “{renderHighlightedExample(idiom.example, idiom.expression)}”
      </p>
      {localized.translatedExample && (
        <p className="example-turkish">{localized.translatedExample}</p>
      )}
    </section>
  );
};
