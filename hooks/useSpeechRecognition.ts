"use client";

import { useState, useCallback, useRef, useEffect } from "react";

export type RecognitionState = "idle" | "listening" | "processing" | "done" | "error";

interface UseSpeechRecognitionReturn {
  isSupported: boolean;
  state: RecognitionState;
  transcript: string;
  errorMessage: string | null;
  startListening: () => void;
  stopListening: () => void;
  reset: () => void;
}

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  }
}

export function useSpeechRecognition(): UseSpeechRecognitionReturn {
  const [isSupported, setIsSupported] = useState(false);
  const [state, setState] = useState<RecognitionState>("idle");
  const [transcript, setTranscript] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const stateRef = useRef<RecognitionState>("idle");

  // stateRef を state と同期させる
  const updateState = useCallback((s: RecognitionState) => {
    stateRef.current = s;
    setState(s);
  }, []);

  useEffect(() => {
    try {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      setIsSupported(!!SR);
    } catch {
      setIsSupported(false);
    }
  }, []);

  const startListening = useCallback(() => {
    try {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

      if (!SR) {
        setErrorMessage("お使いのブラウザは音声認識に対応していません。Chrome または Safari をご利用ください。");
        updateState("error");
        return;
      }

      // 既存のインスタンスを停止
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch { /* ignore */ }
        recognitionRef.current = null;
      }

      setTranscript("");
      setErrorMessage(null);
      updateState("listening");

      const recognition = new SR();
      recognition.lang = "en-US";
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        updateState("listening");
      };

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        try {
          const result = event.results[event.resultIndex];
          const text = result?.[0]?.transcript ?? "";
          setTranscript(text);
          updateState("done");
        } catch {
          updateState("error");
          setErrorMessage("音声の認識中にエラーが発生しました。もう一度試してください。");
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        try {
          let message = "音声認識エラーが発生しました。もう一度試してください。";
          switch (event.error) {
            case "not-allowed":
            case "permission-denied":
              message = "マイクへのアクセスが拒否されました。ブラウザの設定でマイクを許可してください。";
              break;
            case "network":
              // iOSはnetworkエラーを返すことがある。再押しを促す
              message = "音声認識を開始できませんでした。もう一度ボタンを押してください。";
              break;
            case "no-speech":
              message = "音声が検出されませんでした。もう少し大きな声で話してみてください。";
              break;
            case "audio-capture":
              message = "マイクが検出されませんでした。マイクが接続されているか確認してください。";
              break;
            case "aborted":
              // ユーザーが中断した場合はエラーとして扱わない
              updateState("idle");
              return;
          }
          setErrorMessage(message);
          updateState("error");
        } catch {
          updateState("error");
        }
      };

      recognition.onend = () => {
        // 録音中のまま終了した場合（空振り）はidleに戻す
        if (stateRef.current === "listening") {
          updateState("idle");
        }
      };

      recognitionRef.current = recognition;
      recognition.start();

    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.toLowerCase().includes("not-allowed") || msg.toLowerCase().includes("permission")) {
        setErrorMessage("マイクへのアクセスが拒否されました。ブラウザの設定でマイクを許可してください。");
      } else {
        setErrorMessage("音声認識を開始できませんでした。もう一度試してください。");
      }
      updateState("error");
    }
  }, [updateState]);

  const stopListening = useCallback(() => {
    try {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    } catch { /* ignore */ }
    updateState("processing");
  }, [updateState]);

  const reset = useCallback(() => {
    try {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
        recognitionRef.current = null;
      }
    } catch { /* ignore */ }
    setTranscript("");
    setErrorMessage(null);
    updateState("idle");
  }, [updateState]);

  return { isSupported, state, transcript, errorMessage, startListening, stopListening, reset };
}
