"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect, useCallback } from "react";
import { getUnit } from "@/data/units";
import { getPracticeContent } from "@/data/practiceContent";
import { getTipsForPhonemes } from "@/data/pronunciationTips";
import { useAudioRecorder } from "@/hooks/useAudioRecorder";
import { useSpeechSynthesis } from "@/hooks/useSpeechSynthesis";
import { savePracticeSession } from "@/lib/storage";
import { RecordButton } from "@/components/practice/RecordButton";
import { PronunciationTipModal } from "@/components/practice/PronunciationTipModal";
import { MascotBear } from "@/components/layout/MascotBear";
import { Toast, useToast } from "@/components/ui/Toast";
import { AdBanner } from "@/components/ads/AdBanner";
import type { FeedbackResult } from "@/types/practice";

type Step = "listen" | "record" | "result";

export default function UnitSessionPage() {
  const { unitId } = useParams<{ unitId: string }>();
  const router = useRouter();
  const unit = getUnit(unitId);

  const [lessonIndex, setLessonIndex] = useState(0);
  const [showCompletion, setShowCompletion] = useState(false);
  const [lessonScores, setLessonScores] = useState<number[]>([]);

  const { state, audioBase64, mimeType, errorMessage, startRecording, stopRecording, reset } =
    useAudioRecorder();
  const { isSpeaking, speak, stop: stopTTS, isSupported: ttsSupported } = useSpeechSynthesis();
  const { toasts, showToast, removeToast } = useToast();

  const [step, setStep] = useState<Step>("listen");
  const [feedback, setFeedback] = useState<FeedbackResult | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const [showTipsModal, setShowTipsModal] = useState(false);
  const [attemptNumber, setAttemptNumber] = useState(1);
  const [previousScore, setPreviousScore] = useState<number | null>(null);

  useEffect(() => {
    if (!unit) router.replace("/practice");
  }, [unit, router]);

  useEffect(() => {
    if (errorMessage) showToast(errorMessage, "error");
  }, [errorMessage, showToast]);

  useEffect(() => {
    if (state === "done" && audioBase64) handleGetFeedback();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, audioBase64]);

  const content = unit ? getPracticeContent(unit.contentIds[lessonIndex]) : undefined;

  const handleGetFeedback = useCallback(async () => {
    if (!content || !audioBase64) return;
    setIsFetching(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetText: content.text,
          audioBase64,
          mimeType,
          targetPhonemes: content.targetPhonemes,
        }),
      });
      if (!res.ok) {
        let msg = "フィードバックの取得に失敗しました。";
        let apiUnavailable = false;
        try {
          const d = await res.json() as { error?: string; apiUnavailable?: boolean };
          msg = d.error ?? msg;
          apiUnavailable = d.apiUnavailable ?? false;
        } catch { /* non-JSON */ }
        showToast(msg, "warning");
        // API利用不可の場合は発音コツモーダルを自動表示
        if (apiUnavailable) setShowTipsModal(true);
        return;
      }
      const result: FeedbackResult = await res.json();
      savePracticeSession({
        contentId: content.id,
        targetText: content.text,
        recognizedText: result.recognizedText ?? "",
        score: result.score,
        feedback: result.feedback,
        tips: result.tips,
        overallComment: result.overallComment,
        phonemeIssues: result.phonemeIssues,
        attemptNumber,
      });
      if (feedback?.score !== undefined) setPreviousScore(feedback.score);
      setFeedback(result);
      setLessonScores((prev) => {
        const updated = [...prev];
        updated[lessonIndex] = result.score;
        return updated;
      });
      setStep("result");
    } catch {
      showToast("ネットワークエラーが発生しました。接続を確認してください。", "error");
    } finally {
      setIsFetching(false);
    }
  }, [content, audioBase64, mimeType, attemptNumber, feedback, showToast, lessonIndex]);

  const handleRetry = useCallback(() => {
    setAttemptNumber((n) => n + 1);
    reset();
    setStep("listen");
    setFeedback(null);
    setShowTipsModal(false);
  }, [reset]);

  const handleNextLesson = useCallback(() => {
    if (!unit) return;
    stopTTS();
    const nextIndex = lessonIndex + 1;
    if (nextIndex >= unit.contentIds.length) {
      setShowCompletion(true);
    } else {
      setLessonIndex(nextIndex);
      setStep("listen");
      setFeedback(null);
      setPreviousScore(null);
      setAttemptNumber(1);
      setShowTipsModal(false);
      reset();
    }
  }, [unit, lessonIndex, stopTTS, reset]);

  if (!unit || !content) return null;

  const isLastLesson = lessonIndex === unit.contentIds.length - 1;
  const totalLessons = unit.contentIds.length;

  const bearMood = feedback
    ? feedback.score >= 70 ? "celebrate" : feedback.score >= 40 ? "encourage" : "teach"
    : "wave";

  const pronunciationTips = getTipsForPhonemes(feedback?.phonemeIssues ?? content.targetPhonemes);

  // === 完了画面 ===
  if (showCompletion) {
    const avgScore = lessonScores.length > 0
      ? Math.round(lessonScores.reduce((a, b) => a + b, 0) / lessonScores.length)
      : 0;
    const isGreat = avgScore >= 70;
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4 gap-6">
        {toasts.map((t) => (
          <Toast key={t.id} message={t.message} type={t.type} onClose={() => removeToast(t.id)} />
        ))}
        <MascotBear mood="celebrate" size={150} animate className="mx-auto" />
        <div className="text-center">
          <p className="text-4xl font-black text-brand-navy mb-1">ユニット完了！🎉</p>
          <p className="text-lg font-bold text-gray-600">{unit.title}</p>
        </div>

        <div className="w-full max-w-xs rounded-3xl bg-green-50 p-6 text-center">
          <p className="text-xs font-bold text-gray-500 mb-2">平均スコア</p>
          <p className={`text-6xl font-black ${isGreat ? "text-brand-green" : "text-orange-500"}`}>
            {avgScore}
          </p>
          <p className="text-sm text-gray-500 mt-1">/ 100点</p>
          <div className="mt-3 flex justify-center gap-1">
            {lessonScores.map((s, i) => (
              <div
                key={i}
                className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-black text-white ${
                  s >= 70 ? "bg-brand-green" : s >= 40 ? "bg-orange-400" : "bg-red-400"
                }`}
              >
                {s}
              </div>
            ))}
          </div>
        </div>

        <div className="w-full max-w-xs flex flex-col gap-3">
          <button
            onClick={() => router.push("/practice")}
            className="btn-press w-full rounded-2xl bg-brand-green py-4 text-base font-black text-white shadow-[0_4px_0_#46A302] min-h-[56px]"
          >
            コースに戻る →
          </button>
          <button
            onClick={() => {
              setShowCompletion(false);
              setLessonIndex(0);
              setLessonScores([]);
              setStep("listen");
              setFeedback(null);
              setPreviousScore(null);
              setAttemptNumber(1);
              reset();
            }}
            className="w-full rounded-2xl border-2 border-gray-200 py-3 text-sm font-bold text-gray-500 min-h-[44px]"
          >
            もう一度このユニットを練習 🔄
          </button>
        </div>
      </div>
    );
  }

  // === 通常練習画面 ===
  return (
    <div className="min-h-screen bg-white flex flex-col">
      {toasts.map((t) => (
        <Toast key={t.id} message={t.message} type={t.type} onClose={() => removeToast(t.id)} />
      ))}
      {showTipsModal && pronunciationTips.length > 0 && (
        <PronunciationTipModal tips={pronunciationTips} onClose={() => setShowTipsModal(false)} onRetry={handleRetry} />
      )}

      {/* Header */}
      <div
        className="flex items-center gap-3 px-4 pt-4 pb-3 border-b border-gray-100"
        style={{ paddingTop: "calc(env(safe-area-inset-top,0px) + 16px)" }}
      >
        <button
          onClick={() => router.back()}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-600 min-h-[44px] min-w-[44px] text-lg font-bold"
        >
          ×
        </button>

        {/* Unit progress */}
        <div className="flex-1">
          <p className="text-xs font-bold text-gray-400 mb-1">{unit.title}</p>
          <div className="flex gap-1">
            {unit.contentIds.map((_, i) => (
              <div
                key={i}
                className={`h-2 flex-1 rounded-full transition-colors ${
                  i < lessonIndex
                    ? "bg-brand-green"
                    : i === lessonIndex
                    ? step === "result" ? "bg-brand-green" : "bg-brand-cyan"
                    : "bg-gray-200"
                }`}
              />
            ))}
          </div>
        </div>

        <span className="text-xs font-black text-gray-500 bg-gray-100 rounded-full px-3 py-1">
          {lessonIndex + 1}/{totalLessons}
        </span>
      </div>

      <div className="flex-1 flex flex-col px-4 pt-4 gap-4 max-w-lg mx-auto w-full">

        {/* === STEP: LISTEN === */}
        {step === "listen" && (
          <>
            <div className="rounded-3xl bg-brand-bear-bg p-6 text-center">
              <p className="text-xs font-bold text-brand-navy/60 uppercase tracking-widest mb-2">目標フレーズ</p>
              <p className="text-3xl font-black text-brand-navy leading-snug">{content.text}</p>
              <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                {content.targetPhonemes.map((p) => (
                  <span key={p} className="rounded-full bg-white/70 px-3 py-1 text-xs font-bold text-brand-navy">{p}</span>
                ))}
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl bg-gray-50 p-4">
              <span className="text-xl">💡</span>
              <p className="text-sm text-gray-600 leading-relaxed">{content.japaneseTip}</p>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center gap-4 py-4">
              <MascotBear mood="wave" size={120} animate />
              {ttsSupported && (
                <button
                  onClick={() => isSpeaking ? stopTTS() : speak(content.text)}
                  className={`btn-press flex items-center gap-3 rounded-2xl px-8 py-4 text-lg font-black min-h-[56px] shadow-[0_4px_0_rgba(0,0,0,0.15)] ${
                    isSpeaking ? "bg-brand-cyan text-white" : "bg-white border-2 border-brand-cyan text-brand-cyan"
                  }`}
                >
                  {isSpeaking ? "⏹ 再生中..." : "🔊 お手本を聞く"}
                </button>
              )}
            </div>

            <button
              onClick={() => setStep("record")}
              className="btn-press w-full rounded-2xl bg-brand-green py-4 text-xl font-black text-white shadow-[0_4px_0_#46A302] min-h-[60px] mb-2"
            >
              録音する →
            </button>
          </>
        )}

        {/* === STEP: RECORD === */}
        {step === "record" && (
          <>
            <div className="rounded-3xl bg-brand-bear-bg p-5 text-center">
              <p className="text-xl font-black text-brand-navy">{content.text}</p>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center gap-6 py-4">
              {isFetching ? (
                <div className="flex flex-col items-center gap-4">
                  <MascotBear mood="wave" size={120} animate />
                  <p className="font-bold text-gray-600">採点中…</p>
                  <div className="flex gap-1">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="h-3 w-3 rounded-full bg-brand-green animate-bounce"
                        style={{ animationDelay: `${i * 0.15}s` }}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <RecordButton state={state} onStart={startRecording} onStop={stopRecording} />
              )}
            </div>

            <button
              onClick={() => setStep("listen")}
              className="w-full rounded-2xl border-2 border-gray-200 py-3 text-sm font-bold text-gray-500 min-h-[44px] mb-2"
            >
              ← お手本を聞き直す
            </button>
          </>
        )}

        {/* === STEP: RESULT === */}
        {step === "result" && feedback && (
          <>
            <div className={`rounded-3xl p-6 text-center ${
              feedback.score >= 70 ? "bg-green-50" : feedback.score >= 40 ? "bg-orange-50" : "bg-blue-50"
            }`}>
              <MascotBear mood={bearMood} size={130} animate className="mx-auto" />
              <div className="mt-4">
                <div className={`inline-flex items-baseline gap-1 text-5xl font-black ${
                  feedback.score >= 70 ? "text-brand-green" : feedback.score >= 40 ? "text-orange-500" : "text-red-400"
                }`}>
                  {feedback.score}
                  <span className="text-xl font-bold text-gray-500">/ 100</span>
                </div>
                {previousScore !== null && (
                  <div className={`mt-1 text-sm font-black ${feedback.score > previousScore ? "text-brand-green" : "text-red-400"}`}>
                    {feedback.score > previousScore
                      ? `↑ +${feedback.score - previousScore}点`
                      : feedback.score < previousScore
                      ? `↓ ${feedback.score - previousScore}点`
                      : "→ 変化なし"}
                  </div>
                )}
              </div>
              <p className="mt-3 font-bold text-gray-700">{feedback.overallComment}</p>
            </div>

            {/* Recognized text */}
            {feedback.recognizedText && (
              <div className="w-full rounded-2xl bg-gray-50 border-2 border-gray-200 p-4">
                <p className="text-xs font-bold text-gray-400 mb-1">AIが聞き取ったテキスト</p>
                <p className="text-base font-semibold text-gray-800">{feedback.recognizedText}</p>
              </div>
            )}

            {(feedback.feedback.length > 0 || feedback.tips.length > 0) && (
              <div className="rounded-2xl border-2 border-gray-100 p-4 flex flex-col gap-3">
                {feedback.feedback.map((f, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-gray-700">
                    <span className="mt-0.5 text-brand-cyan font-bold">•</span>{f}
                  </div>
                ))}
                {feedback.tips.map((t, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-gray-700">
                    <span className="mt-0.5">💡</span>{t}
                  </div>
                ))}
              </div>
            )}

            <AdBanner slot="practice-result" />

            <div className="flex flex-col gap-3 mb-2">
              {feedback.score < 70 && (
                <button
                  onClick={() => setShowTipsModal(true)}
                  className="btn-press w-full rounded-2xl bg-brand-navy py-4 text-base font-black text-white shadow-[0_4px_0_#0f2040] min-h-[56px]"
                >
                  📖 発音のコツを見る
                </button>
              )}
              <button
                onClick={handleRetry}
                className="w-full rounded-2xl border-2 border-gray-200 py-3 text-sm font-bold text-gray-500 min-h-[44px]"
              >
                🎤 もう一度挑戦
              </button>
              {/* 次のレッスン or ユニット完了（60点以上で解放） */}
              {feedback.score >= 60 ? (
                <button
                  onClick={handleNextLesson}
                  className="btn-press w-full rounded-2xl bg-brand-green py-4 text-base font-black text-white shadow-[0_4px_0_#46A302] min-h-[56px]"
                >
                  {isLastLesson ? "ユニット完了！ 🎉" : `次のレッスンへ → (${lessonIndex + 2}/${totalLessons})`}
                </button>
              ) : (
                <div className="w-full rounded-2xl bg-gray-100 py-4 text-center text-sm font-bold text-gray-400 min-h-[56px] flex items-center justify-center">
                  🔒 60点以上で次のレッスンへ進めます
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
