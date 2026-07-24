"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { units } from "@/data/units";
import { loadPassedContentIds } from "@/lib/storage";

export function SmartStartButton() {
  const router = useRouter();
  const [targetHref, setTargetHref] = useState<string>("/practice/unit/unit-1");

  useEffect(() => {
    const passedIds = loadPassedContentIds();
    // 未クリアのコンテンツが残っている最初のユニットに飛ぶ
    const nextUnit =
      units.find((unit) => !unit.contentIds.every((id) => passedIds.has(id))) ??
      units[0];
    setTargetHref(`/practice/unit/${nextUnit.id}`);
  }, []);

  return (
    <button
      onClick={() => router.push(targetHref)}
      className="btn-press flex w-full items-center justify-center rounded-2xl bg-brand-green py-4 text-lg font-black text-white shadow-[0_4px_0_#46A302] min-h-[56px]"
    >
      練習する →
    </button>
  );
}
