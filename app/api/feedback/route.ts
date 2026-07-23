export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { generatePronunciationFeedback } from "@/lib/gemini";
import logger from "@/lib/logger";

interface FeedbackRequestBody {
  targetText: string;
  recognizedText: string;
  targetPhonemes: string[];
}

export async function POST(req: NextRequest) {
  try {
    const body: FeedbackRequestBody = await req.json();
    const { targetText, recognizedText, targetPhonemes } = body;

    if (!targetText || recognizedText === undefined) {
      return NextResponse.json(
        { error: "targetText と recognizedText は必須です" },
        { status: 400 }
      );
    }

    const feedbackResult = await generatePronunciationFeedback({
      targetText,
      recognizedText,
      targetPhonemes: targetPhonemes ?? [],
    });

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
        { error: "AIフィードバックの利用制限に達しました。しばらく時間をおいて再試行してください。" },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "フィードバックの生成に失敗しました。もう一度試してください。" },
      { status: 500 }
    );
  }
}
