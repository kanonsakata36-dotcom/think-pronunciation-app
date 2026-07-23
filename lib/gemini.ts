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
  recognizedText?: string;
}

export interface AudioFeedbackRequest {
  audioBase64: string;
  mimeType: string;
  targetText: string;
  targetPhonemes: string[];
}

// Lazy singleton
let _model: GenerativeModel | undefined;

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

// -------------------------------------------------------------------
// 音声フィードバック用: REST API を直接呼び出す（SDK非依存）
// SDK の fileData シリアライズ問題 / audio/mp4 非対応を回避
// -------------------------------------------------------------------

/**
 * Gemini Files API に音声をアップロードし、ファイル URI を返す。
 * 一時ファイル不要 - audioBuffer をそのままマルチパートリクエストで送信。
 */
async function uploadAudioToGeminiFiles(
  audioBuffer: Buffer,
  mimeType: string,
  apiKey: string
): Promise<{ uri: string; name: string; state: string }> {
  const boundary = `boundary_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  const metaJson = JSON.stringify({ file: { displayName: "pronunciation_audio" } });

  const bodyParts: Buffer[] = [
    Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=utf-8\r\n\r\n${metaJson}\r\n`
    ),
    Buffer.from(`--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`),
    audioBuffer,
    Buffer.from(`\r\n--${boundary}--`),
  ];
  const body = Buffer.concat(bodyParts);

  const res = await fetch(
    `https://generativelanguage.googleapis.com/upload/v1beta/files?uploadType=multipart&key=${apiKey}`,
    {
      method: "POST",
      headers: {
        "Content-Type": `multipart/related; boundary=${boundary}`,
        "Content-Length": body.length.toString(),
      },
      body,
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Files API upload failed (${res.status}): ${errText}`);
  }

  const data = await res.json() as {
    file: { uri: string; name: string; state: string };
  };
  return { uri: data.file.uri, name: data.file.name, state: data.file.state };
}

/**
 * ファイルが ACTIVE になるまでポーリング（最大 5 秒）。
 */
async function waitForFileActive(
  fileName: string,
  apiKey: string
): Promise<void> {
  for (let i = 0; i < 10; i++) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${fileName}?key=${apiKey}`
    );
    if (!res.ok) break; // エラーならスキップして試してみる
    const data = await res.json() as { state: string };
    if (data.state === "ACTIVE") return;
    if (data.state === "FAILED") throw new Error(`File processing failed: ${fileName}`);
    await new Promise((r) => setTimeout(r, 500));
  }
}

/**
 * Gemini generateContent REST API を fileData で呼び出す。
 */
async function generateContentWithFileData(
  fileUri: string,
  mimeType: string,
  prompt: string,
  apiKey: string
): Promise<string> {
  const requestBody = {
    contents: [
      {
        parts: [
          { fileData: { mimeType, fileUri } },
          { text: prompt },
        ],
      },
    ],
  };

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini generate failed (${res.status}): ${errText}`);
  }

  const data = await res.json() as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
    error?: { message: string };
  };

  if (data.error) throw new Error(`Gemini API error: ${data.error.message}`);

  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
}

/**
 * Gemini Files を削除（非クリティカル、失敗しても無視）。
 */
function deleteGeminiFile(fileName: string, apiKey: string): void {
  fetch(
    `https://generativelanguage.googleapis.com/v1beta/${fileName}?key=${apiKey}`,
    { method: "DELETE" }
  ).catch(() => { /* ignore */ });
}

// -------------------------------------------------------------------
// Local fallback: Levenshtein-based similarity score
// -------------------------------------------------------------------
function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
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

  const tips =
    req.targetPhonemes.length > 0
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

// -------------------------------------------------------------------
// Public API
// -------------------------------------------------------------------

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

  const audioBuffer = Buffer.from(req.audioBase64, "base64");

  // 録音が空または極端に短い場合は早期リターン
  if (audioBuffer.length < 500) {
    logger.error("Audio buffer too small:", audioBuffer.length, "bytes");
    return {
      score: 0,
      feedback: ["録音が短すぎます。タップ後にフレーズを発音し、発音し終わってからタップして停止してください。"],
      tips: ["1〜3秒程度録音するとうまく採点できます。"],
      overallComment: "もう一度チャレンジしてみよう！",
      phonemeIssues: req.targetPhonemes,
      recognizedText: "",
    };
  }

  const apiKey = getApiKey();
  let uploadedFileName: string | undefined;

  logger.debug("Uploading audio via REST, mimeType:", req.mimeType, "size:", audioBuffer.length);

  try {
    // Step 1: アップロード
    const uploaded = await uploadAudioToGeminiFiles(audioBuffer, req.mimeType, apiKey);
    uploadedFileName = uploaded.name;
    logger.debug("Uploaded file:", uploaded.uri, "state:", uploaded.state);

    // Step 2: ACTIVE になるまで待機
    if (uploaded.state !== "ACTIVE") {
      await waitForFileActive(uploaded.name, apiKey);
    }

    // Step 3: 音声フィードバック生成
    const responseText = await generateContentWithFileData(
      uploaded.uri,
      req.mimeType,
      prompt,
      apiKey
    );
    logger.debug("Gemini response length:", responseText.length);

    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error(`No JSON in Gemini response: ${responseText.slice(0, 200)}`);
    }

    const parsed = JSON.parse(jsonMatch[0]) as FeedbackResponse;
    parsed.score = Math.max(0, Math.min(100, Math.round(parsed.score)));
    return parsed;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    logger.error("generateFeedbackFromAudio failed:", msg);
    // 429 / quota エラーは呼び出し元（API route）に伝播させる
    if (msg.includes("429") || msg.toLowerCase().includes("quota") || msg.toLowerCase().includes("rate limit")) {
      throw error;
    }
    return {
      score: 0,
      feedback: ["採点サーバーでエラーが発生しました。もう一度試してください。"],
      tips: ["しばらく時間をおいてから再試行してください。"],
      overallComment: "もう一度チャレンジしてみよう！",
      phonemeIssues: req.targetPhonemes,
      recognizedText: "",
    };
  } finally {
    if (uploadedFileName) {
      deleteGeminiFile(uploadedFileName, apiKey);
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

  logger.debug("Calling Gemini API for text feedback");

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
    logger.debug(
      "Gemini unavailable, using local fallback scoring:",
      error instanceof Error ? error.message : error
    );
    return localFallbackFeedback(req);
  }
}
