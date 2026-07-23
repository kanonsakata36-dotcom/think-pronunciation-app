"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Logo } from "@/components/layout/Logo";
import { getDashboardStats } from "@/lib/storage";
import { getPracticeContent } from "@/data/practiceContent";
import type { DashboardStats } from "@/types/practice";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    setStats(getDashboardStats());
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div
        className="bg-brand-navy px-4 pb-8 pt-4"
        style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 16px)" }}
      >
        <div className="flex items-center justify-between">
          <Logo />
        </div>
        <h1 className="mt-3 text-2xl font-bold text-white">ダッシュボード</h1>
        <p className="mt-1 text-sm text-cyan-200">あなたの練習記録</p>
      </div>

      <div className="px-4 -mt-4">
        {stats === null ? (
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-3xl bg-gray-200" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <StatCard label="総練習回数" value={stats.totalSessions} unit="回" emoji="📚" />
            <StatCard label="平均スコア" value={stats.averageScore} unit="点" emoji="📊" />
            <StatCard label="最高スコア" value={stats.bestScore} unit="点" emoji="🏆" />
            <StatCard label="連続練習" value={stats.streakDays} unit="日" emoji="🔥" />
          </div>
        )}

        {/* Practice CTA */}
        <Link href="/practice" className="block mt-4">
          <div className="flex items-center justify-between rounded-3xl bg-brand-cyan px-6 py-5 shadow-lg text-white">
            <div>
              <p className="text-sm font-medium text-cyan-100">今日も練習しよう</p>
              <p className="text-xl font-bold">発音練習を始める →</p>
            </div>
            <span className="text-4xl">🎤</span>
          </div>
        </Link>

        {/* Recent sessions */}
        {stats && stats.recentSessions.length > 0 && (
          <div className="mt-6">
            <h2 className="mb-3 text-base font-bold text-gray-700">最近の練習履歴</h2>
            <div className="flex flex-col gap-2">
              {stats.recentSessions.slice(0, 5).map((session, i) => {
                const content = getPracticeContent(session.contentId);
                return (
                  <Card key={session._id ?? i} className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="truncate text-sm font-medium text-gray-800">
                          {session.targetText}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {content?.category ?? ""} ·{" "}
                          {new Date(session.createdAt).toLocaleDateString("ja-JP")}
                        </p>
                      </div>
                      <ScoreBadge score={session.score} />
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {stats && stats.totalSessions === 0 && (
          <div className="mt-8 text-center">
            <p className="text-4xl mb-3">🎯</p>
            <p className="text-gray-500 font-medium">まだ練習履歴がありません</p>
            <p className="text-sm text-gray-400 mt-1">上のボタンから最初の練習を始めましょう！</p>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, unit, emoji }: { label: string; value: number; unit: string; emoji: string }) {
  return (
    <Card className="flex flex-col gap-1">
      <span className="text-xl">{emoji}</span>
      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-black text-brand-navy">{value}</span>
        <span className="text-xs text-gray-400">{unit}</span>
      </div>
      <span className="text-xs font-medium text-gray-500">{label}</span>
    </Card>
  );
}

function ScoreBadge({ score }: { score: number }) {
  const color =
    score >= 90 ? "bg-green-100 text-green-700" :
    score >= 70 ? "bg-blue-100 text-blue-700" :
    score >= 50 ? "bg-amber-100 text-amber-700" :
    "bg-red-100 text-red-600";
  return (
    <span className={`ml-3 shrink-0 rounded-full px-3 py-1 text-sm font-bold ${color}`}>
      {score}点
    </span>
  );
}
