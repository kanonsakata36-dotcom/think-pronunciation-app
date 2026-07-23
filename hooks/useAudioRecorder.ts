"use client";

import { useState, useCallback, useRef } from "react";

export type AudioRecorderState = "idle" | "recording" | "processing" | "done" | "error";

interface UseAudioRecorderReturn {
  state: AudioRecorderState;
  audioBase64: string | null;
  mimeType: string;
  errorMessage: string | null;
  isSupported: boolean;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  reset: () => void;
}

function getSupportedMimeType(): string {
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  for (const type of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return "";
}

export function useAudioRecorder(): UseAudioRecorderReturn {
  const [state, setState] = useState<AudioRecorderState>("idle");
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>("audio/webm");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const isSupported =
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices !== "undefined" &&
    typeof MediaRecorder !== "undefined";

  const startRecording = useCallback(async () => {
    try {
      setErrorMessage(null);
      setAudioBase64(null);
      chunksRef.current = [];

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const chosenMime = getSupportedMimeType();
      const resolvedMime = chosenMime.split(";")[0] || "audio/webm";
      setMimeType(resolvedMime);

      const recorder = new MediaRecorder(
        stream,
        chosenMime ? { mimeType: chosenMime } : undefined
      );
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: resolvedMime });
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result as string;
          const base64 = result.split(",")[1];
          setAudioBase64(base64);
          setState("done");
        };
        reader.onerror = () => {
          setErrorMessage("音声データの処理に失敗しました。もう一度試してください。");
          setState("error");
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      };

      recorder.onerror = () => {
        setErrorMessage("録音中にエラーが発生しました。もう一度試してください。");
        setState("error");
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      };

      recorder.start(100);
      setState("recording");
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : "";
      if (msg.includes("not allowed") || msg.includes("permission") || msg.includes("denied")) {
        setErrorMessage(
          "マイクへのアクセスが拒否されました。ブラウザの設定でマイクを許可してください。"
        );
      } else if (msg.includes("not found") || msg.includes("notfound")) {
        setErrorMessage(
          "マイクが検出されませんでした。マイクが接続されているか確認してください。"
        );
      } else {
        setErrorMessage("録音を開始できませんでした。もう一度試してください。");
      }
      setState("error");
    }
  }, []);

  const stopRecording = useCallback(() => {
    try {
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state === "recording"
      ) {
        setState("processing");
        mediaRecorderRef.current.stop();
      }
    } catch {
      setErrorMessage("録音の停止に失敗しました。もう一度試してください。");
      setState("error");
    }
  }, []);

  const reset = useCallback(() => {
    try {
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state === "recording"
      ) {
        mediaRecorderRef.current.stop();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    } catch { /* ignore */ }
    mediaRecorderRef.current = null;
    chunksRef.current = [];
    setAudioBase64(null);
    setErrorMessage(null);
    setState("idle");
  }, []);

  return {
    state,
    audioBase64,
    mimeType,
    errorMessage,
    isSupported,
    startRecording,
    stopRecording,
    reset,
  };
}
