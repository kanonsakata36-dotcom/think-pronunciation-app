import Groq, { toFile } from "groq-sdk";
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
let _groq: Groq | undefined;

function getGroq(): Groq {
  if (_groq) return _groq;
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY environment variable is not set");
  _groq = new Groq({ apiKey });
  return _groq;
}

// -------------------------------------------------------------------
// Local fallback: Levenshtein-based similarity score
// -------------------------------------------------------------------
function levenshtein(a: string, b: string): number {
  const m = a.length,
    n = b.length;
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
    feedback.push(
      "発音の明瞭さを上げるために、ゆっくり一音一音を意識して練習しましょう。"
    );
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
      ? [
          `対象の音素 (${req.targetPhonemes.slice(0, 2).join(", ")}) に注意して練習しましょう。`,
        ]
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
// Helpers
// -------------------------------------------------------------------
function normalizeForComparison(text: string): string {
  return text.toLowerCase().replace(/[^a-z\s]/g, "").replace(/\s+/g, " ").trim();
}

function stringSimilarity(a: string, b: string): number {
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  const dist = levenshtein(a, b);
  return Math.max(0, 1 - dist / Math.max(a.length, b.length, 1));
}

// -------------------------------------------------------------------
// Feedback prompt
// -------------------------------------------------------------------
function buildFeedbackPrompt(
  targetText: string,
  recognizedText: string,
  phonemes: string[],
  similarityPct: number
): string {
  return `あなたは英語発音の専門家です。日本人英語学習者の発音を評価してください。

目標テキスト: "${targetText}"
認識されたテキスト: "${recognizedText}"
対象音素: ${phonemes.join(", ")}
テキスト一致率: ${similarityPct}%（Whisper書き起こしと目標テキストの一致度）

採点の注意:
- 一致率95%以上 → スコアは90〜100点が適切
- 一致率85〜94% → スコアは80〜90点が適切
- 一致率70〜84% → スコアは65〜80点が適切
- 一致率70%未満 → スコアは65点未満が適切

以下のJSON形式のみで返してください（コードブロック不要）:
{
  "score": <0-100の整数>,
  "feedback": ["具体的なフィードバック1", "具体的なフィードバック2"],
  "tips": ["改善のヒント1", "改善のヒント2"],
  "overallComment": "全体的なコメント（日本語で励ます内容）",
  "phonemeIssues": ["問題のある音素1", "問題のある音素2"]
}

すべて日本語で回答してください。`;
}

// -------------------------------------------------------------------
// Public API
// -------------------------------------------------------------------

/**
 * 音声（WAV base64）をGroq Whisperで書き起こし、LLaMAでフィードバック生成。
 */
export async function generateFeedbackFromAudio(
  req: AudioFeedbackRequest
): Promise<FeedbackResponse> {
  const audioBuffer = Buffer.from(req.audioBase64, "base64");

  if (audioBuffer.length < 500) {
    logger.error("Audio buffer too small:", audioBuffer.length, "bytes");
    return {
      score: 0,
      feedback: [
        "録音が短すぎます。タップして録音を開始し、フレーズを発音し終わってからタップして停止してください。",
      ],
      tips: ["1〜3秒程度録音するとうまく採点できます。"],
      overallComment: "もう一度チャレンジしてみよう！",
      phonemeIssues: req.targetPhonemes,
      recognizedText: "",
    };
  }

  logger.debug("Calling Groq Whisper, size:", audioBuffer.length, "bytes");

  try {
    const groq = getGroq();

    // Step 1: 音声→テキスト（Whisper）
    const audioFile = await toFile(audioBuffer, "audio.wav", {
      type: "audio/wav",
    });

    const transcription = await groq.audio.transcriptions.create({
      file: audioFile,
      model: "whisper-large-v3-turbo",
      language: "en",
      response_format: "json",
    });

    const recognizedText = transcription.text.trim();
    logger.debug("Whisper recognized:", recognizedText);

    if (!recognizedText) {
      return {
        score: 0,
        feedback: ["音声が認識できませんでした。もう少し大きな声で、はっきり発音してみてください。"],
        tips: ["マイクに近づいて発音するとうまく認識されます。"],
        overallComment: "もう一度チャレンジしてみよう！",
        phonemeIssues: req.targetPhonemes,
        recognizedText: "",
      };
    }

    // テキスト一致率を計算（スコア補正に使用）
    const similarity = stringSimilarity(
      normalizeForComparison(req.targetText),
      normalizeForComparison(recognizedText)
    );
    const similarityPct = Math.round(similarity * 100);

    // Step 2: フィードバック生成（LLaMA）
    const prompt = buildFeedbackPrompt(
      req.targetText,
      recognizedText,
      req.targetPhonemes,
      similarityPct
    );

    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      max_tokens: 1024,
      temperature: 0.3,
    });

    const content = completion.choices[0]?.message?.content ?? "{}";
    logger.debug("LLaMA response length:", content.length);

    const parsed = JSON.parse(content) as FeedbackResponse;
    parsed.score = Math.max(0, Math.min(100, Math.round(parsed.score)));

    // テキスト一致率によるスコア下限補正
    if (similarity >= 0.95 && parsed.score < 90) parsed.score = Math.max(parsed.score, 90);
    else if (similarity >= 0.85 && parsed.score < 80) parsed.score = Math.max(parsed.score, 80);

    parsed.recognizedText = recognizedText;
    return parsed;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    logger.error("generateFeedbackFromAudio failed:", msg);

    // レート制限は呼び出し元へ伝播
    if (
      msg.includes("429") ||
      msg.toLowerCase().includes("quota") ||
      msg.toLowerCase().includes("rate limit") ||
      msg.toLowerCase().includes("rate_limit")
    ) {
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
  }
}

export async function generatePronunciationFeedback(
  req: FeedbackRequest
): Promise<FeedbackResponse> {
  const similarity = stringSimilarity(
    normalizeForComparison(req.targetText),
    normalizeForComparison(req.recognizedText)
  );
  const similarityPct = Math.round(similarity * 100);
  const prompt = buildFeedbackPrompt(
    req.targetText,
    req.recognizedText,
    req.targetPhonemes,
    similarityPct
  );

  logger.debug("Calling Groq LLaMA for text feedback");

  try {
    const groq = getGroq();
    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      max_tokens: 1024,
      temperature: 0.3,
    });

    const content = completion.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(content) as FeedbackResponse;
    parsed.score = Math.max(0, Math.min(100, Math.round(parsed.score)));
    return parsed;
  } catch (error) {
    logger.debug(
      "Groq unavailable, using local fallback:",
      error instanceof Error ? error.message : error
    );
    return localFallbackFeedback(req);
  }
}
