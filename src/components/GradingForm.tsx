"use client";

import React, { useState, useEffect } from "react";
import { soundEffects } from "@/lib/sound";
import { CourseId } from "@/lib/courses";

interface GradingFormProps {
  course: CourseId;
  prodi?: string;
  tahun?: string;
  modul: number;
  npm: string;
  kelompok: string;
  questionNumber: number;
  questionContent?: string;
  onSavedAndNext: () => void;
  onCancel?: () => void;
}

const FALLBACK_EVALUATORS = ["NS", "AM", "IP", "RS", "DM", "MM", "FT"];

export default function GradingForm({
  course,
  prodi = "",
  tahun = "",
  modul,
  npm,
  kelompok,
  questionNumber,
  questionContent,
  onSavedAndNext,
  onCancel,
}: GradingFormProps) {
  const [evaluators, setEvaluators] = useState<string[]>(FALLBACK_EVALUATORS);
  const [score, setScore] = useState<string>("");
  const [evaluator, setEvaluator] = useState<string>(FALLBACK_EVALUATORS[0]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const loadEvaluators = async () => {
      try {
        const res = await fetch("/api/evaluators");
        const data = await res.json();
        if (data.success && Array.isArray(data.data) && data.data.length > 0) {
          setEvaluators(data.data);
          setEvaluator((prev) => (data.data.includes(prev) ? prev : data.data[0]));
        }
      } catch {
        // pakai default
      }
    };
    loadEvaluators();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const numericScore = parseFloat(score);
    if (isNaN(numericScore) || numericScore < 0 || numericScore > 100) {
      setErrorMsg("Masukkan nilai antara 0 sampai 100.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          course,
          prodi,
          tahun,
          modul,
          npm,
          kelompok,
          questionNumber,
          questionSnapshot: questionContent || "",
          score: numericScore,
          evaluator,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal menyimpan nilai");
      }

      soundEffects.playSuccess();
      onSavedAndNext();
    } catch (err: any) {
      setErrorMsg(err.message || "Gagal menyimpan nilai");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-surface border border-line rounded-[4px] overflow-hidden"
    >
      <div className="px-5 py-3.5 bg-subtle border-b border-line flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold text-ink text-sm">Penilaian</h3>
        <span className="text-xs font-mono text-ink-secondary">
          {npm} &middot; {kelompok} &middot; Modul {modul} &middot; Soal {questionNumber}
        </span>
      </div>

      <div className="p-5 space-y-5">
        {errorMsg && (
          <div className="px-3 py-2 rounded-[3px] bg-red-50 border border-red-200 text-red-700 text-xs">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2.5">
            <label className="block text-xs font-semibold text-ink">
              Nilai (0 – 100)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              step="1"
              required
              placeholder="0 - 100"
              value={score}
              onChange={(e) => setScore(e.target.value)}
              className="w-full bg-surface border border-line-strong rounded-[3px] px-3 py-2 text-base font-mono font-bold text-ink focus:outline-none focus:border-ink tabular-nums"
            />
          </div>

          <div className="space-y-2.5">
            <label className="block text-xs font-semibold text-ink">
              Kode Asisten
            </label>
            <div className="flex flex-wrap gap-1.5">
              {evaluators.map((code) => {
                const active = evaluator === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setEvaluator(code)}
                    className={`min-w-[44px] px-3 py-2 rounded-[3px] font-mono text-xs font-bold border transition-colors ${
                      active
                        ? "bg-signal text-white border-signal"
                        : "bg-surface text-ink-secondary border-line-strong hover:border-ink hover:text-ink"
                    }`}
                  >
                    {code}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-line flex items-center justify-between gap-3">
          {onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="px-3.5 py-2 rounded-[3px] border border-line-strong text-xs font-medium text-ink-secondary hover:text-ink hover:border-ink transition-colors"
            >
              Batal
            </button>
          ) : (
            <span />
          )}

          <button
            type="submit"
            disabled={isSubmitting || score === ""}
            className={`px-5 py-2.5 rounded-[3px] font-semibold text-xs transition-colors ${
              isSubmitting || score === ""
                ? "bg-subtle text-ink-muted cursor-not-allowed border border-line"
                : "bg-signal hover:bg-signal-hover text-white"
            }`}
          >
            {isSubmitting ? "Menyimpan..." : "Simpan & Lanjut"}
          </button>
        </div>
      </div>
    </form>
  );
}
