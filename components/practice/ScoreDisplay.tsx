"use client";

interface ScoreDisplayProps {
  score: number;
}

export function ScoreDisplay({ score }: ScoreDisplayProps) {
  const getColor = () => {
    if (score >= 90) return "text-green-600";
    if (score >= 70) return "text-blue-600";
    if (score >= 50) return "text-amber-600";
    return "text-red-500";
  };

  const getLabel = () => {
    if (score >= 90) return "素晴らしい！";
    if (score >= 70) return "よくできました";
    if (score >= 50) return "もう少し！";
    return "練習しましょう";
  };

  const getEmoji = () => {
    if (score >= 90) return "🏆";
    if (score >= 70) return "👍";
    if (score >= 50) return "💪";
    return "📚";
  };

  const circumference = 2 * Math.PI * 44;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const strokeColor =
    score >= 90
      ? "#16a34a"
      : score >= 70
      ? "#2563eb"
      : score >= 50
      ? "#d97706"
      : "#ef4444";

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative flex items-center justify-center">
        <svg className="h-32 w-32 -rotate-90 transform" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke="#e5e7eb"
            strokeWidth="8"
          />
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke={strokeColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute flex flex-col items-center">
          <span className={`text-3xl font-bold ${getColor()}`}>{score}</span>
          <span className="text-xs text-gray-400">/ 100</span>
        </div>
      </div>
      <div className="text-center">
        <p className="text-2xl">{getEmoji()}</p>
        <p className={`font-semibold ${getColor()}`}>{getLabel()}</p>
      </div>
    </div>
  );
}
