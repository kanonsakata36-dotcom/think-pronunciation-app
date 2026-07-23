import type { Unit } from "@/types/practice";

export const units: Unit[] = [
  {
    id: "unit-1",
    title: "th音 入門",
    description: "日本語にない「th」の音を舌を使ってマスターしよう",
    emoji: "👅",
    level: "beginner",
    contentIds: ["p001", "p021", "p024"],
  },
  {
    id: "unit-2",
    title: "r音 と l音",
    description: "日本人最大の難関！rとlをはっきり区別しよう",
    emoji: "👂",
    level: "beginner",
    contentIds: ["p003", "p043", "p029"],
  },
  {
    id: "unit-3",
    title: "v音 と f音",
    description: "唇と歯を使う摩擦音をマスターしよう",
    emoji: "💨",
    level: "beginner",
    contentIds: ["p004", "p018", "p044"],
  },
  {
    id: "unit-4",
    title: "w音",
    description: "唇をすぼめて出す「w」の音を練習しよう",
    emoji: "🫦",
    level: "beginner",
    contentIds: ["p038", "p006", "p022"],
  },
  {
    id: "unit-5",
    title: "th音 応用",
    description: "有声・無声のth音を使い分けよう",
    emoji: "🔥",
    level: "intermediate",
    contentIds: ["p026", "p027", "p008", "p049"],
  },
  {
    id: "unit-6",
    title: "複合音 中級",
    description: "複数の難しい音が混ざったフレーズに挑戦",
    emoji: "⚡",
    level: "intermediate",
    contentIds: ["p005", "p034", "p019", "p030"],
  },
  {
    id: "unit-7",
    title: "日常会話 文章",
    description: "実際に使える日常・ビジネス文章を練習しよう",
    emoji: "💬",
    level: "intermediate",
    contentIds: ["s004", "s007", "s001", "s009"],
  },
  {
    id: "unit-8",
    title: "上級チャレンジ",
    description: "難音の連続！ここをクリアしたら本物の実力",
    emoji: "🏆",
    level: "advanced",
    contentIds: ["p020", "p032", "s003", "s010"],
  },
];

export function getUnit(id: string): Unit | undefined {
  return units.find((u) => u.id === id);
}
