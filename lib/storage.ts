"use client";

import type { PracticeSession, DashboardStats } from "@/types/practice";

const STORAGE_KEY = "think_practice_sessions";
const MAX_SESSIONS = 200;

export const PASS_SCORE = 60;

/** スコアがPASS_SCORE以上のセッションがある contentId の集合を返す */
export function loadPassedContentIds(): Set<string> {
  const sessions = loadPracticeSessions();
  const bestScores = new Map<string, number>();
  for (const s of sessions) {
    const prev = bestScores.get(s.contentId) ?? 0;
    if (s.score > prev) bestScores.set(s.contentId, s.score);
  }
  const passed = new Set<string>();
  bestScores.forEach((score, id) => {
    if (score >= PASS_SCORE) passed.add(id);
  });
  return passed;
}

export function savePracticeSession(
  session: Omit<PracticeSession, "_id" | "userId" | "createdAt">
): void {
  if (typeof window === "undefined") return;
  const existing = loadPracticeSessions();
  const newSession: PracticeSession = {
    ...session,
    _id: Math.random().toString(36).slice(2),
    userId: "local",
    createdAt: new Date(),
  };
  const updated = [newSession, ...existing].slice(0, MAX_SESSIONS);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
}

export function loadPracticeSessions(): PracticeSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PracticeSession[];
    // Restore Date objects
    return parsed.map((s) => ({ ...s, createdAt: new Date(s.createdAt) }));
  } catch {
    return [];
  }
}

export function getDashboardStats(): DashboardStats {
  const sessions = loadPracticeSessions();
  const totalSessions = sessions.length;
  const averageScore =
    totalSessions > 0
      ? Math.round(sessions.reduce((sum, s) => sum + s.score, 0) / totalSessions)
      : 0;
  const bestScore =
    totalSessions > 0 ? Math.max(...sessions.map((s) => s.score)) : 0;
  const streakDays = calculateStreak(sessions);

  return {
    totalSessions,
    averageScore,
    bestScore,
    streakDays,
    recentSessions: sessions.slice(0, 10),
  };
}

function calculateStreak(sessions: PracticeSession[]): number {
  if (sessions.length === 0) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const practiceDates = new Set(
    sessions.map((s) => {
      const d = new Date(s.createdAt);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    })
  );
  let streak = 0;
  let current = new Date(today);
  const todayTime = today.getTime();
  const yesterdayTime = todayTime - 86400000;
  if (!practiceDates.has(todayTime) && !practiceDates.has(yesterdayTime)) {
    return 0;
  }
  if (!practiceDates.has(todayTime)) {
    current = new Date(yesterdayTime);
  }
  while (practiceDates.has(current.getTime())) {
    streak++;
    current = new Date(current.getTime() - 86400000);
  }
  return streak;
}
