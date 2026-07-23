"use client";

interface RetryBannerProps {
  score: number;
  onRetry: () => void;
  onShowTips: () => void;
}

export function RetryBanner({ score, onRetry, onShowTips }: RetryBannerProps) {
  if (score >= 60) return null;

  return (
    <div className="rounded-2xl bg-amber-50 border-2 border-amber-200 p-4">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">💪</span>
          <p className="font-semibold text-amber-800">
            あと少し！発音を改善しましょう
          </p>
        </div>
        <p className="text-sm text-amber-700">
          スコアが60点未満です。発音のコツを確認してもう一度挑戦してみましょう！
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            onClick={onShowTips}
            className="flex-1 rounded-xl bg-amber-500 py-3 text-sm font-bold text-white transition-colors hover:bg-amber-600 active:scale-95 min-h-[44px]"
          >
            発音のコツを見る →
          </button>
          <button
            onClick={onRetry}
            className="flex-1 rounded-xl border-2 border-amber-400 py-3 text-sm font-semibold text-amber-700 transition-colors hover:bg-amber-100 active:scale-95 min-h-[44px]"
          >
            もう一度試す
          </button>
        </div>
      </div>
    </div>
  );
}
