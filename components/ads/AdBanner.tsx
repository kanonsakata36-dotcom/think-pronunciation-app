"use client";

import { useEffect, useRef } from "react";

interface AdBannerProps {
  slot: string;
  format?: "auto" | "rectangle" | "horizontal";
  className?: string;
}

declare global {
  interface Window {
    adsbygoogle: unknown[];
  }
}

export function AdBanner({ slot, format = "auto", className = "" }: AdBannerProps) {
  const adsenseId = process.env.NEXT_PUBLIC_ADSENSE_ID;
  const adRef = useRef<HTMLModElement>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (!adsenseId || initialized.current) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      initialized.current = true;
    } catch {
      // AdSense not loaded yet
    }
  }, [adsenseId]);

  if (!adsenseId) {
    // AdSense ID未設定時はプレースホルダーを表示（開発用）
    if (process.env.NODE_ENV === "development") {
      return (
        <div className={`flex items-center justify-center rounded-2xl bg-gray-100 border-2 border-dashed border-gray-300 py-6 text-xs text-gray-400 ${className}`}>
          広告エリア（AdSense設定後に表示）
        </div>
      );
    }
    return null;
  }

  return (
    <div className={`overflow-hidden ${className}`}>
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={adsenseId}
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive="true"
      />
    </div>
  );
}
