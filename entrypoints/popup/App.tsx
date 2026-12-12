import { useEffect, useMemo, useState } from 'react';
import { ActionButtons } from '../../components/ActionButtons';
import { ExampleCard } from '../../components/ExampleCard';
import { Favorites } from '../../components/Favorites';
import { Header } from '../../components/Header';
import { IdiomCard } from '../../components/IdiomCard';
import { ProUpgrade } from '../../components/ProUpgrade';
import { Quiz } from '../../components/Quiz';
import { Settings } from '../../components/Settings';
import { WeeklyQuiz } from '../../components/WeeklyQuiz';
import {
  formatHeaderDate,
  getAllIdioms,
  getDailyIdiom,
  getIdiomById,
  getNextSwitchIdiom,
  getWeeklyQuizIdioms,
  toLocalDateKey,
} from '../../services/daily-idiom';
import { getSyncedIdioms } from '../../services/idiom-sync';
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

export default function App() {
  const todayKey = useMemo(() => toLocalDateKey(), []);
  const dateLabel = useMemo(() => formatHeaderDate(), []);

  const [catalog, setCatalog] = useState<Idiom[]>(() => getAllIdioms());
  const officialDailyIdiom = useMemo(() => getDailyIdiom(new Date(), catalog), [catalog]);

  const [view, setView] = useState<ActiveView>('today');
  const [dailySelection, setDailySelection] = useState<DailySelectionState>({
    date: todayKey,
    idiomId: officialDailyIdiom.id,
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

  useEffect(() => {
    void (async () => {
      const [
        syncedCatalog,
        favs,
        loadedSettings,
        loadedStats,
        loadedSelection,
        loadedEntitlement,
        loadedHistory,
      ] = await Promise.all([
        getSyncedIdioms(),
        loadFavorites(),
        loadSettings(),
        loadQuizStats(),
        loadDailySelection(),
        loadEntitlement(),
        loadLearningHistory(),
      ]);

      setCatalog(syncedCatalog);
      const todayOfficial = getDailyIdiom(new Date(), syncedCatalog);

      let activeSelection: DailySelectionState;
      if (
        loadedSelection &&
        loadedSelection.date === todayKey &&
        getIdiomById(loadedSelection.idiomId, syncedCatalog)
      ) {
        activeSelection = loadedSelection;
      } else {
        activeSelection = {
          date: todayKey,
          idiomId: todayOfficial.id,
          switchesUsed: 0,
        };
        await saveDailySelection(activeSelection);
      }

      setDailySelection(activeSelection);
      setFavoriteIds(favs);
      setSettings(loadedSettings);
      setQuizStats(loadedStats);
      setEntitlement(loadedEntitlement);

      const updatedHistory = await recordDailyLearning(todayKey, activeSelection.idiomId);
      setHistory(updatedHistory.length > 0 ? updatedHistory : loadedHistory);
    })();
  }, [todayKey]);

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
      return catalog.filter((item) => item.examPack !== 'toefl-ielts');
    }
    if (packFilter === 'toefl-ielts') {
      const examOnly = catalog.filter((item) => item.examPack === 'toefl-ielts');
      return examOnly.length > 0 ? examOnly : catalog;
    }
    return catalog;
  }, [catalog, entitlement.tier, packFilter]);

  const activeIdiom: Idiom = useMemo(() => {
    return (
      getIdiomById(dailySelection.idiomId, accessibleCatalog) ??
      accessibleCatalog[0] ??
      officialDailyIdiom
    );
  }, [dailySelection.idiomId, accessibleCatalog, officialDailyIdiom]);

  const isSwitched = activeIdiom.id !== officialDailyIdiom.id;
  const isFavorite = favoriteIds.includes(activeIdiom.id);

  const weeklyIdioms = useMemo(
    () => getWeeklyQuizIdioms(history, catalog),
    [history, catalog],
  );
  const daysTracked = Math.min(7, Math.max(1, history.length));

  const handleToggleFavorite = async () => {
    const next = isFavorite
      ? favoriteIds.filter((id) => id !== activeIdiom.id)
      : [...favoriteIds, activeIdiom.id];
    setFavoriteIds(next);
    await saveFavorites(next);
  };

  const handleRemoveFavorite = async (id: string) => {
    const next = favoriteIds.filter((item) => item !== id);
    setFavoriteIds(next);
    await saveFavorites(next);
  };

  const handleSpeak = () => {
    speakIdiom(activeIdiom.expression, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  const handleSwitchIdiom = async () => {
    if (
      entitlement.tier === 'free' &&
      dailySelection.switchesUsed >= FREE_DAILY_SWITCH_LIMIT
    ) {
      setSwitchLimitReached(true);
      return;
    }

    setSwitchLimitReached(false);
    const nextIdiom = getNextSwitchIdiom(activeIdiom.id, accessibleCatalog);
    const nextSelection: DailySelectionState = {
      date: todayKey,
      idiomId: nextIdiom.id,
      switchesUsed: dailySelection.switchesUsed + 1,
    };
    setDailySelection(nextSelection);
    await saveDailySelection(nextSelection);
    const updatedHistory = await recordDailyLearning(todayKey, nextIdiom.id);
    setHistory(updatedHistory);
  };

  const handleResetToOfficialToday = async () => {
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
  };

  const handleUpdateSettings = async (next: UserSettings) => {
    setSettings(next);
    await saveSettings(next);
  };

  const handleResetProgress = async () => {
    await resetLearningProgress();
    setFavoriteIds([]);
    setQuizStats(DEFAULT_QUIZ_STATS);
    const freshSelection: DailySelectionState = {
      date: todayKey,
      idiomId: officialDailyIdiom.id,
      switchesUsed: 0,
    };
    setDailySelection(freshSelection);
    await saveDailySelection(freshSelection);
    const updatedHistory = await recordDailyLearning(todayKey, officialDailyIdiom.id);
    setHistory(updatedHistory);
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

  return (
    <div className="journal-shell">
      <Header
        dateLabel={dateLabel}
        tier={entitlement.tier}
        onOpenPro={() => setView('pro')}
        onGoHome={() => setView('today')}
        onOpenSettings={() => setView('settings')}
      />

      {view === 'today' && (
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
                Today's Official
              </button>
            </div>
          )}

          {switchLimitReached && (
            <div className="preview-banner" style={{ background: 'var(--highlight-butter)' }}>
              <span>Daily free switch limit reached (2/2)</span>
              <button
                type="button"
                className="text-link-btn"
                onClick={() => setView('pro')}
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
              {entitlement.tier === 'pro' ? 'Unlimited' : `${Math.max(0, FREE_DAILY_SWITCH_LIMIT - dailySelection.switchesUsed)} switches left`}
            </span>
          </div>

          <IdiomCard idiom={activeIdiom} isSwitched={isSwitched} />

          <ExampleCard
            expression={activeIdiom.expression}
            example={activeIdiom.example}
            exampleTranslation={activeIdiom.exampleTranslation}
          />

          <ActionButtons
            isFavorite={isFavorite}
            isSpeaking={isSpeaking}
            onToggleFavorite={() => void handleToggleFavorite()}
            onSpeak={handleSpeak}
            onOpenQuiz={() => setView('quiz')}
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
                onClick={() => setView('weekly-quiz')}
              >
                Weekly Quiz →
              </button>
            ) : (
              <span className="weekly-locked">Unlocks at 7/7</span>
            )}
          </div>
        </>
      )}

      {view === 'favorites' && (
        <Favorites
          idioms={catalog}
          favoriteIds={favoriteIds}
          onSelectIdiom={(idiom) => void handleSelectFavoriteIdiom(idiom)}
          onRemoveFavorite={(id) => void handleRemoveFavorite(id)}
          onBack={() => setView('today')}
        />
      )}

      {view === 'quiz' && (
        <Quiz
          idiom={activeIdiom}
          stats={quizStats}
          onRecordAnswer={(id, ok) => void handleRecordQuiz(id, ok)}
          onBack={() => setView('today')}
        />
      )}

      {view === 'weekly-quiz' && (
        <WeeklyQuiz
          idioms={weeklyIdioms}
          daysTracked={daysTracked}
          onComplete={(c, t) => void handleWeeklyQuizComplete(c, t)}
          onBack={() => setView('today')}
        />
      )}

      {view === 'settings' && (
        <Settings
          settings={settings}
          onUpdateSettings={(next) => void handleUpdateSettings(next)}
          onResetProgress={() => void handleResetProgress()}
          onBack={() => setView('today')}
        />
      )}

      {view === 'pro' && (
        <ProUpgrade
          entitlement={entitlement}
          onActivateLicense={(key) => void handleActivateLicense(key)}
          onDeactivate={() => void handleDeactivateLicense()}
          onBack={() => setView('today')}
        />
      )}

      <footer className="journal-footer">
        <span>
          Your daily dose of English · {quizStats.answeredIds.length}/{catalog.length} practiced
        </span>
        <nav className="footer-nav" aria-label="Footer navigation">
          <button
            type="button"
            className={`footer-link ${view === 'favorites' ? 'active' : ''}`}
            onClick={() => setView('favorites')}
          >
            Favorites ({favoriteIds.length})
          </button>
          <button
            type="button"
            className={`footer-link ${view === 'pro' ? 'active' : ''}`}
            onClick={() => setView('pro')}
          >
            {entitlement.tier === 'pro' ? 'Pro ★' : 'Pro'}
          </button>
        </nav>
      </footer>
    </div>
  );
}
