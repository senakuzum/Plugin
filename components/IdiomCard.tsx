import React from 'react';
import type { Idiom } from '../types/idiom';
import { IdiomIllustration } from './IdiomIllustration';

interface IdiomCardProps {
  idiom: Idiom;
  isPreviewMode: boolean;
}

export const IdiomCard: React.FC<IdiomCardProps> = ({ idiom, isPreviewMode }) => {
  return (
    <section className="journal-card" aria-label="Daily Idiom Card">
      <div className="card-eyebrow-row">
        <span className={`eyebrow ${isPreviewMode ? 'eyebrow-muted' : ''}`}>
          {isPreviewMode ? 'DISCOVERY PREVIEW' : "TODAY'S IDIOM"}
        </span>
        <span className="level-pill">{idiom.level}</span>
      </div>

      <div className="idiom-hero">
        <div className="idiom-text-col">
          <h1 className="idiom-expression">{idiom.expression}</h1>
          <div className="idiom-ipa">{idiom.pronunciation}</div>
        </div>
        <IdiomIllustration illustration={idiom.illustration} />
      </div>

      <p className="idiom-definition">{idiom.definition}</p>
      <p className="idiom-turkish">
        <strong>TR:</strong> {idiom.turkishMeaning}
      </p>
    </section>
  );
};
