import React from 'react';

interface ActionButtonsProps {
  isFavorite: boolean;
  isSpeaking: boolean;
  onToggleFavorite: () => void;
  onSpeak: () => void;
  onOpenQuiz: () => void;
  onSwitchIdiom: () => void;
}

export const ActionButtons: React.FC<ActionButtonsProps> = ({
  isFavorite,
  isSpeaking,
  onToggleFavorite,
  onSpeak,
  onOpenQuiz,
  onSwitchIdiom,
}) => {
  return (
    <div className="action-bar" role="group" aria-label="Idiom Actions">
      <button
        type="button"
        className={`action-btn ${isFavorite ? 'is-active' : ''}`}
        onClick={onToggleFavorite}
        aria-pressed={isFavorite}
      >
        <span aria-hidden="true">{isFavorite ? '★' : '☆'}</span>
        <span>{isFavorite ? 'Saved' : 'Favorite'}</span>
      </button>

      <button
        type="button"
        className={`action-btn ${isSpeaking ? 'is-active' : ''}`}
        onClick={onSpeak}
      >
        <span aria-hidden="true">🔊</span>
        <span>{isSpeaking ? 'Speaking' : 'Listen'}</span>
      </button>

      <button type="button" className="action-btn" onClick={onOpenQuiz}>
        <span aria-hidden="true">✎</span>
        <span>Daily Quiz</span>
      </button>

      <button
        type="button"
        className="action-btn"
        onClick={onSwitchIdiom}
        title="Switch to another idiom for today"
      >
        <span aria-hidden="true">↻</span>
        <span>Switch</span>
      </button>
    </div>
  );
};
