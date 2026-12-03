"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import confetti from "canvas-confetti";
import { soundEffects } from "@/lib/sound";
import { CourseId } from "@/lib/courses";

interface SpinWheelProps {
  course: CourseId;
  modul: number;
  modulTitle?: string;
  npm: string;
  kelompok: string;
  disabled?: boolean;
  locked?: boolean;
  onSpinComplete: (number: number, questionData: any) => void;
}

interface SliceStyle {
  bg: string;
  text: string;
}

const WHEEL_PALETTE: SliceStyle[] = [
  { bg: "#1D4ED8", text: "#FFFFFF" },
  { bg: "#F1F3F6", text: "#141923" },
  { bg: "#1E3A5F", text: "#FFFFFF" },
  { bg: "#DBEAFE", text: "#141923" },
  { bg: "#2563EB", text: "#FFFFFF" },
];

export default function SpinWheel({
  course,
  modul,
  modulTitle,
  npm,
  kelompok,
  disabled = false,
  locked = false,
  onSpinComplete,
}: SpinWheelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [currentRotation, setCurrentRotation] = useState(0);
  const [questionNumbers, setQuestionNumbers] = useState<number[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const [spinError, setSpinError] = useState<string | null>(null);

  const fetchModuleQuestions = useCallback(async () => {
    setLoadingQuestions(true);
    setSpinError(null);
    try {
      const res = await fetch(`/api/questions?course=${course}&modul=${modul}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data) && data.data.length > 0) {
        const nums = data.data
          .map((q: any) => q.number)
          .sort((a: number, b: number) => a - b);
        setQuestionNumbers(nums);
      } else {
        setQuestionNumbers([]);
      }
    } catch {
      setQuestionNumbers([]);
    } finally {
      setLoadingQuestions(false);
    }
  }, [course, modul]);

  useEffect(() => {
    fetchModuleQuestions();
  }, [fetchModuleQuestions]);

  const totalSlices = questionNumbers.length;
  const sliceAngle = totalSlices > 0 ? (2 * Math.PI) / totalSlices : 0;

  const drawWheel = useCallback(
    (rotationAngle: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const displaySize = 330;
      const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1;
      if (canvas.width !== displaySize * dpr || canvas.height !== displaySize * dpr) {
        canvas.width = displaySize * dpr;
        canvas.height = displaySize * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, displaySize, displaySize);

      const centerX = displaySize / 2;
      const centerY = displaySize / 2;
      const radius = displaySize / 2 - 10;

      if (totalSlices === 0) {
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        ctx.fillStyle = "#F3F1EA";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#D1CDC0";
        ctx.stroke();

        ctx.fillStyle = "#848076";
        ctx.font = "600 13px 'IBM Plex Sans', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("Belum ada soal", centerX, centerY);
        ctx.restore();
        return;
      }

      for (let i = 0; i < totalSlices; i++) {
        const startAngle = rotationAngle + i * sliceAngle;
        const endAngle = startAngle + sliceAngle;
        const number = questionNumbers[i];
        const style = WHEEL_PALETTE[i % WHEEL_PALETTE.length];

        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        ctx.closePath();
        ctx.fillStyle = style.bg;
        ctx.fill();

        ctx.lineWidth = 1;
        ctx.strokeStyle = "#FFFFFF";
        ctx.stroke();

        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(startAngle + sliceAngle / 2);
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillStyle = style.text;
        const fontSize = totalSlices > 24 ? 11 : totalSlices > 12 ? 13 : 15;
        ctx.font = `700 ${fontSize}px 'IBM Plex Mono', monospace`;
        ctx.fillText(String(number), radius - 16, 0);
        ctx.restore();
      }

      // Outer ring
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#141923";
      ctx.stroke();

      // Center hub
      const hubRadius = 32;
      ctx.beginPath();
      ctx.arc(centerX, centerY, hubRadius, 0, 2 * Math.PI);
      ctx.fillStyle = "#1D4ED8";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#FFFFFF";
      ctx.stroke();

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 12px 'IBM Plex Mono', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`M${modul}`, centerX, centerY);

      ctx.restore();
    },
    [totalSlices, sliceAngle, questionNumbers, modul]
  );

  useEffect(() => {
    drawWheel(currentRotation);
  }, [drawWheel, currentRotation]);

  const handleSpin = async () => {
    if (isSpinning || disabled || locked || totalSlices === 0) return;

    setSpinError(null);
    setIsSpinning(true);

    let targetNum = questionNumbers[0];
    let questionData = null;

    try {
      const res = await fetch("/api/spin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ course, modul, npm, kelompok }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.pickedNumber) {
        throw new Error(data.error || "Gagal mengundi soal");
      }
      targetNum = data.pickedNumber;
      questionData = data.question;
    } catch (err: any) {
      setSpinError(err.message || "Gagal memutar undian");
      setIsSpinning(false);
      return;
    }

    const targetSliceIndex = questionNumbers.indexOf(targetNum);
    const validSliceIndex = targetSliceIndex >= 0 ? targetSliceIndex : 0;

    const pointerAngle = (3 * Math.PI) / 2;
    const targetSliceCenter = (validSliceIndex + 0.5) * sliceAngle;
    let targetEndAngle = pointerAngle - targetSliceCenter;
    while (targetEndAngle < 0) targetEndAngle += 2 * Math.PI;

    const fullSpins = 6 * 2 * Math.PI;
    const finalAngle =
      currentRotation +
      fullSpins +
      ((targetEndAngle - (currentRotation % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI));

    const startTime = performance.now();
    const duration = 3600;
    const initialAngle = currentRotation;
    let lastTickAngle = initialAngle;

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 4);
      const angle = initialAngle + (finalAngle - initialAngle) * easeOut;

      drawWheel(angle);

      if (Math.abs(angle - lastTickAngle) >= (sliceAngle || 0.25)) {
        soundEffects.playTick(540);
        lastTickAngle = angle;
      }

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setCurrentRotation(angle % (2 * Math.PI));
        setIsSpinning(false);

        soundEffects.playWin();
        confetti({
          particleCount: 40,
          spread: 50,
          origin: { y: 0.62 },
          colors: ["#1D4ED8", "#1E3A5F", "#3B82F6", "#DBEAFE"],
        });

        onSpinComplete(targetNum, questionData);
      }
    };

    requestAnimationFrame(animate);
  };

  const isWheelDisabled = disabled || locked || isSpinning || totalSlices === 0 || loadingQuestions;

  return (
    <div className="flex flex-col items-center w-full">
      <div className="w-full flex items-center justify-between gap-2 pb-3.5 mb-5 border-b border-line">
        <h3 className="text-sm font-bold text-ink truncate">
          Modul {modul}{modulTitle ? ` — ${modulTitle}` : ""}
        </h3>
        <span className="font-mono text-xs font-semibold text-ink-secondary shrink-0 tabular-nums">
          {loadingQuestions ? "..." : `${totalSlices} soal`}
        </span>
      </div>

      <div className="relative flex items-center justify-center my-1 w-full max-w-[330px]">
        <div
          className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 pointer-events-none"
          aria-hidden="true"
        >
          <svg width="24" height="28" viewBox="0 0 24 28" fill="none">
            <path
              d="M12 26L2 5.5C1.5 4.4 2.3 3 3.6 3H20.4C21.7 3 22.5 4.4 22 5.5L12 26Z"
              fill="#141413"
              stroke="#FAF9F5"
              strokeWidth="1.5"
            />
          </svg>
        </div>

        <canvas
          ref={canvasRef}
          style={{ width: "100%", maxWidth: 330, height: "auto" }}
          className={`rounded-full select-none w-full aspect-square block ${
            isWheelDisabled ? "cursor-default" : "cursor-pointer"
          }`}
          onClick={!isWheelDisabled ? handleSpin : undefined}
        />
      </div>

      {spinError && (
        <div className="mt-4 w-full max-w-xs px-3 py-2 rounded-[3px] bg-red-50 border border-red-200 text-red-700 text-xs text-center">
          {spinError}
        </div>
      )}

      <div className="mt-5 w-full max-w-xs">
        <button
          type="button"
          onClick={handleSpin}
          disabled={isWheelDisabled}
          className={`w-full py-2.5 px-5 rounded-[3px] font-semibold text-sm transition-colors ${
            isWheelDisabled
              ? "bg-subtle text-ink-muted cursor-not-allowed border border-line"
              : "bg-signal hover:bg-signal-hover text-white"
          }`}
        >
          {isSpinning
            ? "Mengundi..."
            : totalSlices === 0
            ? "Belum Ada Soal"
            : "Putar Soal"}
        </button>
      </div>
    </div>
  );
}
