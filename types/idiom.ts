export type DifficultyLevel = 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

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

export type LearningLanguage = 'en' | 'tr' | (string & {});

export interface IdiomTranslation {
  meaning?: string;
  example?: string;
  explanation?: string;
}

export interface IdiomQuiz {
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface Idiom {
  id: string;
  expression: string;
  pronunciation?: string;
  definition: string;
  example: string;
  level: DifficultyLevel;
  topic: string;
  register?: string;
  similar?: string;
  url?: string;
  category: IdiomCategory;
  illustration: IllustrationKey;
  examPack?: ExamPack;
  translations?: Record<string, IdiomTranslation>;
  quiz: IdiomQuiz;
}

export interface SupabaseIdiomData {
  url?: string;
  idiom: string;
  level?: string;
  topic?: string;
  example?: string;
  meaning?: string;
  similar?: string;
  register?: string;
  pronunciation?: string;
  examPack?: ExamPack;
  quiz?: {
    options?: string[];
    correctIndex?: number;
    explanation?: string;
  };
  translations?: Record<string, IdiomTranslation>;
}

export interface SupabaseIdiomRow {
  id: string | number;
  data: SupabaseIdiomData;
  status?: number | string | null;
  created_at?: string;
  updated_at?: string;
}

export type ThemePreference = 'light' | 'dark' | 'system';

export interface UserSettings {
  theme: ThemePreference;
  learningLanguage: LearningLanguage;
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
