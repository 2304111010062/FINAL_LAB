"use client";

import React, { useState, useEffect, useCallback } from "react";
import Header from "./Header";

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const checkSession = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/session", { cache: "no-store" });
      const data = await res.json();
      setAuthenticated(Boolean(data.authenticated));
    } catch {
      setAuthenticated(false);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/admin/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Username atau password salah.");
      }

      setAuthenticated(true);
      setPassword("");
    } catch (err: any) {
      setError(err.message || "Gagal masuk.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } catch {
      // ignore
    }
    setAuthenticated(false);
    setUsername("");
    setPassword("");
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <span className="text-xs font-mono text-ink-muted">Memuat...</span>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col justify-between border-t-[3px] border-t-signal">
        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-sm bg-surface border border-line rounded-[4px] p-7">
            <div className="flex items-center gap-2.5 mb-6">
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
              <h1 className="text-sm font-bold tracking-[0.04em] text-ink uppercase">
                LAB SISTEM DIGITAL
              </h1>
            </div>

            {error && (
              <div className="mb-4 px-3 py-2 rounded-[3px] bg-red-50 border border-red-200 text-red-700 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  autoFocus
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-surface border border-line-strong rounded-[3px] px-3 py-2 text-sm text-ink focus:outline-none focus:border-ink"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-surface border border-line-strong rounded-[3px] px-3 py-2 text-sm text-ink focus:outline-none focus:border-ink"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !username.trim() || !password.trim()}
                className="w-full py-2.5 px-4 rounded-[3px] bg-signal hover:bg-signal-hover text-white font-semibold text-xs tracking-wide transition-colors disabled:opacity-45"
              >
                {submitting ? "Memverifikasi..." : "Masuk"}
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <Header onLogout={handleLogout} />
      <div className="flex-1 flex flex-col">{children}</div>
      <footer className="mt-auto border-t border-line bg-surface py-3.5">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          <span className="font-semibold text-ink-secondary">LAB SISTEM DIGITAL</span>
          <span className="font-mono text-[11px]">Logika Digital &middot; Sistem Mikroprosesor</span>
        </div>
      </footer>
    </div>
  );
}
