"use client";

import React from "react";

interface QuestionCardProps {
  modul: number;
  modulTitle?: string;
  number: number;
  fontFamily?: string;
  htmlContent: string;
}

export default function QuestionCard({
  modul,
  modulTitle,
  number,
  fontFamily = "Arial",
  htmlContent,
}: QuestionCardProps) {
  return (
    <article className="w-full bg-surface border border-line rounded-[4px] overflow-hidden border-l-4 border-l-signal">
      <div className="px-5 py-3.5 bg-subtle border-b border-line flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-ink">Soal {number}</h2>
        <span className="font-mono text-xs text-ink-secondary">
          Modul {modul}{modulTitle ? ` — ${modulTitle}` : ""}
        </span>
      </div>

      <div className="p-6 sm:p-7">
        <div
          style={{
            fontFamily:
              fontFamily === "Courier New"
                ? "'Courier New', Courier, monospace"
                : "Arial, sans-serif",
          }}
          className="rich-text-content text-ink text-[15px] leading-relaxed"
          dangerouslySetInnerHTML={{ __html: htmlContent }}
        />
      </div>
    </article>
  );
}
