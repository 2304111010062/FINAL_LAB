"use client";

import React, { useState } from "react";
import AdminBankSoal from "@/components/AdminBankSoal";
import AdminRekapNilai from "@/components/AdminRekapNilai";
import AdminKodeAsisten from "@/components/AdminKodeAsisten";
import AdminProdiTahun from "@/components/AdminProdiTahun";

type AdminTab = "rekap" | "soal" | "prodi-tahun" | "asisten";

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>("rekap");

  return (
    <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5">
      <div className="flex flex-wrap items-center gap-x-5 sm:gap-x-6 gap-y-1 border-b border-line">
        <button
          type="button"
          onClick={() => setActiveTab("rekap")}
          className={`py-2.5 border-b-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
            activeTab === "rekap"
              ? "border-signal text-ink"
              : "border-transparent text-ink-muted hover:text-ink"
          }`}
        >
          Rekap Nilai
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("soal")}
          className={`py-2.5 border-b-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
            activeTab === "soal"
              ? "border-signal text-ink"
              : "border-transparent text-ink-muted hover:text-ink"
          }`}
        >
          Bank Soal
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("prodi-tahun")}
          className={`py-2.5 border-b-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
            activeTab === "prodi-tahun"
              ? "border-signal text-ink"
              : "border-transparent text-ink-muted hover:text-ink"
          }`}
        >
          Prodi &amp; Tahun
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("asisten")}
          className={`py-2.5 border-b-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
            activeTab === "asisten"
              ? "border-signal text-ink"
              : "border-transparent text-ink-muted hover:text-ink"
          }`}
        >
          Kode Asisten
        </button>
      </div>

      {activeTab === "rekap" && <AdminRekapNilai />}
      {activeTab === "soal" && <AdminBankSoal />}
      {activeTab === "prodi-tahun" && <AdminProdiTahun />}
      {activeTab === "asisten" && <AdminKodeAsisten />}
    </main>
  );
}
