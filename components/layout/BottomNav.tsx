"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  {
    href: "/dashboard",
    label: "ダッシュボード",
    icon: HomeIcon,
  },
  {
    href: "/practice",
    label: "練習",
    icon: MicIcon,
  },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-100 shadow-lg"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="mx-auto flex max-w-lg">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-1 flex-col items-center justify-center py-3 text-xs font-medium transition-colors min-h-[60px] ${
                isActive
                  ? "text-brand-navy"
                  : "text-gray-400 hover:text-gray-600"
              }`}
            >
              <Icon active={isActive} />
              <span className="mt-1">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

function HomeIcon({ active }: { active: boolean }) {
  return (
    <svg
      className={`h-6 w-6 ${active ? "fill-brand-navy" : "fill-gray-400"}`}
      viewBox="0 0 24 24"
    >
      <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
    </svg>
  );
}

function MicIcon({ active }: { active: boolean }) {
  return (
    <svg
      className={`h-6 w-6 ${active ? "fill-brand-navy" : "fill-gray-400"}`}
      viewBox="0 0 24 24"
    >
      <path d="M12 1a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4zm0 2a2 2 0 0 0-2 2v6a2 2 0 0 0 4 0V5a2 2 0 0 0-2-2zM5.889 16.4A7.003 7.003 0 0 0 19 11h2a9.003 9.003 0 0 1-8 8.938V22h-2v-2.062A9.003 9.003 0 0 1 3 11h2a7.003 7.003 0 0 0 .889 5.4z" />
    </svg>
  );
}
