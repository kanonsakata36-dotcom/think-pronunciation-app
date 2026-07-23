"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // エラーをコンソールに記録（本番では logger を使用）
    if (process.env.NODE_ENV === "development") {
      console.error(error);
    }
  }, [error]);

  const router = useRouter();

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-6 gap-6">
      <span className="text-6xl">😓</span>
      <div className="text-center">
        <h2 className="text-xl font-black text-gray-900 mb-2">
          エラーが発生しました
        </h2>
        <p className="text-sm text-gray-500">
          申し訳ありません。もう一度試してください。
        </p>
      </div>
      <div className="flex flex-col gap-3 w-full max-w-xs">
        <button
          onClick={reset}
          className="w-full rounded-2xl bg-brand-green py-4 text-base font-black text-white shadow-[0_4px_0_#46A302] min-h-[56px]"
        >
          もう一度試す
        </button>
        <button
          onClick={() => router.push("/")}
          className="w-full rounded-2xl border-2 border-gray-200 py-3 text-sm font-bold text-gray-500 min-h-[44px]"
        >
          トップに戻る
        </button>
      </div>
    </div>
  );
}
