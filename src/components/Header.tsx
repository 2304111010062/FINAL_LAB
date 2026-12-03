"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";

interface HeaderProps {
  onLogout: () => void;
}

export default function Header({ onLogout }: HeaderProps) {
  const pathname = usePathname();
  const [currentTime, setCurrentTime] = useState<string>("");
  const isAdmin = pathname.startsWith("/admin");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          timeZone: "Asia/Jakarta",
        }) + " WIB"
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-surface border-b border-line border-t-[3px] border-t-signal">
      <div className="w-full max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-2 sm:gap-4">
        <Link href="/" className="flex items-center gap-2 min-w-0 shrink-0">
          <span className="w-7 h-7 bg-signal text-white flex items-center justify-center rounded-[3px] shrink-0">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="w-4 h-4"
              aria-hidden="true"
            >
              <rect x="6" y="6" width="12" height="12" rx="1" />
              <path d="M9 1v5M15 1v5M9 18v5M15 18v5M1 9h5M1 15h5M18 9h5M18 15h5" />
            </svg>
          </span>
          <span className="font-bold text-xs sm:text-sm tracking-[0.04em] text-ink uppercase truncate">
            LAB SISTEM DIGITAL
          </span>
        </Link>

        <div className="flex items-center gap-3 sm:gap-5 h-full shrink-0">
          <nav className="flex items-center gap-3 sm:gap-5 h-full text-xs sm:text-[13px] font-medium">
            <Link
              href="/"
              className={`h-full inline-flex items-center border-b-2 transition-colors whitespace-nowrap ${
                !isAdmin
                  ? "border-ink text-ink font-semibold"
                  : "border-transparent text-ink-muted hover:text-ink"
              }`}
            >
              Ruang Ujian
            </Link>
            <Link
              href="/admin"
              className={`h-full inline-flex items-center border-b-2 transition-colors whitespace-nowrap ${
                isAdmin
                  ? "border-ink text-ink font-semibold"
                  : "border-transparent text-ink-muted hover:text-ink"
              }`}
            >
              Admin
            </Link>
          </nav>

          <div className="flex items-center gap-3 sm:gap-4 pl-3 sm:pl-4 border-l border-line">
            {currentTime && (
              <span className="hidden md:inline text-xs font-mono text-ink-secondary tabular-nums whitespace-nowrap">
                {currentTime}
              </span>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink transition-colors whitespace-nowrap"
              title="Keluar"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
