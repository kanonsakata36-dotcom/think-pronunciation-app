"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/dashboard", label: "ホーム", emoji: "🏠" },
  { href: "/practice",  label: "練習",   emoji: "🎤" },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t-2 border-gray-100"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
      <div className="mx-auto flex max-w-lg">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (pathname.startsWith(item.href + "/") && item.href !== "/");
          return (
            <Link key={item.href} href={item.href}
              className={`flex flex-1 flex-col items-center justify-center py-3 text-xs font-black transition-colors min-h-[60px] gap-0.5 ${
                isActive ? "text-brand-navy" : "text-gray-400 hover:text-gray-600"
              }`}>
              <span className={`text-2xl transition-transform ${isActive ? "scale-110" : "scale-100"}`}>
                {item.emoji}
              </span>
              <span>{item.label}</span>
              {isActive && <div className="h-1 w-6 rounded-full bg-brand-green mt-0.5" />}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
