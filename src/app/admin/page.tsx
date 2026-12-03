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
    <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-7 space-y-5">
      <div className="flex items-center gap-6 border-b border-line overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab("rekap")}
          className={`pb-2.5 -mb-px text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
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
          className={`pb-2.5 -mb-px text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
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
          className={`pb-2.5 -mb-px text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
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
          className={`pb-2.5 -mb-px text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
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
