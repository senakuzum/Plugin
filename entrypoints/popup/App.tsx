import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { ActionButtons } from '../../components/ActionButtons';
import { AuthGate } from '../../components/AuthGate';
import { ExampleCard } from '../../components/ExampleCard';
import { Favorites } from '../../components/Favorites';
import { Header } from '../../components/Header';
import { IdiomCard } from '../../components/IdiomCard';
import { ProUpgrade } from '../../components/ProUpgrade';
import { Quiz } from '../../components/Quiz';
import { Settings } from '../../components/Settings';
import { WeeklyQuiz } from '../../components/WeeklyQuiz';
import {
  getVerifiedAuthUser,
  signOutAuth,
  subscribeAuthState,
} from '../../services/auth';
import {
  formatHeaderDate,
  getDailyIdiom,
  getIdiomById,
  getNextSwitchIdiom,
  getWeeklyQuizIdioms,
  toLocalDateKey,
} from '../../services/daily-idiom';
import { getCachedIdioms, syncIdiomsFromSupabase } from '../../services/idiom-sync';
import { speakIdiom } from '../../services/pronunciation';
import {
  DEFAULT_ENTITLEMENT,
  DEFAULT_QUIZ_STATS,
  DEFAULT_SETTINGS,
  loadDailySelection,
  loadEntitlement,
  loadFavorites,
  loadLearningHistory,
  loadQuizStats,
  loadSettings,
  recordDailyLearning,
  resetLearningProgress,
  saveDailySelection,
  saveEntitlement,
  saveFavorites,
  saveQuizStats,
  saveSettings,
} from '../../services/storage';
import {
  loadRemoteUserProgress,
  mergeUserProgress,
  saveRemoteUserProgress,
} from '../../services/user-progress';
import type {
  ActiveView,
  DailySelectionState,
  EntitlementState,
  Idiom,
  LearningHistoryEntry,
  QuizStats,
  UserSettings,
} from '../../types/idiom';

const FREE_DAILY_SWITCH_LIMIT = 2;

const PROTECTED_VIEW_LABELS: Partial<Record<ActiveView, string>> = {
  favorites: 'Favorites',
  quiz: 'Daily Quiz',
  'weekly-quiz': 'Weekly Review Quiz',
  pro: 'TOEFL & IELTS Pro',
};

