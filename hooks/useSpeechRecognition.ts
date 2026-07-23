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

// Browser SpeechRecognition type declarations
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
  const retryCountRef = useRef(0);

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    setIsSupported(!!SpeechRecognition);
  }, []);

  const startListeningInternal = useCallback((isRetry = false) => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setErrorMessage(
        "お使いのブラウザは音声認識に対応していません。Chrome または Safari をご利用ください。"
      );
      setState("error");
      return;
    }

    if (!isRetry) {
      setTranscript("");
      setErrorMessage(null);
      retryCountRef.current = 0;
    }
    setState("listening");

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setState("listening");
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      setState("processing");
      retryCountRef.current = 0;
      const result = event.results[event.resultIndex];
      if (result) {
        const text = result[0]?.transcript ?? "";
        setTranscript(text);
        setState("done");
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      if (event.error === "network" && retryCountRef.current < 2) {
        // iOSのnetworkエラーは自動リトライ（最大2回）
        retryCountRef.current += 1;
        recognitionRef.current = null;
        setTimeout(() => startListeningInternal(true), 500);
        return;
      }

      let message = "音声認識エラーが発生しました。もう一度試してください。";
      if (event.error === "not-allowed" || event.error === "permission-denied") {
        message = "マイクへのアクセスが拒否されました。ブラウザの設定でマイクを許可してください。";
      } else if (event.error === "network") {
        message = "音声認識を開始できませんでした。ボタンをもう一度押してください。";
      } else if (event.error === "no-speech") {
        message = "音声が検出されませんでした。もう少し大きな声で話してみてください。";
      } else if (event.error === "audio-capture") {
        message = "マイクが検出されませんでした。マイクが接続されているか確認してください。";
      }
      setErrorMessage(message);
      setState("error");
    };

    recognition.onend = () => {
      setState((prev) => (prev === "listening" ? "idle" : prev));
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setErrorMessage("音声認識を開始できませんでした。もう一度試してください。");
      setState("error");
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startListening = useCallback(() => {
    startListeningInternal(false);
  }, [startListeningInternal]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setState("processing");
  }, []);

  const reset = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.abort();
      recognitionRef.current = null;
    }
    setTranscript("");
    setErrorMessage(null);
    setState("idle");
  }, []);

  return {
    isSupported,
    state,
    transcript,
    errorMessage,
    startListening,
    stopListening,
    reset,
  };
}
