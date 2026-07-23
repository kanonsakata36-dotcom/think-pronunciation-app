"use client";

interface AudioPlayerProps {
  text: string;
  isSpeaking: boolean;
  isSupported: boolean;
  onPlay: (text: string) => void;
  onStop: () => void;
}

export function AudioPlayer({
  text,
  isSpeaking,
  isSupported,
  onPlay,
  onStop,
}: AudioPlayerProps) {
  if (!isSupported) {
    return (
      <p className="text-sm text-gray-400">
        お手本音声はこのブラウザでは利用できません
      </p>
    );
  }

  return (
    <button
      onClick={() => (isSpeaking ? onStop() : onPlay(text))}
      aria-label={isSpeaking ? "再生を停止" : "お手本を聞く"}
      className={`flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold transition-all duration-200 active:scale-95 min-h-[44px] ${
        isSpeaking
          ? "bg-brand-cyan text-white"
          : "bg-white border-2 border-brand-cyan text-brand-cyan hover:bg-brand-cyan hover:text-white"
      }`}
    >
      {isSpeaking ? (
        <>
          <SpeakerWaveIcon />
          <span>再生中… (タップで停止)</span>
        </>
      ) : (
        <>
          <SpeakerIcon />
          <span>お手本を聞く</span>
        </>
      )}
    </button>
  );
}

function SpeakerIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-5 w-5"
      fill="currentColor"
      viewBox="0 0 24 24"
    >
      <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z" />
    </svg>
  );
}

function SpeakerWaveIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-5 w-5 animate-bounce-subtle"
      fill="currentColor"
      viewBox="0 0 24 24"
    >
      <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
    </svg>
  );
}
