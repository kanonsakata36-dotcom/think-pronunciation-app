"use client";

interface ScoreDeltaProps {
  previousScore: number;
  currentScore: number;
}

export function ScoreDelta({ previousScore, currentScore }: ScoreDeltaProps) {
  const delta = currentScore - previousScore;

  if (delta === 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-600">
        → 変化なし
      </span>
    );
  }

  const isPositive = delta > 0;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold ${
        isPositive
          ? "bg-green-100 text-green-700"
          : "bg-red-100 text-red-600"
      }`}
    >
      {isPositive ? "↑" : "↓"}
      {isPositive ? "+" : ""}
      {delta}点
    </span>
  );
}
