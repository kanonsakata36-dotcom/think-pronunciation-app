"use client";

import { PronunciationTip } from "@/types/practice";
import { useState } from "react";

interface PronunciationTipModalProps {
  tips: PronunciationTip[];
  onClose: () => void;
  onRetry: () => void;
}

export function PronunciationTipModal({
  tips,
  onClose,
  onRetry,
}: PronunciationTipModalProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  if (tips.length === 0) {
    return null;
  }

  const tip = tips[currentIndex];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-lg rounded-t-3xl bg-white p-6 pb-safe-bottom shadow-2xl animate-slide-up">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">{tip.emoji}</span>
            <h2 className="text-lg font-bold text-brand-navy">{tip.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 min-h-[44px] min-w-[44px]"
            aria-label="閉じる"
          >
            ✕
          </button>
        </div>

        {/* Phoneme badge */}
        <div className="mb-4 inline-block rounded-full bg-brand-cyan/10 px-4 py-1.5">
          <span className="text-sm font-bold text-brand-cyan">
            {tip.phoneme} 「{tip.symbol}」
          </span>
        </div>

        {/* Content sections */}
        <div className="flex flex-col gap-4">
          <TipSection icon="👅" title="舌の位置" content={tip.tonguePosition} />
          <TipSection icon="🫦" title="唇の形" content={tip.lipShape} />
          <TipSection icon="💨" title="息の出し方" content={tip.airflow} />
          <TipSection
            icon="⚠️"
            title="日本人がよくやる間違い"
            content={tip.commonMistake}
            highlight
          />
          <TipSection icon="✨" title="コツ・テクニック" content={tip.trick} />
        </div>

        {/* Pagination dots */}
        {tips.length > 1 && (
          <div className="mt-4 flex justify-center gap-2">
            {tips.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentIndex(i)}
                className={`h-2 w-2 rounded-full transition-all ${
                  i === currentIndex ? "w-6 bg-brand-cyan" : "bg-gray-300"
                }`}
                aria-label={`コツ ${i + 1}`}
              />
            ))}
          </div>
        )}

        {/* Navigation */}
        {tips.length > 1 && (
          <div className="mt-3 flex gap-2">
            <button
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => i - 1)}
              className="flex-1 rounded-xl border border-gray-200 py-2 text-sm text-gray-600 disabled:opacity-30 min-h-[44px]"
            >
              ← 前
            </button>
            <button
              disabled={currentIndex === tips.length - 1}
              onClick={() => setCurrentIndex((i) => i + 1)}
              className="flex-1 rounded-xl border border-gray-200 py-2 text-sm text-gray-600 disabled:opacity-30 min-h-[44px]"
            >
              次 →
            </button>
          </div>
        )}

        {/* CTA */}
        <button
          onClick={() => {
            onRetry();
            onClose();
          }}
          className="mt-4 w-full rounded-2xl bg-brand-navy py-4 text-base font-bold text-white transition-colors hover:bg-brand-navy-light active:scale-95 min-h-[44px]"
        >
          コツを確認した！もう一度挑戦する 🎤
        </button>
      </div>
    </div>
  );
}

interface TipSectionProps {
  icon: string;
  title: string;
  content: string;
  highlight?: boolean;
}

function TipSection({ icon, title, content, highlight }: TipSectionProps) {
  return (
    <div
      className={`rounded-xl p-3 ${
        highlight ? "bg-red-50 border border-red-100" : "bg-gray-50"
      }`}
    >
      <p className="mb-1 text-xs font-semibold text-gray-500">
        {icon} {title}
      </p>
      <p
        className={`text-sm ${
          highlight ? "text-red-700 font-medium" : "text-gray-700"
        }`}
      >
        {content}
      </p>
    </div>
  );
}
