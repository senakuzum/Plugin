import React, { useState } from 'react';
import type { EntitlementState } from '../types/idiom';

interface ProUpgradeProps {
  entitlement: EntitlementState;
  onActivateLicense: (licenseKey: string) => void;
  onDeactivate: () => void;
  onBack: () => void;
}

export const ProUpgrade: React.FC<ProUpgradeProps> = ({
  entitlement,
  onActivateLicense,
  onDeactivate,
  onBack,
}) => {
  const [billing, setBilling] = useState<'annual' | 'monthly'>('annual');
  const [licenseInput, setLicenseInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [checkoutNotice, setCheckoutNotice] = useState(false);

  const isPro = entitlement.tier === 'pro';

  const handleActivate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = licenseInput.trim().toUpperCase();
    if (!cleaned.startsWith('IDIOM-PRO-') || cleaned.length < 12) {
      setErrorMsg('Enter a valid key (e.g. IDIOM-PRO-2026 to test).');
      return;
    }
    setErrorMsg(null);
    onActivateLicense(cleaned);
  };

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div className="subview-header">
        <h2 className="subview-title">TOEFL & IELTS Pro</h2>
        <button type="button" className="text-link-btn" onClick={onBack}>
          ← Today
        </button>
      </div>

      <div className="journal-card pro-hero-card">
        <div className="card-eyebrow-row" style={{ marginBottom: '6px' }}>
          <span className="eyebrow">EXAM EDITION · BAND 7.5–9 / 100+</span>
          <span className="level-pill">{isPro ? 'ACTIVE PRO' : 'FREE TIER'}</span>
        </div>

        <h3 className="pro-headline">
          Master high-scoring idioms for TOEFL & IELTS Speaking and Writing.
        </h3>

        <ul className="pro-features">
          <li>Curated C1–C2 academic & conversational exam packs</li>
          <li>Unlimited daily idiom switches (Free: 2 per day)</li>
          <li>7-day Weekly Review Quizzes with retention tracking</li>
          <li>Automatic cloud database sync for new exam sets</li>
        </ul>

        {!isPro && (
          <>
            <div className="pro-plan-grid">
              <button
                type="button"
                className={`pro-plan-option ${billing === 'annual' ? 'selected' : ''}`}
                onClick={() => setBilling('annual')}
              >
                <div className="pro-plan-name">Annual · Save 51%</div>
                <div className="pro-plan-price">$29 / year</div>
              </button>
              <button
                type="button"
                className={`pro-plan-option ${billing === 'monthly' ? 'selected' : ''}`}
                onClick={() => setBilling('monthly')}
              >
                <div className="pro-plan-name">Monthly</div>
                <div className="pro-plan-price">$4.99 / mo</div>
              </button>
            </div>

            <button
              type="button"
              className="pro-cta-btn"
              onClick={() => setCheckoutNotice(true)}
            >
              {billing === 'annual'
                ? 'Continue to Checkout — $29/yr'
                : 'Continue to Checkout — $4.99/mo'}
            </button>

            {checkoutNotice && (
              <div className="quiz-explanation" style={{ marginTop: '6px' }}>
                Checkout connects to LemonSqueezy / ExtensionPay in production. To preview Pro
                features right now, activate with demo key{' '}
                <strong>IDIOM-PRO-2026</strong> below.
              </div>
            )}
          </>
        )}
      </div>

      <div className="journal-card">
        {isPro ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div className="settings-row" style={{ padding: 0, borderBottom: 'none' }}>
              <div>
                <div className="settings-label">License Active</div>
                <div className="settings-desc">{entitlement.licenseKey}</div>
              </div>
              <button type="button" className="text-link-btn" onClick={onDeactivate}>
                Switch to Free
              </button>
            </div>
            <button type="button" className="pro-cta-btn" onClick={onBack}>
              Open TOEFL & IELTS Pack →
            </button>
          </div>
        ) : (
          <form onSubmit={handleActivate} className="license-form">
            <label className="settings-label" htmlFor="license-key-input">
              Already have a license key?
            </label>
            <div className="license-row">
              <input
                id="license-key-input"
                type="text"
                className="search-input"
                placeholder="IDIOM-PRO-2026"
                value={licenseInput}
                onChange={(e) => setLicenseInput(e.target.value)}
              />
              <button type="submit" className="btn-primary-inline">
                Activate
              </button>
            </div>
            {errorMsg && <div className="license-error">{errorMsg}</div>}
          </form>
        )}
      </div>
    </section>
  );
};
