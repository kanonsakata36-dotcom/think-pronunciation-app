import Link from "next/link";
import Image from "next/image";

export default function LandingPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-between bg-gradient-to-br from-brand-navy via-brand-navy-light to-brand-cyan px-4 py-8 text-white pt-safe">
      {/* Hero section */}
      <div className="flex flex-1 flex-col items-center justify-center gap-8 text-center">
        <div className="flex flex-col items-center gap-4">
          <div className="rounded-3xl bg-white px-6 py-4 shadow-xl">
            <Image
              src="/logo.png"
              alt="THiNK"
              width={180}
              height={72}
              style={{ height: 72, width: "auto", objectFit: "contain" }}
              priority
            />
          </div>
          <p className="text-lg font-medium text-cyan-200">
            英語発音矯正アプリ
          </p>
        </div>

        <div className="max-w-xs">
          <p className="text-center text-base leading-relaxed text-white/80">
            AIが発音を分析し、日本語で分かりやすくフィードバック。
            <br />
            毎日の練習で本物の英語発音を身につけよう。
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 w-full max-w-sm">
          <FeatureItem emoji="🤖" text="Gemini AIによる発音分析" />
          <FeatureItem emoji="🎯" text="日本人が苦手な音素を重点練習" />
          <FeatureItem emoji="📊" text="スコアで成長を可視化" />
          <FeatureItem emoji="🆓" text="完全無料で使える" />
        </div>
      </div>

      {/* CTA */}
      <div className="w-full max-w-sm">
        <Link
          href="/practice"
          className="flex w-full items-center justify-center gap-3 rounded-2xl bg-white py-4 text-base font-bold text-brand-navy shadow-xl transition-all hover:bg-gray-50 active:scale-95 min-h-[56px]"
        >
          今すぐ練習を始める →
        </Link>
        <p className="mt-4 text-center text-xs text-white/50">
          登録不要・完全無料
        </p>
      </div>
    </main>
  );
}

function FeatureItem({ emoji, text }: { emoji: string; text: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 backdrop-blur-sm">
      <span className="text-xl">{emoji}</span>
      <p className="text-sm font-medium">{text}</p>
    </div>
  );
}
