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

/**
 * AudioBuffer（PCM float32）を16bit モノラル WAV の base64 文字列に変換する。
 * Gemini inlineData は audio/wav を確実にサポートしているため、
 * iOS の audio/mp4 / Chrome の audio/webm を問わずこの形式で送る。
 */
function audioBufferToWavBase64(audioBuffer: AudioBuffer): string {
  // モノラルに混合（最初のチャンネルのみ使用）
  const samples = audioBuffer.getChannelData(0);
  const sampleRate = audioBuffer.sampleRate;
  const numSamples = samples.length;
  const bytesPerSample = 2; // 16bit

  const wavBuffer = new ArrayBuffer(44 + numSamples * bytesPerSample);
  const view = new DataView(wavBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  // RIFF chunk
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + numSamples * bytesPerSample, true);
  writeStr(8, "WAVE");

  // fmt chunk
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);          // chunk size
  view.setUint16(20, 1, true);           // PCM = 1
  view.setUint16(22, 1, true);           // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * bytesPerSample, true); // byteRate
  view.setUint16(32, bytesPerSample, true);              // blockAlign
  view.setUint16(34, 16, true);          // bitsPerSample

  // data chunk
  writeStr(36, "data");
  view.setUint32(40, numSamples * bytesPerSample, true);

  // float32 → int16 変換
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * bytesPerSample, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  // ArrayBuffer → base64（大きなバッファはチャンク分割してスタックオーバーフローを防ぐ）
  const bytes = new Uint8Array(wavBuffer);
  const CHUNK = 8192;
  let binary = "";
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...Array.from(bytes.subarray(i, i + CHUNK)));
  }
  return btoa(binary);
}

export function useAudioRecorder(): UseAudioRecorderReturn {
  const [state, setState] = useState<AudioRecorderState>("idle");
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  // AudioContext はユーザージェスチャー内（startRecording）で作成しておく
  const audioCtxRef = useRef<AudioContext | null>(null);

  // mimeType は常に "audio/wav"（WAVに変換して送信するため固定）
  const mimeType = "audio/wav";

  const isSupported =
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices !== "undefined" &&
    typeof MediaRecorder !== "undefined";

  const startRecording = useCallback(async () => {
    try {
      setErrorMessage(null);
      setAudioBase64(null);
      chunksRef.current = [];

      // ユーザージェスチャー内で AudioContext を作成（iOS Safari 対応）
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (audioCtxRef.current) {
        try { audioCtxRef.current.close(); } catch { /* ignore */ }
      }
      audioCtxRef.current = new AudioCtxClass();

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const chosenMime = getSupportedMimeType();

      const recorder = new MediaRecorder(
        stream,
        chosenMime ? { mimeType: chosenMime } : undefined
      );
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;

        const blob = new Blob(chunksRef.current, {
          type: chosenMime.split(";")[0] || "audio/webm",
        });

        blob
          .arrayBuffer()
          .then((arrayBuffer) => {
            const ctx = audioCtxRef.current;
            if (!ctx) throw new Error("AudioContext not available");
            return ctx.decodeAudioData(arrayBuffer);
          })
          .then((decoded) => {
            const base64 = audioBufferToWavBase64(decoded);
            setAudioBase64(base64);
            setState("done");
            // AudioContext を閉じる
            audioCtxRef.current?.close().catch(() => { /* ignore */ });
            audioCtxRef.current = null;
          })
          .catch(() => {
            setErrorMessage("音声の変換に失敗しました。もう一度試してください。");
            setState("error");
            audioCtxRef.current?.close().catch(() => { /* ignore */ });
            audioCtxRef.current = null;
          });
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
      if (
        msg.includes("not allowed") ||
        msg.includes("permission") ||
        msg.includes("denied")
      ) {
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
      audioCtxRef.current?.close().catch(() => { /* ignore */ });
      audioCtxRef.current = null;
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
