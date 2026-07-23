"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getDashboardStats } from "@/lib/storage";
import { getPracticeContent } from "@/data/practiceContent";
import { Logo } from "@/components/layout/Logo";
import { MascotBear } from "@/components/layout/MascotBear";
import type { DashboardStats } from "@/types/practice";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => { setStats(getDashboardStats()); }, []);

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="px-4 pt-4" style={{ paddingTop: "calc(env(safe-area-inset-top,0px) + 16px)" }}>
        <div className="flex items-center justify-between">
          <Logo size="sm" />
          {stats && (
            <div className="flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1.5">
              <span className="text-lg">🔥</span>
              <span className="text-sm font-black text-orange-500">{stats.streakDays}日</span>
            </div>
          )}
        </div>
      </div>

      <div className="px-4 pt-4 max-w-lg mx-auto">
        {/* Bear greeting */}
        <div className="flex items-end gap-3 mb-6">
          <MascotBear mood="wave" size={90} />
          <div className="mb-4 rounded-2xl rounded-bl-none bg-brand-bear-bg px-4 py-3 flex-1">
            <p className="font-bold text-brand-navy text-sm">
              {stats?.totalSessions === 0
                ? "はじめまして！一緒に練習しよう！"
                : `今日も練習、えらい！\n${stats?.streakDays ?? 0}日連続中だよ！`}
            </p>
          </div>
        </div>

        {/* Stats */}
        {stats === null ? (
          <div className="grid grid-cols-3 gap-3">
            {[1,2,3].map(i => <div key={i} className="h-20 animate-pulse rounded-2xl bg-gray-100" />)}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3 mb-6">
            <StatCard emoji="📚" value={stats.totalSessions} unit="回" label="合計" color="bg-blue-50 text-blue-700" />
            <StatCard emoji="⭐" value={stats.averageScore} unit="点" label="平均" color="bg-yellow-50 text-yellow-700" />
            <StatCard emoji="🏆" value={stats.bestScore} unit="点" label="最高" color="bg-green-50 text-brand-green" />
          </div>
        )}

        {/* Start practice CTA */}
        <Link href="/practice" className="btn-press block w-full mb-6">
          <div className="rounded-2xl bg-brand-green py-4 text-center shadow-[0_4px_0_#46A302]">
            <p className="text-xl font-black text-white">練習する 🎤</p>
          </div>
        </Link>

        {/* Recent history */}
        {stats && stats.recentSessions.length > 0 && (
          <div>
            <h2 className="text-base font-black text-gray-800 mb-3">最近の練習</h2>
            <div className="flex flex-col gap-2">
              {stats.recentSessions.slice(0, 5).map((session, i) => {
                const content = getPracticeContent(session.contentId);
                return (
                  <div key={session._id ?? i}
                    className="flex items-center gap-3 rounded-2xl border-2 border-gray-100 bg-white p-3">
                    <ScoreCircle score={session.score} />
                    <div className="flex-1 min-w-0">
                      <p className="truncate text-sm font-bold text-gray-800">{session.targetText}</p>
                      <p className="text-xs text-gray-400">
                        {content?.category} · {new Date(session.createdAt).toLocaleDateString("ja-JP")}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {stats?.totalSessions === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-400 text-sm">まだ練習記録がないよ。<br />上のボタンで始めよう！</p>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ emoji, value, unit, label, color }: {
  emoji: string; value: number; unit: string; label: string; color: string;
}) {
  return (
    <div className={`rounded-2xl ${color} p-3 text-center`}>
      <p className="text-xl">{emoji}</p>
      <p className="text-2xl font-black">{value}<span className="text-xs font-bold ml-0.5">{unit}</span></p>
      <p className="text-xs font-semibold opacity-70">{label}</p>
    </div>
  );
}

function ScoreCircle({ score }: { score: number }) {
  const color = score >= 70 ? "bg-brand-green text-white" : score >= 50 ? "bg-orange-400 text-white" : "bg-red-400 text-white";
  return (
    <div className={`h-10 w-10 shrink-0 rounded-full flex items-center justify-center text-xs font-black ${color}`}>
      {score}
    </div>
  );
}
