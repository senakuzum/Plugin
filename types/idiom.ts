export type DifficultyLevel = 'B1' | 'B2' | 'C1' | 'C2';

export type IdiomCategory =
  | 'daily-life'
  | 'communication'
  | 'work-business'
  | 'emotions-mindset'
  | 'problem-solving'
  | 'social-culture';

export type IllustrationKey =
  | 'ice-break'
  | 'compass'
  | 'lightbulb'
  | 'bridge'
  | 'weather-cloud'
  | 'hourglass'
  | 'puzzle'
  | 'flame'
  | 'feather'
  | 'anchor'
  | 'scales'
  | 'mountain';

export type ExamPack = 'general' | 'toefl-ielts';

export interface IdiomQuiz {
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface Idiom {
  id: string;
  expression: string;
  pronunciation: string;
  definition: string;
  turkishMeaning: string;
  example: string;
  exampleTranslation: string;
  level: DifficultyLevel;
  category: IdiomCategory;
  illustration: IllustrationKey;
  examPack?: ExamPack;
  quiz: IdiomQuiz;
}

export type ThemePreference = 'light' | 'dark' | 'system';

export interface UserSettings {
  theme: ThemePreference;
  learningLanguage: 'tr';
  dailyReminder: boolean;
}

export interface QuizStats {
  answeredIds: string[];
  correctCount: number;
  totalAttempts: number;
}

export interface DailySelectionState {
  date: string;
  idiomId: string;
  switchesUsed: number;
}

export interface LearningHistoryEntry {
  date: string;
  idiomId: string;
}

export type PlanTier = 'free' | 'pro';

export interface EntitlementState {
  tier: PlanTier;
  licenseKey: string | null;
  activatedAt: string | null;
}

export type ActiveView =
  | 'today'
  | 'favorites'
  | 'quiz'
  | 'weekly-quiz'
  | 'settings'
  | 'pro';
