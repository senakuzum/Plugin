import React from 'react';
import type { PlanTier } from '../types/idiom';

interface HeaderProps {
  dateLabel: string;
  tier: PlanTier;
  onOpenPro: () => void;
  onOpenSettings: () => void;
  onGoHome: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  dateLabel,
  tier,
  onOpenPro,
  onOpenSettings,
  onGoHome,
}) => {
  return (
    <header className="journal-header">
      <button
        type="button"
        className="brand-lockup"
        onClick={onGoHome}
        style={{ border: 'none', background: 'transparent', padding: 0, cursor: 'pointer' }}
        aria-label="Go to Today's Idiom"
      >
        <span className="brand-mark" aria-hidden="true">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
            <path
              d="M4 6.5C4 5.4 4.9 4.5 6 4.5H11V19.5H6C4.9 19.5 4 18.6 4 17.5V6.5Z"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <path
              d="M20 6.5C20 5.4 19.1 4.5 18 4.5H13V19.5H18C19.1 19.5 20 18.6 20 17.5V6.5Z"
              stroke="currentColor"
              strokeWidth="1.8"
            />
          </svg>
        </span>
        <span className="brand-name">DAILY IDIOM</span>
      </button>

      <div className="header-right">
        <span className="header-date">{dateLabel}</span>
        <button
          type="button"
          className={`pro-pill-btn ${tier === 'pro' ? 'is-pro' : ''}`}
          onClick={onOpenPro}
          title="TOEFL & IELTS Pro"
        >
          {tier === 'pro' ? 'PRO' : 'Go Pro'}
        </button>
        <button
          type="button"
          className="icon-trigger"
          onClick={onOpenSettings}
          aria-label="Open Settings"
          title="Settings"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
            <path
              d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
              stroke="currentColor"
              strokeWidth="1.6"
            />
          </svg>
        </button>
      </div>
    </header>
  );
};
