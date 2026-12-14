import React, { useState } from 'react';
import type { LearningLanguage, ThemePreference, UserSettings } from '../types/idiom';

interface SettingsProps {
  settings: UserSettings;
  totalIdioms: number;
  userEmail: string | null;
  onRequestSignIn: () => void;
  onSignOut: () => void;
  onUpdateSettings: (next: UserSettings) => void;
  onResetProgress: () => void;
  onBack: () => void;
}

const THEMES: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

const LANGUAGES: { value: LearningLanguage; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'tr', label: 'Türkçe' },
];

export const Settings: React.FC<SettingsProps> = ({
  settings,
  totalIdioms,
  userEmail,
  onRequestSignIn,
  onSignOut,
  onUpdateSettings,
  onResetProgress,
  onBack,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div className="subview-header">
        <h2 className="subview-title">Settings</h2>
        <button type="button" className="text-link-btn" onClick={onBack}>
          ← Today
        </button>
      </div>

      <div className="journal-card">
        <div className="settings-row">
          <div>
            <div className="settings-label">Account</div>
            <div className="settings-desc">
              {userEmail ? userEmail : 'Sign in to sync Favorites & Quiz progress'}
            </div>
          </div>
          {userEmail ? (
            <button type="button" className="text-link-btn" onClick={onSignOut}>
              Sign Out
            </button>
          ) : (
            <button type="button" className="btn-primary-inline" onClick={onRequestSignIn}>
              Sign In
            </button>
          )}
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-label">Theme</div>
            <div className="settings-desc">Journal appearance</div>
          </div>
          <div className="segmented" role="group" aria-label="Theme">
            {THEMES.map((t) => (
              <button
                key={t.value}
                type="button"
                className={settings.theme === t.value ? 'active' : ''}
                onClick={() => onUpdateSettings({ ...settings, theme: t.value })}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-label">Explanation Language</div>
            <div className="settings-desc">Translations & quiz notes</div>
          </div>
          <div className="segmented" role="group" aria-label="Explanation Language">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.value}
                type="button"
                className={settings.learningLanguage === lang.value ? 'active' : ''}
                onClick={() =>
                  onUpdateSettings({ ...settings, learningLanguage: lang.value })
                }
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-label">Daily Reminder</div>
            <div className="settings-desc">Optional (disabled by default)</div>
          </div>
          <button
            type="button"
            className="icon-trigger"
            style={{ width: 'auto', padding: '0 10px', fontSize: '11.5px', fontWeight: 600 }}
            onClick={() =>
              onUpdateSettings({ ...settings, dailyReminder: !settings.dailyReminder })
            }
            aria-pressed={settings.dailyReminder}
          >
            {settings.dailyReminder ? 'On' : 'Off'}
          </button>
        </div>

        <div className="settings-row">
          <div>
            <div className="settings-label">Learning Progress</div>
            <div className="settings-desc">Clear saved favorites and quiz score</div>
          </div>
          {confirmReset ? (
            <button
              type="button"
              className="text-link-btn"
              style={{ color: 'var(--danger)' }}
              onClick={() => {
                onResetProgress();
                setConfirmReset(false);
              }}
            >
              Confirm Reset
            </button>
          ) : (
            <button
              type="button"
              className="text-link-btn"
              onClick={() => setConfirmReset(true)}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="journal-card" style={{ padding: '12px 16px' }}>
        <div className="eyebrow" style={{ marginBottom: '4px' }}>
          ABOUT DAILY IDIOM
        </div>
        <p className="idiom-turkish" style={{ borderTop: 'none', paddingTop: 0 }}>
          Version 0.1.0 • Synced with Supabase ({totalIdioms} idioms available).
        </p>
      </div>
    </section>
  );
};