export default function App() {
  const todayKey = useMemo(() => toLocalDateKey(), []);
  const dateLabel = useMemo(() => formatHeaderDate(), []);

  const [catalog, setCatalog] = useState<Idiom[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authPrompt, setAuthPrompt] = useState<{
    targetView: ActiveView;
    label: string;
  } | null>(null);

  const officialDailyIdiom = useMemo(
    () => getDailyIdiom(new Date(), catalog),
    [catalog],
  );

  const [view, setView] = useState<ActiveView>('today');
  const [dailySelection, setDailySelection] = useState<DailySelectionState>({
    date: todayKey,
    idiomId: '',
    switchesUsed: 0,
  });
  const [history, setHistory] = useState<LearningHistoryEntry[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [quizStats, setQuizStats] = useState<QuizStats>(DEFAULT_QUIZ_STATS);
  const [entitlement, setEntitlement] = useState<EntitlementState>(DEFAULT_ENTITLEMENT);
  const [packFilter, setPackFilter] = useState<'all' | 'toefl-ielts'>('all');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [switchLimitReached, setSwitchLimitReached] = useState(false);

  const navigateToView = useCallback(
    (nextView: ActiveView) => {
      const protectedLabel = PROTECTED_VIEW_LABELS[nextView];
      if (protectedLabel && !authUser) {
        setAuthPrompt({ targetView: nextView, label: protectedLabel });
        return;
      }
      setAuthPrompt(null);
      setView(nextView);
    },
    [authUser],
  );

  const syncUserProgressOnLogin = useCallback(
    async (
      user: User,
      localFavs: string[],
      localStats: QuizStats,
      localHistory: LearningHistoryEntry[],
      localSettings: UserSettings,
    ) => {
      const remote = await loadRemoteUserProgress(user.id);
      const merged = mergeUserProgress(
        {
          favorite_ids: localFavs,
          quiz_stats: localStats,
          learning_history: localHistory,
          settings: localSettings,
        },
        remote,
      );

      setFavoriteIds(merged.favorite_ids);
      setQuizStats(merged.quiz_stats);
      setHistory(merged.learning_history);
      setSettings(merged.settings);

      await Promise.all([
        saveFavorites(merged.favorite_ids),
        saveQuizStats(merged.quiz_stats),
        saveSettings(merged.settings),
        saveRemoteUserProgress(user.id, merged),
      ]);
    },
    [],
  );

  const resolveSelectionForCatalog = useCallback(
    async (nextCatalog: Idiom[], existingSelection: DailySelectionState | null) => {
      const todayOfficial = getDailyIdiom(new Date(), nextCatalog);
      if (!todayOfficial) return;

      let activeSelection: DailySelectionState;
      if (
        existingSelection &&
        existingSelection.date === todayKey &&
        getIdiomById(existingSelection.idiomId, nextCatalog)
      ) {
        activeSelection = existingSelection;
      } else {
        activeSelection = {
          date: todayKey,
          idiomId: todayOfficial.id,
          switchesUsed: 0,
        };
        await saveDailySelection(activeSelection);
      }

      setDailySelection(activeSelection);
      const updatedHistory = await recordDailyLearning(todayKey, activeSelection.idiomId);
      setHistory((prev) => (updatedHistory.length > 0 ? updatedHistory : prev));
    },
    [todayKey],
  );

  const loadFromSupabase = useCallback(async () => {
    setIsLoading(true);
    setSyncError(null);

    const [
      cachedCatalog,
      favs,
      loadedSettings,
      loadedStats,
      loadedSelection,
      loadedEntitlement,
      loadedHistory,
      verifiedUser,
    ] = await Promise.all([
      getCachedIdioms(),
      loadFavorites(),
      loadSettings(),
      loadQuizStats(),
      loadDailySelection(),
      loadEntitlement(),
      loadLearningHistory(),
      getVerifiedAuthUser(),
    ]);

    setFavoriteIds(favs);
    setSettings(loadedSettings);
    setQuizStats(loadedStats);
    setEntitlement(loadedEntitlement);
    setHistory(loadedHistory);
    setAuthUser(verifiedUser);

    if (verifiedUser) {
      await syncUserProgressOnLogin(
        verifiedUser,
        favs,
        loadedStats,
        loadedHistory,
        loadedSettings,
      );
    }

    if (cachedCatalog.length > 0) {
      setCatalog(cachedCatalog);
      await resolveSelectionForCatalog(cachedCatalog, loadedSelection);
      setIsLoading(false);
    }

    const syncResult = await syncIdiomsFromSupabase();
    if (syncResult.idioms.length > 0) {
      setCatalog(syncResult.idioms);
      await resolveSelectionForCatalog(syncResult.idioms, loadedSelection);
      setSyncError(null);
    } else if (cachedCatalog.length === 0) {
      setSyncError(syncResult.error ?? 'Could not load idioms from Supabase.');
    }

    setIsLoading(false);
  }, [resolveSelectionForCatalog, syncUserProgressOnLogin]);

  useEffect(() => {
    void loadFromSupabase();
    return subscribeAuthState((_event, session) => {
      setAuthUser(session?.user ?? null);
    });
  }, [loadFromSupabase]);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
    } else {
      root.setAttribute('data-theme', settings.theme);
    }
  }, [settings.theme]);

  const accessibleCatalog = useMemo(() => {
    if (entitlement.tier === 'free') {
      const general = catalog.filter((item) => item.examPack !== 'toefl-ielts');
      return general.length > 0 ? general : catalog;
    }
    if (packFilter === 'toefl-ielts') {
      const examOnly = catalog.filter((item) => item.examPack === 'toefl-ielts');
      return examOnly.length > 0 ? examOnly : catalog;
    }
    return catalog;
  }, [catalog, entitlement.tier, packFilter]);

  const activeIdiom: Idiom | undefined = useMemo(() => {
    return (
      getIdiomById(dailySelection.idiomId, accessibleCatalog) ??
      accessibleCatalog[0] ??
      officialDailyIdiom
    );
  }, [dailySelection.idiomId, accessibleCatalog, officialDailyIdiom]);

  const isSwitched = Boolean(
    activeIdiom && officialDailyIdiom && activeIdiom.id !== officialDailyIdiom.id,
  );
  const isFavorite = Boolean(activeIdiom && favoriteIds.includes(activeIdiom.id));

  const weeklyIdioms = useMemo(
    () => getWeeklyQuizIdioms(history, catalog),
    [history, catalog],
  );
  const daysTracked = Math.min(7, Math.max(1, history.length));

  const handleToggleFavorite = async () => {
    if (!activeIdiom) return;
    if (!authUser) {
      setAuthPrompt({ targetView: 'favorites', label: 'Favorites' });
      return;
    }
    const next = isFavorite
      ? favoriteIds.filter((id) => id !== activeIdiom.id)
      : [...favoriteIds, activeIdiom.id];
    setFavoriteIds(next);
    await saveFavorites(next);
    await saveRemoteUserProgress(authUser.id, { favorite_ids: next });
  };

  const handleRemoveFavorite = async (id: string) => {
    const next = favoriteIds.filter((item) => item !== id);
    setFavoriteIds(next);
    await saveFavorites(next);
    if (authUser) {
      await saveRemoteUserProgress(authUser.id, { favorite_ids: next });
    }
  };

  const handleSpeak = () => {
    if (!activeIdiom) return;
    speakIdiom(activeIdiom.expression, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  const handleSwitchIdiom = async () => {
    if (!activeIdiom) return;
    if (
      entitlement.tier === 'free' &&
      dailySelection.switchesUsed >= FREE_DAILY_SWITCH_LIMIT
    ) {
      setSwitchLimitReached(true);
      return;
    }

    setSwitchLimitReached(false);
    const nextIdiom = getNextSwitchIdiom(activeIdiom.id, accessibleCatalog);
    if (!nextIdiom) return;

    const nextSelection: DailySelectionState = {
      date: todayKey,
      idiomId: nextIdiom.id,
      switchesUsed: dailySelection.switchesUsed + 1,
    };
    setDailySelection(nextSelection);
    await saveDailySelection(nextSelection);
    const updatedHistory = await recordDailyLearning(todayKey, nextIdiom.id);
    setHistory(updatedHistory);
    if (authUser) {
      await saveRemoteUserProgress(authUser.id, { learning_history: updatedHistory });
    }
  };

  const handleResetToOfficialToday = async () => {
    if (!officialDailyIdiom) return;
    setSwitchLimitReached(false);
    const resetSelection: DailySelectionState = {
      date: todayKey,
      idiomId: officialDailyIdiom.id,
      switchesUsed: dailySelection.switchesUsed,
    };
    setDailySelection(resetSelection);
    await saveDailySelection(resetSelection);
  };

  const handleRecordQuiz = async (idiomId: string, isCorrect: boolean) => {
    const answeredIds = quizStats.answeredIds.includes(idiomId)
      ? quizStats.answeredIds
      : [...quizStats.answeredIds, idiomId];

    const nextStats: QuizStats = {
      answeredIds,
      correctCount: quizStats.correctCount + (isCorrect ? 1 : 0),
      totalAttempts: quizStats.totalAttempts + 1,
    };
    setQuizStats(nextStats);
    await saveQuizStats(nextStats);
    if (authUser) {
      await saveRemoteUserProgress(authUser.id, { quiz_stats: nextStats });
    }
  };

  const handleWeeklyQuizComplete = async (correctCount: number, totalCount: number) => {
    const nextStats: QuizStats = {
      answeredIds: Array.from(
        new Set([...quizStats.answeredIds, ...weeklyIdioms.map((item) => item.id)]),
      ),
      correctCount: quizStats.correctCount + correctCount,
      totalAttempts: quizStats.totalAttempts + totalCount,
    };
    setQuizStats(nextStats);
    await saveQuizStats(nextStats);
    if (authUser) {
      await saveRemoteUserProgress(authUser.id, { quiz_stats: nextStats });
    }
  };

  const handleUpdateSettings = async (next: UserSettings) => {
    setSettings(next);
    await saveSettings(next);
    if (authUser) {
      await saveRemoteUserProgress(authUser.id, { settings: next });
    }
  };

  const handleResetProgress = async () => {
    await resetLearningProgress();
    setFavoriteIds([]);
    setQuizStats(DEFAULT_QUIZ_STATS);
    if (!officialDailyIdiom) return;
    const freshSelection: DailySelectionState = {
      date: todayKey,
      idiomId: officialDailyIdiom.id,
      switchesUsed: 0,
    };
    setDailySelection(freshSelection);
    await saveDailySelection(freshSelection);
    const updatedHistory = await recordDailyLearning(todayKey, officialDailyIdiom.id);
    setHistory(updatedHistory);
    if (authUser) {
      await saveRemoteUserProgress(authUser.id, {
        favorite_ids: [],
        quiz_stats: DEFAULT_QUIZ_STATS,
        learning_history: updatedHistory,
      });
    }
  };

  const handleSelectFavoriteIdiom = async (idiom: Idiom) => {
    const nextSelection: DailySelectionState = {
      date: todayKey,
      idiomId: idiom.id,
      switchesUsed: dailySelection.switchesUsed,
    };
    setDailySelection(nextSelection);
    await saveDailySelection(nextSelection);
    setView('today');
  };

  const handleSelectPack = async (nextPack: 'all' | 'toefl-ielts') => {
    if (nextPack === 'toefl-ielts' && !authUser) {
      setAuthPrompt({ targetView: 'pro', label: 'TOEFL & IELTS Pro' });
      return;
    }
    if (nextPack === 'toefl-ielts' && entitlement.tier === 'free') {
      setView('pro');
      return;
    }
    setPackFilter(nextPack);
    const pool =
      nextPack === 'toefl-ielts'
        ? catalog.filter((item) => item.examPack === 'toefl-ielts')
        : catalog;
    const first = pool[0];
    if (first) {
      const nextSelection: DailySelectionState = {
        date: todayKey,
        idiomId: first.id,
        switchesUsed: dailySelection.switchesUsed,
      };
      setDailySelection(nextSelection);
      await saveDailySelection(nextSelection);
    }
  };

  const handleActivateLicense = async (licenseKey: string) => {
    const next: EntitlementState = {
      tier: 'pro',
      licenseKey,
      activatedAt: new Date().toISOString(),
    };
    setEntitlement(next);
    setSwitchLimitReached(false);
    setPackFilter('toefl-ielts');
    await saveEntitlement(next);

    const firstExamIdiom = catalog.find((item) => item.examPack === 'toefl-ielts');
    if (firstExamIdiom) {
      const nextSelection: DailySelectionState = {
        date: todayKey,
        idiomId: firstExamIdiom.id,
        switchesUsed: dailySelection.switchesUsed,
      };
      setDailySelection(nextSelection);
      await saveDailySelection(nextSelection);
    }
  };

  const handleDeactivateLicense = async () => {
    setEntitlement(DEFAULT_ENTITLEMENT);
    setPackFilter('all');
    await saveEntitlement(DEFAULT_ENTITLEMENT);
  };

  const handleAuthenticated = async (user: User) => {
    setAuthUser(user);
    await syncUserProgressOnLogin(user, favoriteIds, quizStats, history, settings);
    const target = authPrompt?.targetView ?? 'today';
    setAuthPrompt(null);
    setView(target);
  };

  const handleSignOut = async () => {
    await signOutAuth();
    setAuthUser(null);
    if (PROTECTED_VIEW_LABELS[view]) {
      setView('today');
    }
  };

  return (
    <div className="journal-shell">
      <Header
        dateLabel={dateLabel}
        tier={entitlement.tier}
        onOpenPro={() => navigateToView('pro')}
        onGoHome={() => {
          setAuthPrompt(null);
          setView('today');
        }}
        onOpenSettings={() => {
          setAuthPrompt(null);
          setView('settings');
        }}
      />

      {authPrompt ? (
        <AuthGate
          reasonLabel={authPrompt.label}
          onAuthenticated={(user) => void handleAuthenticated(user)}
          onCancel={() => {
            setAuthPrompt(null);
            setView('today');
          }}
        />
      ) : (
        <>
          {view === 'today' && isLoading && !activeIdiom && (
            <section className="journal-card empty-state" aria-live="polite">
              Loading today&apos;s idiom from Supabase…
            </section>
          )}

          {view === 'today' && !isLoading && !activeIdiom && (
            <section className="journal-card empty-state" aria-live="polite">
              <p style={{ margin: '0 0 10px' }}>
                {syncError ?? 'No idioms found in Supabase yet.'}
              </p>
              <button
                type="button"
                className="btn-primary-inline"
                onClick={() => void loadFromSupabase()}
              >
                Retry Connection
              </button>
            </section>
          )}

          {view === 'today' && activeIdiom && (
            <>
              {isSwitched && (
                <div className="preview-banner">
                  <span>
                    Switched for today
                    {entitlement.tier === 'free'
                      ? ` (${Math.max(0, FREE_DAILY_SWITCH_LIMIT - dailySelection.switchesUsed)} left)`
                      : ' (Unlimited)'}
                  </span>
                  <button
                    type="button"
                    className="text-link-btn"
                    onClick={() => void handleResetToOfficialToday()}
                  >
                    Today&apos;s Official
                  </button>
                </div>
              )}

              {switchLimitReached && (
                <div className="preview-banner" style={{ background: 'var(--highlight-butter)' }}>
                  <span>Daily free switch limit reached (2/2)</span>
                  <button
                    type="button"
                    className="text-link-btn"
                    onClick={() => navigateToView('pro')}
                  >
                    Unlock Pro →
                  </button>
                </div>
              )}

              <div className="pack-bar" role="group" aria-label="Idiom Pack">
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    className={`pack-pill ${packFilter === 'all' ? 'active' : ''}`}
                    onClick={() => void handleSelectPack('all')}
                  >
                    General
                  </button>
                  <button
                    type="button"
                    className={`pack-pill ${packFilter === 'toefl-ielts' ? 'active' : ''}`}
                    onClick={() => void handleSelectPack('toefl-ielts')}
                  >
                    {entitlement.tier === 'pro' ? 'TOEFL & IELTS ★' : 'TOEFL & IELTS 🔒'}
                  </button>
                </div>
                <span className="header-date">
                  {entitlement.tier === 'pro'
                    ? 'Unlimited'
                    : `${Math.max(0, FREE_DAILY_SWITCH_LIMIT - dailySelection.switchesUsed)} switches left`}
                </span>
              </div>

              <IdiomCard
                idiom={activeIdiom}
                isSwitched={isSwitched}
                language={settings.learningLanguage}
              />

              <ExampleCard idiom={activeIdiom} language={settings.learningLanguage} />

              <ActionButtons
                isFavorite={isFavorite}
                isSpeaking={isSpeaking}
                onToggleFavorite={() => void handleToggleFavorite()}
                onSpeak={handleSpeak}
                onOpenQuiz={() => navigateToView('quiz')}
                onSwitchIdiom={() => void handleSwitchIdiom()}
              />

              <div className="weekly-strip">
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span>Week: {daysTracked}/7</span>
                  <span className="weekly-dots" aria-hidden="true">
                    {Array.from({ length: 7 }).map((_, i) => (
                      <span
                        key={i}
                        className={`weekly-dot ${i < daysTracked ? 'filled' : ''}`}
                      />
                    ))}
                  </span>
                </div>
                {daysTracked >= 7 ? (
                  <button
                    type="button"
                    className="text-link-btn"
                    onClick={() => navigateToView('weekly-quiz')}
                  >
                    Weekly Quiz →
                  </button>
                ) : (
                  <span className="weekly-locked">Unlocks at 7/7</span>
                )}
              </div>
            </>
          )}

          {view === 'favorites' && authUser && (
            <Favorites
              idioms={catalog}
              favoriteIds={favoriteIds}
              language={settings.learningLanguage}
              onSelectIdiom={(idiom) => void handleSelectFavoriteIdiom(idiom)}
              onRemoveFavorite={(id) => void handleRemoveFavorite(id)}
              onBack={() => setView('today')}
            />
          )}

          {view === 'quiz' && authUser && activeIdiom && (
            <Quiz
              idiom={activeIdiom}
              language={settings.learningLanguage}
              stats={quizStats}
              onRecordAnswer={(id, ok) => void handleRecordQuiz(id, ok)}
              onBack={() => setView('today')}
            />
          )}

          {view === 'weekly-quiz' && authUser && (
            <WeeklyQuiz
              idioms={weeklyIdioms}
              language={settings.learningLanguage}
              daysTracked={daysTracked}
              onComplete={(c, t) => void handleWeeklyQuizComplete(c, t)}
              onBack={() => setView('today')}
            />
          )}

          {view === 'settings' && (
            <Settings
              settings={settings}
              totalIdioms={catalog.length}
              userEmail={authUser?.email ?? null}
              onRequestSignIn={() =>
                setAuthPrompt({ targetView: 'settings', label: 'Account Sync' })
              }
              onSignOut={() => void handleSignOut()}
              onUpdateSettings={(next) => void handleUpdateSettings(next)}
              onResetProgress={() => void handleResetProgress()}
              onBack={() => setView('today')}
            />
          )}

          {view === 'pro' && authUser && (
            <ProUpgrade
              entitlement={entitlement}
              onActivateLicense={(key) => void handleActivateLicense(key)}
              onDeactivate={() => void handleDeactivateLicense()}
              onBack={() => setView('today')}
            />
          )}
        </>
      )}

      <footer className="journal-footer">
        <span>
          {authUser
            ? `${authUser.email} · ${quizStats.answeredIds.length}/${catalog.length} practiced`
            : `Your daily dose of English · ${catalog.length} idioms`}
        </span>
        <nav className="footer-nav" aria-label="Footer navigation">
          <button
            type="button"
            className={`footer-link ${view === 'favorites' ? 'active' : ''}`}
            onClick={() => navigateToView('favorites')}
          >
            {authUser ? `Favorites (${favoriteIds.length})` : 'Favorites 🔒'}
          </button>
          <button
            type="button"
            className={`footer-link ${view === 'pro' ? 'active' : ''}`}
            onClick={() => navigateToView('pro')}
          >
            {entitlement.tier === 'pro' ? 'Pro ★' : authUser ? 'Pro' : 'Pro 🔒'}
          </button>
        </nav>
      </footer>
    </div>
  );
}
