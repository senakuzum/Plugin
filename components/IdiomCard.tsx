import React from 'react';
import { getLocalizedIdiomView } from '../services/daily-idiom';
import type { Idiom, LearningLanguage } from '../types/idiom';
import { IdiomIllustration } from './IdiomIllustration';

interface IdiomCardProps {
  idiom: Idiom;
  isSwitched: boolean;
  language: LearningLanguage;
}

export const IdiomCard: React.FC<IdiomCardProps> = ({
  idiom,
  isSwitched,
  language,
}) => {
  const localized = getLocalizedIdiomView(idiom, language);

  return (
    <section className="journal-card" aria-label="Daily Idiom Card">
      <div className="card-eyebrow-row">
        <span className={`eyebrow ${isSwitched ? 'eyebrow-muted' : ''}`}>
          {isSwitched ? 'SELECTED FOR TODAY' : "TODAY'S IDIOM"}
        </span>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          {idiom.examPack === 'toefl-ielts' && (
            <span className="level-pill" style={{ background: 'var(--highlight-butter)' }}>
              TOEFL / IELTS
            </span>
          )}
          <span className="level-pill">{idiom.level}</span>
        </div>
      </div>

      <div className="idiom-hero">
        <div className="idiom-text-col">
          <h1 className="idiom-expression">{idiom.expression}</h1>
          {(idiom.pronunciation || idiom.topic || idiom.register) && (
            <div className="idiom-ipa">
              {[idiom.pronunciation, idiom.topic, idiom.register]
                .filter(Boolean)
                .join(' · ')}
            </div>
          )}
        </div>
        <IdiomIllustration illustration={idiom.illustration} />
      </div>

      <p className="idiom-definition">{idiom.definition}</p>

      {idiom.similar && (
        <p
          className="idiom-turkish"
          style={{ borderTop: 'none', paddingTop: 0, marginBottom: localized.translatedMeaning ? '6px' : 0 }}
        >
          <strong>Similar:</strong> {idiom.similar}
        </p>
      )}

      {localized.translatedMeaning && (
        <p className="idiom-turkish">
          <strong>{localized.languageTag}:</strong> {localized.translatedMeaning}
        </p>
      )}
    </section>
  );
};
