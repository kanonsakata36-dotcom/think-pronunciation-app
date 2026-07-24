import Link from "next/link";
import Image from "next/image";
import { SmartStartButton } from "@/components/home/SmartStartButton";

export default function LandingPage() {
  return (
    <main className="flex min-h-screen flex-col items-center bg-white px-5 pt-safe">
      {/* Logo top-left */}
      <div className="w-full pt-4 pb-2">
        <Image src="/logo.png" alt="THiNK" width={100} height={40}
          style={{ height: 40, width: "auto" }} priority />
      </div>

      {/* Bear hero */}
      <div className="flex flex-1 flex-col items-center justify-center gap-6 py-6 w-full max-w-sm">
        <div className="animate-float">
          <Image src="/bear.png" alt="クマ先生" width={220} height={220}
            style={{ width: 220, height: "auto" }} priority />
        </div>

        <div className="text-center">
          <h1 className="text-3xl font-black text-brand-navy leading-tight">
            英語の発音を<br />楽しく練習しよう！
          </h1>
          <p className="mt-3 text-base text-gray-500">
            AIがあなたの発音を分析して<br />日本語でやさしく教えてくれるよ
          </p>
        </div>

        {/* Feature pills */}
        <div className="flex flex-wrap justify-center gap-2">
          {["🎤 音声認識", "🤖 AIフィードバック", "🆓 完全無料"].map((f) => (
            <span key={f} className="rounded-full bg-brand-bear-bg px-3 py-1.5 text-sm font-semibold text-brand-navy">
              {f}
            </span>
          ))}
        </div>
      </div>

      {/* CTA buttons */}
      <div className="w-full max-w-sm pb-10 flex flex-col gap-3">
        <SmartStartButton />
        <Link href="/practice"
          className="flex w-full items-center justify-center rounded-2xl border-2 border-brand-green py-3 text-base font-bold text-brand-green min-h-[56px]">
          コース一覧を見る
        </Link>
        <Link href="/dashboard"
          className="flex w-full items-center justify-center rounded-2xl border-2 border-gray-200 py-3 text-base font-bold text-gray-600 min-h-[44px]">
          練習記録を見る
        </Link>
        <p className="text-center text-xs text-gray-400 mt-1">
          登録不要・ログイン不要
        </p>
      </div>
    </main>
  );
}
