import { GoogleGenerativeAI, type GenerativeModel } from "@google/generative-ai";
import { GoogleAIFileManager } from "@google/generative-ai/server";
import { writeFile, unlink } from "fs/promises";
import { join } from "path";
import { tmpdir } from "os";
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
  recognizedText?: string;
}

export interface AudioFeedbackRequest {
  audioBase64: string;
  mimeType: string;
  targetText: string;
  targetPhonemes: string[];
}

// Lazy singletons to avoid module-level initialization errors during build
let _model: GenerativeModel | undefined;
let _fileManager: GoogleAIFileManager | undefined;

function getApiKey(): string {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY environment variable is not set");
  return apiKey;
}

function getModel(): GenerativeModel {
  if (_model) return _model;
  const genAI = new GoogleGenerativeAI(getApiKey());
  _model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
  return _model;
}

function getFileManager(): GoogleAIFileManager {
  if (_fileManager) return _fileManager;
  _fileManager = new GoogleAIFileManager(getApiKey());
  return _fileManager;
}

function mimeTypeToExtension(mimeType: string): string {
  const map: Record<string, string> = {
    "audio/mp4": "mp4",
    "audio/webm": "webm",
    "audio/ogg": "ogg",
    "audio/wav": "wav",
    "audio/aac": "aac",
    "audio/mpeg": "mp3",
    "audio/mp3": "mp3",
    "audio/flac": "flac",
  };
  return map[mimeType] ?? "audio";
}

// Local fallback: Levenshtein-based similarity score when Gemini is unavailable
function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

function localFallbackFeedback(req: FeedbackRequest): FeedbackResponse {
  const target = req.targetText.toLowerCase().trim();
  const recognized = req.recognizedText.toLowerCase().trim();

  if (!recognized) {
    return {
      score: 0,
      feedback: ["音声が認識されませんでした。もう一度はっきりと発音してみてください。"],
      tips: ["マイクに近づいて、ゆっくり大きな声で話してみましょう。"],
      overallComment: "もう一度チャレンジしてみよう！",
      phonemeIssues: req.targetPhonemes,
    };
  }

  const dist = levenshtein(target, recognized);
  const maxLen = Math.max(target.length, recognized.length, 1);
  const similarity = Math.max(0, 1 - dist / maxLen);
  const score = Math.round(similarity * 100);

  let overallComment = "";
  const feedback: string[] = [];

  if (score >= 90) {
    overallComment = "素晴らしい！ほぼ完璧な発音です！";
    feedback.push("認識されたテキストが目標にとても近いです。");
  } else if (score >= 70) {
    overallComment = "よくできました！もう少しで完璧です。";
    feedback.push("全体的によく発音できています。細かい音素に注意しましょう。");
  } else if (score >= 50) {
    overallComment = "いい感じです！練習を続けましょう。";
    feedback.push(`認識結果: "${req.recognizedText}" — 目標: "${req.targetText}"`);
    feedback.push("発音の明瞭さを上げるために、ゆっくり一音一音を意識して練習しましょう。");
  } else if (score >= 30) {
    overallComment = "練習あるのみ！一緒に頑張ろう！";
    feedback.push(`認識結果: "${req.recognizedText}"`);
    feedback.push("まずはお手本をよく聞いて、音のリズムを掴みましょう。");
  } else {
    overallComment = "大丈夫！みんな最初はこんなもの。続けよう！";
    feedback.push("もう一度お手本を聞いて、ゆっくり真似してみましょう。");
  }

  const tips = req.targetPhonemes.length > 0
    ? [`対象の音素 (${req.targetPhonemes.slice(0, 2).join(", ")}) に注意して練習しましょう。`]
    : ["発音のコツボタンで詳しいヒントを確認してみてください。"];

  return {
    score,
    feedback,
    tips,
    overallComment,
    phonemeIssues: score < 70 ? req.targetPhonemes : [],
  };
}

export async function generateFeedbackFromAudio(
  req: AudioFeedbackRequest
): Promise<FeedbackResponse> {
  const prompt = `あなたは英語発音の専門家です。添付された音声に含まれる英語の発音を評価してください。

目標テキスト: "${req.targetText}"
対象音素: ${req.targetPhonemes.join(", ")}

まず音声から話された内容を書き起こし、その後、目標テキストとの発音の一致度を評価してください。

以下のJSON形式で評価を返してください（コードブロックなし、純粋なJSONのみ）:
{
  "recognizedText": "音声から書き起こしたテキスト",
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

音声が無音または関係ない内容の場合はスコアを0にしてください。
すべて日本語で回答してください。`;

  // iOS Safari は audio/mp4 を録音する。Gemini の inlineData は audio/mp4 非対応のため
  // Files API にアップロードしてから fileData で参照する方式を使う。
  const audioBuffer = Buffer.from(req.audioBase64, "base64");
  const ext = mimeTypeToExtension(req.mimeType);
  const tmpPath = join(tmpdir(), `pronunciation_${Date.now()}.${ext}`);
  let uploadedFileName: string | undefined;

  logger.debug("Uploading audio to Gemini Files API, mimeType:", req.mimeType, "size:", audioBuffer.length);

  try {
    await writeFile(tmpPath, audioBuffer);

    const fileManager = getFileManager();
    const uploadResult = await fileManager.uploadFile(tmpPath, {
      mimeType: req.mimeType,
      displayName: "pronunciation_audio",
    });
    uploadedFileName = uploadResult.file.name;
    logger.debug("Audio uploaded:", uploadResult.file.uri);

    const model = getModel();
    const result = await model.generateContent([
      {
        fileData: {
          mimeType: uploadResult.file.mimeType,
          fileUri: uploadResult.file.uri,
        },
      },
      prompt,
    ]);

    const responseText = result.response.text();
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Failed to parse Gemini audio response as JSON");
    }
    const parsed = JSON.parse(jsonMatch[0]) as FeedbackResponse;
    parsed.score = Math.max(0, Math.min(100, Math.round(parsed.score)));
    return parsed;
  } catch (error) {
    logger.error(
      "Gemini audio feedback failed:",
      error instanceof Error ? error.message : String(error)
    );
    return {
      score: 0,
      feedback: ["音声の評価ができませんでした。もう一度試してください。"],
      tips: ["マイクに近づいて、はっきりと話してみましょう。"],
      overallComment: "もう一度チャレンジしてみよう！",
      phonemeIssues: req.targetPhonemes,
      recognizedText: "",
    };
  } finally {
    // 一時ファイルを削除
    try { await unlink(tmpPath); } catch { /* ignore */ }
    // Gemini Filesからも削除（非クリティカル）
    if (uploadedFileName) {
      try { await getFileManager().deleteFile(uploadedFileName); } catch { /* ignore */ }
    }
  }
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

  try {
    const model = getModel();
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Failed to parse Gemini response as JSON");
    }

    const parsed = JSON.parse(jsonMatch[0]) as FeedbackResponse;
    parsed.score = Math.max(0, Math.min(100, Math.round(parsed.score)));
    return parsed;
  } catch (error) {
    // Gemini APIが使えない場合はローカルスコアリングにフォールバック
    logger.debug("Gemini unavailable, using local fallback scoring:", error instanceof Error ? error.message : error);
    return localFallbackFeedback(req);
  }
}
