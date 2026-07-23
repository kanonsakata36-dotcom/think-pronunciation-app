import Image from "next/image";

type BearMood = "wave" | "celebrate" | "encourage" | "teach";

interface MascotBearProps {
  mood?: BearMood;
  size?: number;
  className?: string;
  animate?: boolean;
}

const MOOD_MESSAGES: Record<BearMood, { text: string; bg: string; emoji: string }> = {
  wave:      { text: "一緒に練習しよう！",       bg: "bg-brand-blue-light", emoji: "" },
  celebrate: { text: "すごい！完璧な発音！",      bg: "bg-green-50",         emoji: "🎉" },
  encourage: { text: "もう少し！一緒に頑張ろう", bg: "bg-orange-50",        emoji: "💪" },
  teach:     { text: "コツを教えるよ！",          bg: "bg-blue-50",          emoji: "📖" },
};

export function MascotBear({
  mood = "wave",
  size = 180,
  className = "",
  animate = false,
}: MascotBearProps) {
  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      <div className={animate ? "animate-float" : ""}>
        <Image
          src="/bear.png"
          alt="THiNKのクマ先生"
          width={size}
          height={size}
          style={{ width: size, height: "auto", objectFit: "contain" }}
          priority
        />
      </div>
      {mood !== "wave" && (
        <div className={`rounded-2xl px-4 py-2 text-sm font-bold text-gray-700 ${MOOD_MESSAGES[mood].bg} animate-bounce-in`}>
          {MOOD_MESSAGES[mood].emoji} {MOOD_MESSAGES[mood].text}
        </div>
      )}
    </div>
  );
}
