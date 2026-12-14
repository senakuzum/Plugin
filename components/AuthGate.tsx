import React, { useState } from 'react';
import { signInWithEmail, signUpWithEmail } from '../services/auth';
import type { User } from '@supabase/supabase-js';

interface AuthGateProps {
  reasonLabel?: string;
  onAuthenticated: (user: User) => void;
  onCancel: () => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  reasonLabel,
  onAuthenticated,
  onCancel,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setNoticeMsg(null);

    if (!email.trim() || password.length < 6) {
      setErrorMsg('Enter a valid email and a password of at least 6 characters.');
      return;
    }

    setLoading(true);
    const result =
      mode === 'signin'
        ? await signInWithEmail(email, password)
        : await signUpWithEmail(email, password);
    setLoading(false);

    if (result.error) {
      setErrorMsg(result.error);
      return;
    }

    if (result.requiresEmailConfirmation) {
      setNoticeMsg('Account created. Check your inbox to confirm your email, then sign in.');
      setMode('signin');
      return;
    }

    if (result.user) {
      onAuthenticated(result.user);
    }
  };

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div className="subview-header">
        <h2 className="subview-title">
          {mode === 'signin' ? 'Sign In' : 'Create Account'}
        </h2>
        <button type="button" className="text-link-btn" onClick={onCancel}>
          ← Today
        </button>
      </div>

      <div className="journal-card">
        <div className="card-eyebrow-row" style={{ marginBottom: '6px' }}>
          <span className="eyebrow">PROTECTED AREA</span>
        </div>

        <p className="idiom-definition">
          {reasonLabel
            ? `Sign in to access ${reasonLabel} and sync your progress across devices.`
            : 'Sign in to access Favorites, Quizzes, and Pro packs with cloud sync.'}
        </p>

        <div className="segmented" role="tablist" style={{ marginBottom: '12px' }}>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signin'}
            className={mode === 'signin' ? 'active' : ''}
            onClick={() => {
              setMode('signin');
              setErrorMsg(null);
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={mode === 'signup' ? 'active' : ''}
            onClick={() => {
              setMode('signup');
              setErrorMsg(null);
            }}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="license-form">
          <input
            type="email"
            className="search-input"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
          <input
            type="password"
            className="search-input"
            placeholder="Password (min 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            minLength={6}
            required
          />

          {errorMsg && <div className="license-error">{errorMsg}</div>}
          {noticeMsg && <div className="quiz-explanation">{noticeMsg}</div>}

          <button type="submit" className="pro-cta-btn" disabled={loading}>
            {loading
              ? 'Please wait…'
              : mode === 'signin'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>
      </div>
    </section>
  );
};
