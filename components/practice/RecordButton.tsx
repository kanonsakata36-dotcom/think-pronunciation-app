"use client";

import { RecognitionState } from "@/hooks/useSpeechRecognition";

interface RecordButtonProps {
  state: RecognitionState;
  onStart: () => void;
  onStop: () => void;
}

export function RecordButton({ state, onStart, onStop }: RecordButtonProps) {
  const isListening = state === "listening";
  const isProcessing = state === "processing";
  const isDisabled = isProcessing;

  const handleClick = () => {
    if (isListening) {
      onStop();
    } else if (!isDisabled) {
      onStart();
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative flex items-center justify-center">
        {/* Pulse rings when recording */}
        {isListening && (
          <>
            <span className="absolute inline-flex h-32 w-32 animate-ping rounded-full bg-red-400 opacity-30" />
            <span className="absolute inline-flex h-28 w-28 animate-ping rounded-full bg-red-400 opacity-20 animation-delay-150" />
          </>
        )}

        <button
          onClick={handleClick}
          disabled={isDisabled}
          aria-label={isListening ? "録音を停止" : "録音を開始"}
          className={`relative z-10 flex h-24 w-24 items-center justify-center rounded-full shadow-xl transition-all duration-200 active:scale-95 ${
            isListening
              ? "bg-red-500 text-white ring-4 ring-red-300"
              : isProcessing
              ? "bg-gray-300 text-gray-500 cursor-not-allowed"
              : "bg-brand-navy text-white hover:bg-brand-navy-light hover:shadow-2xl"
          }`}
        >
          {isProcessing ? (
            <span className="h-8 w-8 animate-spin rounded-full border-4 border-gray-400 border-t-transparent" />
          ) : isListening ? (
            <span className="h-8 w-8 rounded bg-white" />
          ) : (
            <MicIcon />
          )}
        </button>
      </div>

      <p className="text-sm font-medium text-gray-500">
        {isListening
          ? "話してください… (タップで停止)"
          : isProcessing
          ? "認識中..."
          : "タップして録音"}
      </p>
    </div>
  );
}

function MicIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-10 w-10"
      fill="currentColor"
      viewBox="0 0 24 24"
    >
      <path d="M12 1a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4zm0 2a2 2 0 0 0-2 2v6a2 2 0 0 0 4 0V5a2 2 0 0 0-2-2zM5.889 16.4A7.003 7.003 0 0 0 19 11h2a9.003 9.003 0 0 1-8 8.938V22h-2v-2.062A9.003 9.003 0 0 1 3 11h2a7.003 7.003 0 0 0 .889 5.4z" />
    </svg>
  );
}
