"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect, useCallback } from "react";
import { getPracticeContent } from "@/data/practiceContent";
import { getTipsForPhonemes } from "@/data/pronunciationTips";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { useSpeechSynthesis } from "@/hooks/useSpeechSynthesis";
import { savePracticeSession } from "@/lib/storage";
import { RecordButton } from "@/components/practice/RecordButton";
import { AudioPlayer } from "@/components/practice/AudioPlayer";
import { FeedbackCard } from "@/components/practice/FeedbackCard";
import { ScoreDisplay } from "@/components/practice/ScoreDisplay";
import { ScoreDelta } from "@/components/practice/ScoreDelta";
import { RetryBanner } from "@/components/practice/RetryBanner";
import { PronunciationTipModal } from "@/components/practice/PronunciationTipModal";
import { Button } from "@/components/ui/Button";
import { Toast, useToast } from "@/components/ui/Toast";
import { AdBanner } from "@/components/ads/AdBanner";
import { Logo } from "@/components/layout/Logo";
import type { FeedbackResult } from "@/types/practice";

type SessionStep = "ready" | "recorded" | "feedback";

export default function PracticeSessionPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const content = getPracticeContent(id);

  const { state, transcript, errorMessage, startListening, stopListening, reset, isSupported } =
    useSpeechRecognition();
  const { isSpeaking, speak, stop, isSupported: ttsSupported } = useSpeechSynthesis();
  const { toasts, showToast, removeToast } = useToast();

  const [step, setStep] = useState<SessionStep>("ready");
  const [feedback, setFeedback] = useState<FeedbackResult | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const [showTipsModal, setShowTipsModal] = useState(false);
  const [attemptNumber, setAttemptNumber] = useState(1);
  const [previousScore, setPreviousScore] = useState<number | null>(null);

  useEffect(() => {
    if (!content) router.replace("/practice");
  }, [content, router]);

  useEffect(() => {
    if (errorMessage) showToast(errorMessage, "error");
  }, [errorMessage, showToast]);

  useEffect(() => {
    if (state === "done" && transcript) setStep("recorded");
  }, [state, transcript]);

  const handleGetFeedback = useCallback(async () => {
    if (!content || !transcript) return;
    setIsFetching(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetText: content.text,
          recognizedText: transcript,
          targetPhonemes: content.targetPhonemes,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json() as { error?: string };
        showToast(
          errorData.error ?? "フィードバックの取得に失敗しました。",
          res.status === 429 ? "warning" : "error"
        );
        return;
      }

      const result: FeedbackResult = await res.json();

      // Save to localStorage
      savePracticeSession({
        contentId: content.id,
        targetText: content.text,
        recognizedText: transcript,
        score: result.score,
        feedback: result.feedback,
        tips: result.tips,
        overallComment: result.overallComment,
        phonemeIssues: result.phonemeIssues,
        attemptNumber,
      });

      if (feedback?.score !== undefined) setPreviousScore(feedback.score);
      setFeedback(result);
      setStep("feedback");
    } catch {
      showToast("ネットワークエラーが発生しました。接続を確認してください。", "error");
    } finally {
      setIsFetching(false);
    }
  }, [content, transcript, attemptNumber, feedback, showToast]);

  const handleRetry = useCallback(() => {
    setAttemptNumber((n) => n + 1);
    reset();
    setStep("ready");
    setFeedback(null);
    setPreviousScore(null);
    setShowTipsModal(false);
  }, [reset]);

  if (!content) return null;

  const pronunciationTips = getTipsForPhonemes(
    feedback?.phonemeIssues ?? content.targetPhonemes
  );
  const isRetry = attemptNumber > 1;

  return (
    <div className="min-h-screen bg-gray-50">
      {toasts.map((toast) => (
        <Toast key={toast.id} message={toast.message} type={toast.type} onClose={() => removeToast(toast.id)} />
      ))}

      {showTipsModal && pronunciationTips.length > 0 && (
        <PronunciationTipModal
          tips={pronunciationTips}
          onClose={() => setShowTipsModal(false)}
          onRetry={handleRetry}
        />
      )}

      {/* Header */}
      <div
        className="bg-brand-navy px-4 pb-6 pt-4"
        style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 16px)" }}
      >
        <div className="flex items-center gap-3">
          <Logo size="sm" />
          <button
            onClick={() => router.back()}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white min-h-[44px] min-w-[44px]"
            aria-label="戻る"
          >
            ←
          </button>
          <div>
            <p className="text-xs text-cyan-200">
              {content.type === "phrase" ? "フレーズ" : "文章"} · {content.category}
              {isRetry && <span className="ml-2 font-semibold">{attemptNumber}回目の挑戦</span>}
            </p>
            <h1 className="text-lg font-bold text-white">発音練習</h1>
          </div>
        </div>
      </div>

      <div className="px-4 pt-4 flex flex-col gap-4">
        {/* Target text */}
        <div className="rounded-3xl bg-white p-6 shadow-md">
          <p className="mb-1 text-xs font-semibold text-gray-400 uppercase tracking-wide">目標テキスト</p>
          <p className="text-2xl font-bold text-brand-navy leading-snug">{content.text}</p>
          <p className="mt-3 text-sm text-gray-500 leading-relaxed">💡 {content.japaneseTip}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {content.targetPhonemes.map((p) => (
              <span key={p} className="rounded-full bg-brand-cyan/10 px-3 py-1 text-xs font-bold text-brand-cyan">{p}</span>
            ))}
          </div>
        </div>

        {/* TTS */}
        <div className="flex justify-center">
          <AudioPlayer text={content.text} isSpeaking={isSpeaking} isSupported={ttsSupported} onPlay={speak} onStop={stop} />
        </div>

        {!isSupported && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 text-center">
            <p className="text-sm text-amber-700">
              ⚠️ 音声認識はこのブラウザでは使用できません。Chrome または Safari をご利用ください。
            </p>
          </div>
        )}

        {/* Recording */}
        {isSupported && (
          <div className="rounded-3xl bg-white p-6 shadow-md flex flex-col items-center gap-4">
            <RecordButton state={state} onStart={startListening} onStop={stopListening} />
            {(transcript || state === "listening") && (
              <div className="w-full rounded-2xl bg-gray-50 p-4">
                <p className="text-xs font-semibold text-gray-400 mb-1">認識されたテキスト</p>
                <p className="text-base text-gray-800 min-h-[24px]">
                  {state === "listening"
                    ? <span className="text-gray-400 italic">聞いています…</span>
                    : transcript}
                </p>
              </div>
            )}
          </div>
        )}

        {step === "recorded" && transcript && (
          <Button onClick={handleGetFeedback} isLoading={isFetching} size="lg" className="w-full">
            採点する ✨
          </Button>
        )}

        {step === "feedback" && feedback && (
          <div className="flex flex-col gap-4">
            {/* Score */}
            <div className="rounded-3xl bg-white p-6 shadow-md">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-gray-700">スコア</h2>
                {isRetry && previousScore !== null && (
                  <ScoreDelta previousScore={previousScore} currentScore={feedback.score} />
                )}
              </div>
              <ScoreDisplay score={feedback.score} />
            </div>

            {/* Ad between score and feedback */}
            <AdBanner slot="practice-result" />

            {/* AI Feedback */}
            <div className="rounded-3xl bg-white p-6 shadow-md">
              <h2 className="mb-4 text-base font-bold text-gray-700">AIフィードバック</h2>
              <FeedbackCard feedback={feedback} />
            </div>

            <RetryBanner score={feedback.score} onRetry={handleRetry} onShowTips={() => setShowTipsModal(true)} />

            <div className="flex flex-col gap-3">
              {feedback.score >= 60 && (
                <Button variant="ghost" onClick={() => setShowTipsModal(true)} className="w-full">
                  発音のコツを見る 📖
                </Button>
              )}
              <Button variant="secondary" onClick={handleRetry} className="w-full">
                もう一度挑戦する 🎤
              </Button>
              <Button variant="ghost" onClick={() => router.push("/practice")} className="w-full">
                別のコンテンツへ →
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
