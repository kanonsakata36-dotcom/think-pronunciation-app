"use client";

import { useState } from "react";
import Link from "next/link";
import { practiceContent } from "@/data/practiceContent";
import { Card } from "@/components/ui/Card";
import { Logo } from "@/components/layout/Logo";
import type { Difficulty, ContentType } from "@/types/practice";

const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: "初級",
  medium: "中級",
  hard: "上級",
};

const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  easy: "bg-green-100 text-green-700",
  medium: "bg-amber-100 text-amber-700",
  hard: "bg-red-100 text-red-600",
};

export default function PracticeMenuPage() {
  const [activeType, setActiveType] = useState<ContentType | "all">("all");
  const [activeDifficulty, setActiveDifficulty] = useState<Difficulty | "all">(
    "all"
  );

  const filtered = practiceContent.filter((c) => {
    if (activeType !== "all" && c.type !== activeType) return false;
    if (activeDifficulty !== "all" && c.difficulty !== activeDifficulty)
      return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div
        className="bg-brand-navy px-4 pb-6 pt-4"
        style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 16px)" }}
      >
        <Logo />
        <h1 className="mt-3 text-2xl font-bold text-white">練習メニュー</h1>
        <p className="mt-1 text-sm text-cyan-200">
          練習するコンテンツを選びましょう
        </p>
      </div>

      <div className="px-4 pt-4">
        {/* Type filter */}
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {(["all", "phrase", "sentence"] as const).map((type) => (
            <button
              key={type}
              onClick={() => setActiveType(type)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors min-h-[36px] ${
                activeType === type
                  ? "bg-brand-navy text-white"
                  : "bg-white text-gray-600 border border-gray-200"
              }`}
            >
              {type === "all" ? "すべて" : type === "phrase" ? "フレーズ" : "文章"}
            </button>
          ))}
        </div>

        {/* Difficulty filter */}
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
          {(["all", "easy", "medium", "hard"] as const).map((diff) => (
            <button
              key={diff}
              onClick={() => setActiveDifficulty(diff)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors min-h-[36px] ${
                activeDifficulty === diff
                  ? "bg-brand-cyan text-white"
                  : "bg-white text-gray-600 border border-gray-200"
              }`}
            >
              {diff === "all" ? "すべての難易度" : DIFFICULTY_LABELS[diff]}
            </button>
          ))}
        </div>

        {/* Count */}
        <p className="mb-3 text-sm text-gray-400">{filtered.length}件</p>

        {/* Content list */}
        <div className="flex flex-col gap-3">
          {filtered.map((content) => (
            <Link key={content.id} href={`/practice/${content.id}`}>
              <Card className="transition-all hover:shadow-lg active:scale-98">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-800 leading-tight">
                      {content.text}
                    </p>
                    <p className="mt-1 text-xs text-gray-500 leading-relaxed">
                      {content.japaneseTip}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {content.targetPhonemes.slice(0, 3).map((p) => (
                        <span
                          key={p}
                          className="rounded-full bg-brand-cyan/10 px-2 py-0.5 text-xs font-medium text-brand-cyan"
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                        DIFFICULTY_COLORS[content.difficulty]
                      }`}
                    >
                      {DIFFICULTY_LABELS[content.difficulty]}
                    </span>
                    <span className="text-xs text-gray-400">
                      {content.type === "phrase" ? "フレーズ" : "文章"}
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
