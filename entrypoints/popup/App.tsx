import { useEffect, useMemo, useState } from 'react';
import { ActionButtons } from '../../components/ActionButtons';
import { ExampleCard } from '../../components/ExampleCard';
import { Favorites } from '../../components/Favorites';
import { Header } from '../../components/Header';
import { IdiomCard } from '../../components/IdiomCard';
import { Quiz } from '../../components/Quiz';
import { Settings } from '../../components/Settings';
import {
  formatHeaderDate,
  getAllIdioms,
  getDailyIdiom,
  getDailyIdiomIndex,
  getIdiomByIndex,
} from '../../services/daily-idiom';
import { speakIdiom } from '../../services/pronunciation';
import {
  DEFAULT_QUIZ_STATS,
  DEFAULT_SETTINGS,
  loadFavorites,
  loadQuizStats,
  loadSettings,
  resetLearningProgress,
  saveFavorites,
  saveQuizStats,
  saveSettings,
} from '../../services/storage';
import type { ActiveView, Idiom, QuizStats, UserSettings } from '../../types/idiom';

export default function App() {
  const allIdioms = useMemo(() => getAllIdioms(), []);
  const officialDailyIdiom = useMemo(() => getDailyIdiom(), []);
  const officialIndex = useMemo(
    () => getDailyIdiomIndex(allIdioms.length),
    [allIdioms.length],
  );
  const dateLabel = useMemo(() => formatHeaderDate(), []);

  const [view, setView] = useState<ActiveView>('today');
  const [previewOffset, setPreviewOffset] = useState(0);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [quizStats, setQuizStats] = useState<QuizStats>(DEFAULT_QUIZ_STATS);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    void (async () => {
      const [favs, loadedSettings, loadedStats] = await Promise.all([
        loadFavorites(),
        loadSettings(),
        loadQuizStats(),
      ]);
      setFavoriteIds(favs);
      setSettings(loadedSettings);
      setQuizStats(loadedStats);
    })();
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
    } else {
      root.setAttribute('data-theme', settings.theme);
    }
  }, [settings.theme]);

  const activeIdiom: Idiom = useMemo(() => {
    if (previewOffset === 0) return officialDailyIdiom;
    return getIdiomByIndex(officialIndex + previewOffset);
  }, [officialDailyIdiom, officialIndex, previewOffset]);

  const isPreviewMode = previewOffset !== 0;
  const isFavorite = favoriteIds.includes(activeIdiom.id);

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

  const handleUpdateSettings = async (next: UserSettings) => {
    setSettings(next);
    await saveSettings(next);
  };

  const handleResetProgress = async () => {
    await resetLearningProgress();
    setFavoriteIds([]);
    setQuizStats(DEFAULT_QUIZ_STATS);
  };

  const handleSelectFavoriteIdiom = (idiom: Idiom) => {
    const targetIdx = allIdioms.findIndex((item) => item.id === idiom.id);
    if (targetIdx >= 0) {
      setPreviewOffset(targetIdx - officialIndex);
      setView('today');
    }
  };

  return (
    <div className="journal-shell">
      <Header
        dateLabel={dateLabel}
        onGoHome={() => {
          setPreviewOffset(0);
          setView('today');
        }}
        onOpenSettings={() => setView('settings')}
      />

      {view === 'today' && (
        <>
          {isPreviewMode && (
            <div className="preview-banner">
              <span>Previewing discovery idiom</span>
              <button
                type="button"
                className="text-link-btn"
                onClick={() => setPreviewOffset(0)}
              >
                Back to Today
              </button>
            </div>
          )}

          <IdiomCard idiom={activeIdiom} isPreviewMode={isPreviewMode} />

          <ExampleCard
            expression={activeIdiom.expression}
            example={activeIdiom.example}
            exampleTranslation={activeIdiom.exampleTranslation}
          />

          <ActionButtons
            isFavorite={isFavorite}
            isSpeaking={isSpeaking}
            onToggleFavorite={handleToggleFavorite}
            onSpeak={handleSpeak}
            onOpenQuiz={() => setView('quiz')}
            onPreviewNext={() => setPreviewOffset((prev) => prev + 1)}
          />
        </>
      )}

      {view === 'favorites' && (
        <Favorites
          idioms={allIdioms}
          favoriteIds={favoriteIds}
          onSelectIdiom={handleSelectFavoriteIdiom}
          onRemoveFavorite={handleRemoveFavorite}
          onBack={() => setView('today')}
        />
      )}

      {view === 'quiz' && (
        <Quiz
          idiom={activeIdiom}
          stats={quizStats}
          onRecordAnswer={handleRecordQuiz}
          onBack={() => setView('today')}
        />
      )}

      {view === 'settings' && (
        <Settings
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onResetProgress={handleResetProgress}
          onBack={() => setView('today')}
        />
      )}

      <footer className="journal-footer">
        <span>
          Your daily dose of English · {quizStats.answeredIds.length}/{allIdioms.length} practiced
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
            className={`footer-link ${view === 'settings' ? 'active' : ''}`}
            onClick={() => setView('settings')}
          >
            Settings
          </button>
        </nav>
      </footer>
    </div>
  );
}
