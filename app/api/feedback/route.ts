export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { generatePronunciationFeedback, generateFeedbackFromAudio } from "@/lib/gemini";
import logger from "@/lib/logger";

interface FeedbackRequestBody {
  targetText: string;
  targetPhonemes: string[];
  // テキストベース（従来）
  recognizedText?: string;
  // 音声ベース（新）
  audioBase64?: string;
  mimeType?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body: FeedbackRequestBody = await req.json();
    const { targetText, targetPhonemes, recognizedText, audioBase64, mimeType } = body;

    if (!targetText) {
      return NextResponse.json(
        { error: "targetText は必須です" },
        { status: 400 }
      );
    }

    let feedbackResult;

    if (audioBase64 && mimeType) {
      // 音声ベースのフィードバック（MediaRecorder）
      feedbackResult = await generateFeedbackFromAudio({
        audioBase64,
        mimeType,
        targetText,
        targetPhonemes: targetPhonemes ?? [],
      });
    } else if (recognizedText !== undefined) {
      // テキストベースのフィードバック（従来の Web Speech API）
      feedbackResult = await generatePronunciationFeedback({
        targetText,
        recognizedText,
        targetPhonemes: targetPhonemes ?? [],
      });
    } else {
      return NextResponse.json(
        { error: "audioBase64 または recognizedText が必要です" },
        { status: 400 }
      );
    }

    return NextResponse.json(feedbackResult);
  } catch (error) {
    logger.error("Error in /api/feedback:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    if (
      errorMessage.includes("429") ||
      errorMessage.toLowerCase().includes("quota") ||
      errorMessage.toLowerCase().includes("rate limit")
    ) {
      return NextResponse.json(
        { error: "AI採点が現在ご利用いただけません。発音のコツを参考に練習を続けましょう！", apiUnavailable: true },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "フィードバックの生成に失敗しました。もう一度試してください。" },
      { status: 500 }
    );
  }
}
