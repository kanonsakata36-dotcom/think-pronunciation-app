import { GoogleGenerativeAI, type GenerativeModel } from "@google/generative-ai";
import logger from "./logger";

export interface FeedbackRequest {
  targetText: string;
  recognizedText: string;
  targetPhonemes: string[];
}

export interface FeedbackResponse {
  score: number;
  feedback: string[];
  tips: string[];
  overallComment: string;
  phonemeIssues: string[];
}

// Lazy singleton to avoid module-level initialization errors during build
let _model: GenerativeModel | undefined;

function getModel(): GenerativeModel {
  if (_model) return _model;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not set");
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  _model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
  return _model;
}

export async function generatePronunciationFeedback(
  req: FeedbackRequest
): Promise<FeedbackResponse> {
  const prompt = `あなたは英語発音の専門家です。日本人英語学習者の発音を評価してください。

目標テキスト: "${req.targetText}"
認識されたテキスト: "${req.recognizedText}"
対象音素: ${req.targetPhonemes.join(", ")}

以下のJSON形式で評価を返してください（コードブロックなし、純粋なJSONのみ）:
{
  "score": <0-100の整数>,
  "feedback": ["具体的なフィードバック1", "具体的なフィードバック2"],
  "tips": ["改善のヒント1", "改善のヒント2"],
  "overallComment": "全体的なコメント（日本語で励ます内容）",
  "phonemeIssues": ["問題のある音素1", "問題のある音素2"]
}

スコア基準:
- 90-100: ほぼ完璧（ネイティブに近い）
- 70-89: 良い（意味は伝わる、改善の余地あり）
- 50-69: 普通（聞き取れるが発音の改善が必要）
- 30-49: 要練習（発音に大きな問題あり）
- 0-29: 大幅な練習が必要

認識テキストが空または全く異なる場合はスコアを低くしてください。
すべて日本語で回答してください。`;

  logger.debug("Calling Gemini API for feedback");

  const model = getModel();
  const result = await model.generateContent(prompt);
  const responseText = result.response.text();

  const jsonMatch = responseText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("Failed to parse Gemini response as JSON");
  }

  const parsed = JSON.parse(jsonMatch[0]) as FeedbackResponse;

  // Clamp score to valid range
  parsed.score = Math.max(0, Math.min(100, Math.round(parsed.score)));

  return parsed;
}
