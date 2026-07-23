export type Difficulty = "easy" | "medium" | "hard";
export type ContentType = "phrase" | "sentence";

export interface PracticeContent {
  id: string;
  text: string;
  type: ContentType;
  difficulty: Difficulty;
  targetPhonemes: string[];
  japaneseTip: string;
  category: string;
}

export interface PracticeSession {
  _id?: string;
  userId: string;
  contentId: string;
  targetText: string;
  recognizedText: string;
  score: number;
  feedback: string[];
  tips: string[];
  overallComment: string;
  phonemeIssues: string[];
  attemptNumber: number;
  createdAt: Date;
}

export interface FeedbackResult {
  score: number;
  feedback: string[];
  tips: string[];
  overallComment: string;
  phonemeIssues: string[];
}

export interface PronunciationTip {
  phoneme: string;
  symbol: string;
  title: string;
  emoji: string;
  tonguePosition: string;
  lipShape: string;
  airflow: string;
  commonMistake: string;
  trick: string;
}

export interface DashboardStats {
  totalSessions: number;
  averageScore: number;
  bestScore: number;
  streakDays: number;
  recentSessions: PracticeSession[];
}
