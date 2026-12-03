"use client";

import React, { useState, useEffect, useCallback } from "react";
import SpinWheel from "@/components/SpinWheel";
import QuestionCard from "@/components/QuestionCard";
import GradingForm from "@/components/GradingForm";
import { CourseId, DEFAULT_COURSE_ID, getCourseById } from "@/lib/courses";
import { Check } from "lucide-react";

interface ModuleItem {
  course: CourseId;
  modul: number;
  title: string;
}

export default function StudentExamPage() {
  const [course, setCourse] = useState<CourseId>(DEFAULT_COURSE_ID);
  const [activeProdi, setActiveProdi] = useState<string>("");
  const [activeTahun, setActiveTahun] = useState<string>("");
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [modul, setModul] = useState<number>(1);
  const [npm, setNpm] = useState<string>("");
  const [kelompok, setKelompok] = useState<string>("Kelompok 1");

  const [pickedNumber, setPickedNumber] = useState<number | null>(null);
  const [questionData, setQuestionData] = useState<any | null>(null);
  const [savedCount, setSavedCount] = useState<number>(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const isReadyToSpin = npm.trim().length >= 3 && kelompok.trim().length > 0;
  const activeCourse = getCourseById(course);
  const activeModul = modules.find((m) => m.modul === modul);

  const loadExamContext = useCallback(async () => {
    try {
      const settingsRes = await fetch("/api/settings", { cache: "no-store" });
      const settingsData = await settingsRes.json();
      const targetCourse: CourseId = settingsData.success
        ? settingsData.activeCourse
        : DEFAULT_COURSE_ID;
      const targetProdi: string = settingsData.success ? settingsData.activeProdi || "" : "";
      const targetTahun: string = settingsData.success ? settingsData.activeTahun || "" : "";

      setCourse(targetCourse);
      setActiveProdi(targetProdi);
      setActiveTahun(targetTahun);

      const subParams = new URLSearchParams({ course: targetCourse });
      if (targetProdi) subParams.append("prodi", targetProdi);
      if (targetTahun) subParams.append("tahun", targetTahun);

      const [modRes, subRes] = await Promise.all([
        fetch(`/api/modules?course=${targetCourse}`, { cache: "no-store" }),
        fetch(`/api/submissions?${subParams.toString()}`, { cache: "no-store" }),
      ]);

      const modData = await modRes.json();
      if (modData.success && Array.isArray(modData.data) && modData.data.length > 0) {
        setModules(modData.data);
        setModul(modData.data[0].modul);
      }

      const subData = await subRes.json();
      if (subData.success && subData.stats) {
        setSavedCount(subData.stats.totalStudents || 0);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadExamContext();
  }, [loadExamContext]);

  const refreshCount = useCallback(async () => {
    try {
      const params = new URLSearchParams({ course });
      if (activeProdi) params.append("prodi", activeProdi);
      if (activeTahun) params.append("tahun", activeTahun);
      const res = await fetch(`/api/submissions?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (data.success && data.stats) {
        setSavedCount(data.stats.totalStudents || 0);
      }
    } catch {
      // ignore
    }
  }, [course, activeProdi, activeTahun]);

  const handleSpinComplete = (number: number, question: any) => {
    setPickedNumber(number);
    setQuestionData(question);

    setTimeout(() => {
      const qElem = document.getElementById("question-display-section");
      if (qElem) {
        qElem.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 180);
  };

  const handleSavedAndNext = () => {
    const prevNpm = npm;
    setToastMsg(`Nilai ${prevNpm} tersimpan.`);
    setTimeout(() => setToastMsg(null), 3000);

    setNpm("");
    setPickedNumber(null);
    setQuestionData(null);
    refreshCount();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelPicked = () => {
    setPickedNumber(null);
    setQuestionData(null);
  };

  return (
    <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5 sm:space-y-6">
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-ink text-surface px-4 py-2.5 rounded-[3px] text-xs font-medium flex items-center gap-2">
          <Check className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Baris Info Ujian Aktif */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-line">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-[3px] bg-signal text-white">
            {activeCourse.code}
          </span>
          <h1 className="text-base font-bold text-ink">{activeCourse.name}</h1>
          {activeProdi && (
            <>
              <span className="text-ink-muted">&middot;</span>
              <span className="text-xs font-medium text-ink-secondary">{activeProdi}</span>
            </>
          )}
          {activeTahun && (
            <>
              <span className="text-ink-muted">&middot;</span>
              <span className="font-mono text-xs font-semibold text-signal">{activeTahun}</span>
            </>
          )}
        </div>

        <span className="font-mono text-xs text-ink-secondary tabular-nums">
          Selesai: <strong className="text-ink">{savedCount}</strong>
        </span>
      </div>

      {/* Form Identitas & Roda Undian */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-surface border border-line rounded-[4px] p-5 space-y-4">
          <h2 className="text-sm font-bold text-ink pb-2.5 border-b border-line">
            Identitas Mahasiswa
          </h2>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Modul
            </label>
            <select
              value={modul}
              disabled={pickedNumber !== null}
              onChange={(e) => setModul(parseInt(e.target.value, 10))}
              className="w-full bg-surface border border-line-strong rounded-[3px] px-3 py-2 text-xs font-semibold text-ink focus:outline-none focus:border-ink disabled:bg-subtle disabled:text-ink-muted"
            >
              {modules.map((m) => (
                <option key={m.modul} value={m.modul}>
                  Modul {m.modul} — {m.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              NPM
            </label>
            <input
              type="text"
              placeholder="Masukkan NPM"
              value={npm}
              disabled={pickedNumber !== null}
              onChange={(e) => setNpm(e.target.value.toUpperCase())}
              className="w-full bg-surface border border-line-strong rounded-[3px] px-3 py-2 text-sm font-mono font-bold text-ink focus:outline-none focus:border-ink disabled:bg-subtle disabled:text-ink-muted"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">
              Kelompok
            </label>
            <select
              value={kelompok}
              disabled={pickedNumber !== null}
              onChange={(e) => setKelompok(e.target.value)}
              className="w-full bg-surface border border-line-strong rounded-[3px] px-3 py-2 text-xs font-semibold text-ink focus:outline-none focus:border-ink disabled:bg-subtle disabled:text-ink-muted"
            >
              {Array.from({ length: 50 }, (_, i) => `Kelompok ${i + 1}`).map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="lg:col-span-7 bg-surface border border-line rounded-[4px] p-5 sm:p-6 flex flex-col items-center justify-center">
          <SpinWheel
            course={course}
            modul={modul}
            modulTitle={activeModul?.title}
            npm={npm}
            kelompok={kelompok}
            disabled={!isReadyToSpin}
            locked={pickedNumber !== null}
            onSpinComplete={handleSpinComplete}
          />
        </div>
      </div>

      {/* Soal & Penilaian */}
      {pickedNumber !== null && questionData && (
        <section id="question-display-section" className="space-y-4 pt-2 scroll-mt-20">
          <QuestionCard
            modul={modul}
            modulTitle={activeModul?.title}
            number={pickedNumber}
            fontFamily={questionData.fontFamily}
            htmlContent={questionData.htmlContent}
          />

          <GradingForm
            course={course}
            prodi={activeProdi}
            tahun={activeTahun}
            modul={modul}
            npm={npm}
            kelompok={kelompok}
            questionNumber={pickedNumber}
            questionContent={questionData.htmlContent}
            onSavedAndNext={handleSavedAndNext}
            onCancel={handleCancelPicked}
          />
        </section>
      )}
    </main>
  );
}
