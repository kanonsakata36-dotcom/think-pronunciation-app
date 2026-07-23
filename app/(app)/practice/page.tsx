"use client";

import { useState } from "react";
import Link from "next/link";
import { practiceContent } from "@/data/practiceContent";
import { Logo } from "@/components/layout/Logo";
import type { Difficulty, ContentType } from "@/types/practice";

const DIFFICULTY_CONFIG: Record<Difficulty, { label: string; stars: number; color: string }> = {
  easy:   { label: "初級", stars: 1, color: "text-brand-green" },
  medium: { label: "中級", stars: 2, color: "text-orange-500" },
  hard:   { label: "上級", stars: 3, color: "text-brand-red" },
};

export default function PracticeMenuPage() {
  const [activeType, setActiveType] = useState<ContentType | "all">("all");
  const [activeDifficulty, setActiveDifficulty] = useState<Difficulty | "all">("all");

  const filtered = practiceContent.filter((c) => {
    if (activeType !== "all" && c.type !== activeType) return false;
    if (activeDifficulty !== "all" && c.difficulty !== activeDifficulty) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="px-4 pt-4 border-b border-gray-100 pb-3"
        style={{ paddingTop: "calc(env(safe-area-inset-top,0px) + 16px)" }}>
        <Logo size="sm" />
        <h1 className="mt-3 text-2xl font-black text-gray-900">練習を選ぼう</h1>
      </div>

      <div className="px-4 pt-3">
        {/* Type tabs */}
        <div className="flex gap-2 mb-3">
          {(["all", "phrase", "sentence"] as const).map((type) => (
            <button key={type} onClick={() => setActiveType(type)}
              className={`flex-1 rounded-xl py-2.5 text-sm font-black transition-all min-h-[44px] ${
                activeType === type
                  ? "bg-brand-navy text-white shadow-[0_3px_0_#0f2040]"
                  : "bg-gray-100 text-gray-500"
              }`}>
              {type === "all" ? "すべて" : type === "phrase" ? "フレーズ" : "文章"}
            </button>
          ))}
        </div>

        {/* Difficulty tabs */}
        <div className="flex gap-2 mb-4">
          {(["all", "easy", "medium", "hard"] as const).map((diff) => (
            <button key={diff} onClick={() => setActiveDifficulty(diff)}
              className={`flex-1 rounded-xl py-2 text-xs font-bold transition-all min-h-[36px] ${
                activeDifficulty === diff
                  ? "bg-brand-cyan text-white"
                  : "bg-gray-100 text-gray-500"
              }`}>
              {diff === "all" ? "全部" : diff === "easy" ? "⭐ 初級" : diff === "medium" ? "⭐⭐ 中級" : "⭐⭐⭐ 上級"}
            </button>
          ))}
        </div>

        <p className="text-xs text-gray-400 mb-3">{filtered.length}個のレッスン</p>

        {/* Content cards */}
        <div className="flex flex-col gap-3">
          {filtered.map((content) => {
            const cfg = DIFFICULTY_CONFIG[content.difficulty];
            return (
              <Link key={content.id} href={`/practice/${content.id}`}>
                <div className="btn-press flex items-center gap-4 rounded-2xl border-2 border-gray-100 bg-white p-4 hover:border-brand-cyan active:border-brand-cyan">
                  {/* Icon */}
                  <div className="h-14 w-14 shrink-0 rounded-2xl bg-brand-bear-bg flex items-center justify-center text-2xl">
                    {content.type === "phrase" ? "💬" : "📝"}
                  </div>
                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <p className="font-black text-gray-900 text-base leading-snug line-clamp-1">{content.text}</p>
                    <p className="text-xs text-gray-500 mt-0.5 leading-relaxed line-clamp-1">{content.japaneseTip}</p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <span className={`text-xs font-black ${cfg.color}`}>
                        {"⭐".repeat(cfg.stars)} {cfg.label}
                      </span>
                      <span className="text-gray-300">·</span>
                      {content.targetPhonemes.slice(0, 2).map((p) => (
                        <span key={p} className="rounded-full bg-brand-bear-bg px-2 py-0.5 text-xs font-bold text-brand-navy">{p}</span>
                      ))}
                    </div>
                  </div>
                  <span className="text-gray-300 text-xl">›</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
