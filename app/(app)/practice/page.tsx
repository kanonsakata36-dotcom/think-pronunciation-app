"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { units } from "@/data/units";
import { loadPassedContentIds } from "@/lib/storage";
import { Logo } from "@/components/layout/Logo";
import type { UnitLevel } from "@/types/practice";

const LEVEL_CONFIG: Record<UnitLevel, { label: string; color: string; bg: string; bar: string }> = {
  beginner:     { label: "入門",   color: "text-brand-green",  bg: "bg-green-50",  bar: "bg-brand-green" },
  intermediate: { label: "中級",   color: "text-orange-500",   bg: "bg-orange-50", bar: "bg-orange-400" },
  advanced:     { label: "上級",   color: "text-brand-red",    bg: "bg-red-50",    bar: "bg-brand-red" },
};

export default function PracticeMenuPage() {
  const [passedIds, setPassedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    setPassedIds(loadPassedContentIds());
  }, []);

  return (
    <div className="min-h-screen bg-white pb-24">
      {/* Header */}
      <div
        className="px-4 pt-4 pb-3 border-b border-gray-100"
        style={{ paddingTop: "calc(env(safe-area-inset-top,0px) + 16px)" }}
      >
        <Logo size="sm" />
        <h1 className="mt-3 text-2xl font-black text-gray-900">コース</h1>
        <p className="text-xs text-gray-400 mt-0.5">ユニットを順番に攻略しよう！</p>
      </div>

      <div className="px-4 pt-5 flex flex-col gap-1 max-w-lg mx-auto">
        {units.map((unit, idx) => {
          const cfg = LEVEL_CONFIG[unit.level];
          const passed = unit.contentIds.filter((id) => passedIds.has(id)).length;
          const total = unit.contentIds.length;
          const pct = total > 0 ? Math.round((passed / total) * 100) : 0;
          const isDone = passed === total && total > 0;
          const isStarted = passed > 0 && !isDone;

          // Unit 1は常に解放。それ以降は前のユニットが全クリアで解放
          const prevUnit = idx > 0 ? units[idx - 1] : null;
          const isLocked = prevUnit !== null && !prevUnit.contentIds.every((id) => passedIds.has(id));

          const cardContent = (
            <div className={`rounded-3xl border-2 p-5 transition-all ${
              isLocked
                ? "border-gray-100 bg-gray-50 opacity-60"
                : isDone
                ? "border-brand-green bg-green-50 active:scale-[0.98]"
                : "border-gray-100 bg-white hover:border-gray-200 active:scale-[0.98]"
            }`}>
              <div className="flex items-start gap-4">
                {/* Emoji badge */}
                <div className={`h-16 w-16 shrink-0 rounded-2xl flex items-center justify-center text-3xl ${
                  isLocked ? "bg-gray-100" : cfg.bg
                }`}>
                  {isLocked ? "🔒" : isDone ? "✅" : unit.emoji}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-black text-gray-400">Unit {idx + 1}</span>
                    <span className={`text-xs font-black px-2 py-0.5 rounded-full ${cfg.bg} ${cfg.color}`}>
                      {cfg.label}
                    </span>
                    {isDone && (
                      <span className="text-xs font-black text-brand-green bg-green-100 px-2 py-0.5 rounded-full">
                        完了！
                      </span>
                    )}
                  </div>
                  <p className={`font-black text-lg leading-tight ${isLocked ? "text-gray-400" : "text-gray-900"}`}>
                    {unit.title}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{unit.description}</p>
                </div>
              </div>

              {/* Progress bar */}
              {!isLocked && (
                <div className="mt-4">
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-xs text-gray-400 font-bold">{total}レッスン</span>
                    <span className="text-xs font-black text-gray-600">{passed}/{total} クリア</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-gray-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${cfg.bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )}

              {/* CTA button */}
              <div className="mt-4">
                <div className={`w-full rounded-2xl py-3 text-center text-sm font-black min-h-[44px] flex items-center justify-center ${
                  isLocked
                    ? "bg-gray-200 text-gray-400"
                    : isDone
                    ? "bg-gray-100 text-gray-500"
                    : isStarted
                    ? "bg-brand-green text-white shadow-[0_3px_0_#46A302]"
                    : "bg-brand-navy text-white shadow-[0_3px_0_#0f2040]"
                }`}>
                  {isLocked
                    ? "前のユニットをクリアして解放"
                    : isDone
                    ? "復習する 🔄"
                    : isStarted
                    ? `続きから（${passed + 1}/${total}） →`
                    : "スタート →"}
                </div>
              </div>
            </div>
          );

          return (
            <div key={unit.id} className="flex flex-col items-center">
              {/* Connector line (except first) */}
              {idx > 0 && (
                <div className={`w-0.5 h-4 ${isLocked ? "bg-gray-200" : "bg-brand-green"}`} />
              )}

              {isLocked ? (
                <div className="w-full">{cardContent}</div>
              ) : (
                <Link href={`/practice/unit/${unit.id}`} className="w-full">{cardContent}</Link>
              )}
            </div>
          );
        })}

        {/* Bottom padding for nav */}
        <div className="h-4" />
      </div>
    </div>
  );
}
