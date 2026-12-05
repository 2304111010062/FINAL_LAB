"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Download,
  Search,
  RefreshCw,
  Trash2,
  Eye,
  X,
  Edit,
  Check,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { COURSES, CourseId, DEFAULT_COURSE_ID, getCourseById } from "@/lib/courses";

interface SubmissionItem {
  _id: string;
  course: CourseId;
  prodi?: string;
  tahun?: string;
  modul: number;
  npm: string;
  kelompok: string;
  questionNumber: number;
  questionSnapshot?: string;
  score: number;
  evaluator?: string;
  createdAt: string;
}

interface ModuleItem {
  course: CourseId;
  modul: number;
  title: string;
}

interface StatsData {
  totalStudents: number;
  targetCapacity: number;
  avgScore: number;
  maxScore: number;
  minScore: number;
}

export function formatCompactDateTime(dateString: string | Date | undefined): string {
  if (!dateString) return "-";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "-";
  return date.toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatFullDateTime(dateString: string | Date | undefined): string {
  if (!dateString) return "-";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "-";
  return (
    date.toLocaleString("id-ID", {
      timeZone: "Asia/Jakarta",
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }) + " WIB"
  );
}

export default function AdminRekapNilai() {
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [allModules, setAllModules] = useState<ModuleItem[]>([]);
  const [evaluators, setEvaluators] = useState<string[]>([]);
  const [prodiList, setProdiList] = useState<string[]>([]);
  const [tahunList, setTahunList] = useState<string[]>([]);
  const [moduleTitleMap, setModuleTitleMap] = useState<Record<string, string>>({});
  const [stats, setStats] = useState<StatsData>({
    totalStudents: 0,
    targetCapacity: 500,
    avgScore: 0,
    maxScore: 0,
    minScore: 0,
  });
  const [loading, setLoading] = useState(true);
  const [dataSource, setDataSource] = useState<"mongodb-atlas" | "local-fallback" | null>(null);
  const [dbError, setDbError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCourse, setSelectedCourse] = useState<string>("all");
  const [selectedProdi, setSelectedProdi] = useState<string>("all");
  const [selectedTahun, setSelectedTahun] = useState<string>("all");
  const [selectedModul, setSelectedModul] = useState<string>("all");
  const [selectedKelompok, setSelectedKelompok] = useState("all");
  const [selectedAsisten, setSelectedAsisten] = useState("all");
  const [sortBy, setSortBy] = useState<"latest" | "asisten_asc" | "asisten_desc">("latest");
  const [isExporting, setIsExporting] = useState(false);
  const [inspectItem, setInspectItem] = useState<SubmissionItem | null>(null);

  // Edit Modal State
  const [editItem, setEditItem] = useState<SubmissionItem | null>(null);
  const [editForm, setEditForm] = useState({
    course: DEFAULT_COURSE_ID as CourseId,
    prodi: "",
    tahun: "",
    npm: "",
    kelompok: "",
    modul: 1,
    questionNumber: 1,
    score: 0,
    evaluator: "",
  });
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");

  const fetchMeta = useCallback(async () => {
    try {
      const [modRes, evalRes, settingsRes] = await Promise.all([
        fetch("/api/modules?course=all", { cache: "no-store" }),
        fetch("/api/evaluators", { cache: "no-store" }),
        fetch("/api/settings", { cache: "no-store" }),
      ]);
      const modData = await modRes.json();
      if (modData.success && Array.isArray(modData.data)) {
        setAllModules(modData.data);
        const map: Record<string, string> = {};
        modData.data.forEach((m: ModuleItem) => {
          map[`${m.course}_${m.modul}`] = m.title;
        });
        setModuleTitleMap(map);
      }

      const evalData = await evalRes.json();
      if (evalData.success && Array.isArray(evalData.data)) {
        setEvaluators(evalData.data);
      }

      const settingsData = await settingsRes.json();
      if (settingsData.success) {
        if (Array.isArray(settingsData.prodiList)) setProdiList(settingsData.prodiList);
        if (Array.isArray(settingsData.tahunList)) setTahunList(settingsData.tahunList);
      }
    } catch {
      // ignore
    }
  }, []);

  const fetchSubmissions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCourse !== "all") params.append("course", selectedCourse);
      if (selectedProdi !== "all") params.append("prodi", selectedProdi);
      if (selectedTahun !== "all") params.append("tahun", selectedTahun);
      if (selectedModul !== "all") params.append("modul", selectedModul);
      if (selectedKelompok !== "all") params.append("kelompok", selectedKelompok);
      if (selectedAsisten !== "all") params.append("evaluator", selectedAsisten);
      if (searchTerm.trim() !== "") params.append("search", searchTerm.trim());

      const res = await fetch(`/api/submissions?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setSubmissions(data.data);
        if (data.stats) setStats(data.stats);
        if (data.source) setDataSource(data.source);
        setDbError(data.dbError || null);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [
    selectedCourse,
    selectedProdi,
    selectedTahun,
    selectedModul,
    selectedKelompok,
    selectedAsisten,
    searchTerm,
  ]);

  useEffect(() => {
    fetchMeta();
  }, [fetchMeta]);

  useEffect(() => {
    fetchSubmissions();
  }, [selectedCourse, selectedProdi, selectedTahun, selectedModul, selectedKelompok, selectedAsisten]);

  const visibleModules =
    selectedCourse === "all"
      ? allModules
      : allModules.filter((m) => m.course === selectedCourse);

  const asistenOptions = useMemo(() => {
    const set = new Set<string>(evaluators.map((e) => e.toUpperCase()));
    submissions.forEach((s) => {
      if (s.evaluator && s.evaluator !== "-") {
        set.add(s.evaluator.toUpperCase());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [evaluators, submissions]);

  const displayedSubmissions = useMemo(() => {
    if (sortBy === "latest") return submissions;
    const sorted = [...submissions];
    sorted.sort((a, b) => {
      const evA = (a.evaluator || "").toUpperCase();
      const evB = (b.evaluator || "").toUpperCase();
      const cmp = evA.localeCompare(evB);
      if (cmp !== 0) return sortBy === "asisten_asc" ? cmp : -cmp;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    return sorted;
  }, [submissions, sortBy]);

  const toggleSortAsisten = () => {
    setSortBy((prev) =>
      prev === "latest" ? "asisten_asc" : prev === "asisten_asc" ? "asisten_desc" : "latest"
    );
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchSubmissions();
  };

  const handleExportCSV = async () => {
    setIsExporting(true);
    try {
      const params = new URLSearchParams();
      if (selectedCourse !== "all") params.append("course", selectedCourse);
      if (selectedProdi !== "all") params.append("prodi", selectedProdi);
      if (selectedTahun !== "all") params.append("tahun", selectedTahun);
      if (selectedModul !== "all") params.append("modul", selectedModul);
      if (selectedKelompok !== "all") params.append("kelompok", selectedKelompok);
      if (selectedAsisten !== "all") params.append("evaluator", selectedAsisten);
      if (searchTerm.trim() !== "") params.append("search", searchTerm.trim());

      const res = await fetch(`/api/submissions/export?${params.toString()}`, {
        credentials: "same-origin",
        cache: "no-store",
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.error || "Gagal mengunduh file CSV");
      }

      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") || "";
      const match = disposition.match(/filename="([^"]+)"/i);
      const filename =
        match?.[1] || `REKAP_LAB_SISTEM_DIGITAL_${new Date().toISOString().slice(0, 10)}.csv`;

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (err: any) {
      alert(err.message || "Gagal mengunduh CSV.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteItem = async (id: string, npm: string) => {
    if (!confirm(`Hapus nilai mahasiswa ${npm}?`)) return;
    try {
      const res = await fetch(`/api/submissions?id=${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) fetchSubmissions();
    } catch {
      // ignore
    }
  };

  const handleClearAll = async () => {
    if (!confirm("Kosongkan rekap nilai sesuai filter saat ini?")) return;
    try {
      const params = new URLSearchParams({ clearAll: "true" });
      if (selectedCourse !== "all") params.append("course", selectedCourse);
      if (selectedProdi !== "all") params.append("prodi", selectedProdi);
      if (selectedTahun !== "all") params.append("tahun", selectedTahun);
      if (selectedAsisten !== "all") params.append("evaluator", selectedAsisten);

      const res = await fetch(`/api/submissions?${params.toString()}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) fetchSubmissions();
    } catch {
      // ignore
    }
  };

  const handleOpenEdit = (item: SubmissionItem) => {
    setEditError("");
    setEditItem(item);
    setEditForm({
      course: item.course || DEFAULT_COURSE_ID,
      prodi: item.prodi || "",
      tahun: item.tahun || "",
      npm: item.npm,
      kelompok: item.kelompok,
      modul: item.modul || 1,
      questionNumber: item.questionNumber || 1,
      score: item.score || 0,
      evaluator: item.evaluator || "",
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem) return;
    setEditSaving(true);
    setEditError("");

    try {
      const res = await fetch("/api/submissions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editItem._id, ...editForm }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal memperbarui data");
      }
      setEditItem(null);
      fetchSubmissions();
    } catch (err: any) {
      setEditError(err.message || "Gagal menyimpan perubahan");
    } finally {
      setEditSaving(false);
    }
  };

  const editCourseModules = allModules.filter((m) => m.course === editForm.course);

  return (
    <div className="space-y-4">
      {dataSource === "local-fallback" && (
        <div className="px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-[4px] text-xs text-amber-900 space-y-1">
          <div>
            Database MongoDB belum terhubung di environment ini (mode lokal sementara).
          </div>
          {dbError && (
            <div className="font-mono text-[11px] text-amber-800">
              Detail: {dbError}
            </div>
          )}
        </div>
      )}

      {/* Metrik Ringkas */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-surface border border-line rounded-[4px] p-4">
          <span className="text-[11px] font-mono text-ink-muted uppercase">Total</span>
          <div className="mt-1 text-2xl font-mono font-bold text-ink tabular-nums">
            {stats.totalStudents}
          </div>
        </div>

        <div className="bg-surface border border-line rounded-[4px] p-4">
          <span className="text-[11px] font-mono text-ink-muted uppercase">Rata-Rata</span>
          <div className="mt-1 text-2xl font-mono font-bold text-ink tabular-nums">
            {stats.avgScore}
          </div>
        </div>

        <div className="bg-surface border border-line rounded-[4px] p-4">
          <span className="text-[11px] font-mono text-ink-muted uppercase">Tertinggi</span>
          <div className="mt-1 text-2xl font-mono font-bold text-ink tabular-nums">
            {stats.maxScore}
          </div>
        </div>

        <div className="bg-surface border border-line rounded-[4px] p-4">
          <span className="text-[11px] font-mono text-ink-muted uppercase">Terendah</span>
          <div className="mt-1 text-2xl font-mono font-bold text-ink-secondary tabular-nums">
            {stats.minScore}
          </div>
        </div>
      </div>

      {/* Filter & Aksi */}
      <div className="bg-surface border border-line rounded-[4px] p-3.5 flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:flex xl:flex-wrap xl:items-center gap-2 flex-1">
          <select
            value={selectedTahun}
            onChange={(e) => setSelectedTahun(e.target.value)}
            className="w-full xl:w-auto bg-surface text-ink text-xs font-medium rounded-[3px] px-2.5 py-1.5 border border-line-strong focus:outline-none focus:border-ink"
          >
            <option value="all">Semua Tahun</option>
            {tahunList.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={selectedProdi}
            onChange={(e) => setSelectedProdi(e.target.value)}
            className="w-full xl:w-auto bg-surface text-ink text-xs font-medium rounded-[3px] px-2.5 py-1.5 border border-line-strong focus:outline-none focus:border-ink"
          >
            <option value="all">Semua Prodi</option>
            {prodiList.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            value={selectedCourse}
            onChange={(e) => {
              setSelectedCourse(e.target.value);
              setSelectedModul("all");
            }}
            className="w-full xl:w-auto bg-surface text-ink text-xs font-medium rounded-[3px] px-2.5 py-1.5 border border-line-strong focus:outline-none focus:border-ink"
          >
            <option value="all">Semua Mata Kuliah</option>
            {COURSES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={selectedModul}
            onChange={(e) => setSelectedModul(e.target.value)}
            className="w-full xl:w-auto bg-surface text-ink text-xs font-medium rounded-[3px] px-2.5 py-1.5 border border-line-strong focus:outline-none focus:border-ink"
          >
            <option value="all">Semua Modul</option>
            {selectedCourse === "all"
              ? (allModules.length > 0
                  ? Array.from(new Set(allModules.map((m) => m.modul))).sort((a, b) => a - b)
                  : [1, 2, 3, 4, 5, 6]
                ).map((num) => (
                  <option key={num} value={num}>
                    Modul {num}
                  </option>
                ))
              : visibleModules.map((m) => (
                  <option key={`${m.course}_${m.modul}`} value={m.modul}>
                    Modul {m.modul} — {m.title}
                  </option>
                ))}
          </select>

          <select
            value={selectedKelompok}
            onChange={(e) => setSelectedKelompok(e.target.value)}
            className="w-full xl:w-auto bg-surface text-ink text-xs font-medium rounded-[3px] px-2.5 py-1.5 border border-line-strong focus:outline-none focus:border-ink"
          >
            <option value="all">Semua Kelompok</option>
            {Array.from({ length: 50 }, (_, i) => `Kelompok ${i + 1}`).map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>

          <select
            value={selectedAsisten}
            onChange={(e) => setSelectedAsisten(e.target.value)}
            className="w-full xl:w-auto bg-surface text-ink text-xs font-medium rounded-[3px] px-2.5 py-1.5 border border-line-strong focus:outline-none focus:border-ink"
          >
            <option value="all">Semua Asisten</option>
            {asistenOptions.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>

          <form onSubmit={handleSearchSubmit} className="relative w-full xl:w-40">
            <input
              type="text"
              placeholder="Cari NPM..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-surface border border-line-strong rounded-[3px] pl-7 pr-3 py-1.5 text-xs font-medium text-ink focus:outline-none focus:border-ink"
            />
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2 top-1/2 -translate-y-1/2" />
          </form>
        </div>

        <div className="flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={fetchSubmissions}
            disabled={loading}
            className="p-1.5 rounded-[3px] bg-subtle hover:bg-line border border-line text-ink-secondary transition-colors"
            title="Muat Ulang"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            disabled={isExporting}
            className="px-3 py-1.5 rounded-[3px] bg-signal hover:bg-signal-hover text-white text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isExporting ? "Mengunduh..." : "Ekspor CSV"}</span>
          </button>

          {submissions.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="p-1.5 rounded-[3px] bg-subtle hover:bg-red-50 border border-line hover:border-red-300 text-ink-muted hover:text-red-700 transition-colors"
              title="Kosongkan Rekap"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Daftar Card Mobile (< md) */}
      <div className="md:hidden space-y-2.5">
        {loading ? (
          <div className="bg-surface border border-line rounded-[4px] py-10 text-center text-xs text-ink-muted">
            Memuat data...
          </div>
        ) : displayedSubmissions.length === 0 ? (
          <div className="bg-surface border border-line rounded-[4px] py-10 text-center text-xs text-ink-muted">
            Belum ada data nilai.
          </div>
        ) : (
          displayedSubmissions.map((sub, idx) => {
            const courseDef = getCourseById(sub.course);
            const modulTitle = moduleTitleMap[`${courseDef.id}_${sub.modul}`];

            return (
              <div
                key={sub._id || idx}
                className="bg-surface border border-line rounded-[4px] p-3.5 space-y-2.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono font-bold text-sm text-ink">{sub.npm}</div>
                    <div className="text-ink-secondary mt-0.5">
                      {courseDef.name} &middot; Modul {sub.modul || 1}
                      {modulTitle ? ` (${modulTitle})` : ""}
                    </div>
                  </div>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-[3px] font-mono font-bold text-xs tabular-nums border shrink-0 ${
                      sub.score >= 80
                        ? "bg-signal-soft text-signal-deep border-signal-border"
                        : sub.score >= 70
                        ? "bg-subtle text-ink border-line-strong"
                        : "bg-red-50 text-red-700 border-red-200"
                    }`}
                  >
                    {sub.score}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-secondary pt-2 border-t border-line">
                  <span className="font-mono font-semibold text-ink">{sub.tahun || "-"}</span>
                  <span>{sub.prodi || "-"}</span>
                  <span>{sub.kelompok}</span>
                  <span>Soal {sub.questionNumber}</span>
                  <span className="font-mono font-semibold text-ink">
                    {sub.evaluator || "-"}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                    {formatCompactDateTime(sub.createdAt)} WIB
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(sub)}
                      className="p-1.5 text-ink-muted hover:text-ink"
                      title="Edit"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    {sub.questionSnapshot && (
                      <button
                        type="button"
                        onClick={() => setInspectItem(sub)}
                        className="p-1.5 text-ink-muted hover:text-ink"
                        title="Lihat Soal"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(sub._id, sub.npm)}
                      className="p-1.5 text-ink-muted hover:text-red-700"
                      title="Hapus"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Tabel Rekap Desktop & Tablet (>= md) */}
      <div className="hidden md:block bg-surface border border-line rounded-[4px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-subtle border-b border-line text-ink-secondary font-mono text-[11px] uppercase">
                <th className="py-2.5 px-2.5 w-10 text-center">No</th>
                <th className="py-2.5 px-2.5">Tahun</th>
                <th className="py-2.5 px-2.5">Prodi</th>
                <th className="py-2.5 px-2.5">Mata Kuliah</th>
                <th className="py-2.5 px-2.5">Modul</th>
                <th className="py-2.5 px-2.5">NPM</th>
                <th className="py-2.5 px-2.5">Kelompok</th>
                <th className="py-2.5 px-2.5 text-center">Soal</th>
                <th className="py-2.5 px-2.5 text-center">Nilai</th>
                <th className="py-2.5 px-2.5 text-center">
                  <button
                    type="button"
                    onClick={toggleSortAsisten}
                    className="inline-flex items-center gap-1 hover:text-ink transition-colors uppercase"
                    title="Urutkan berdasarkan asisten"
                  >
                    <span>Asisten</span>
                    {sortBy === "asisten_asc" ? (
                      <ArrowUp className="w-3 h-3 text-signal" />
                    ) : sortBy === "asisten_desc" ? (
                      <ArrowDown className="w-3 h-3 text-signal" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-ink-muted" />
                    )}
                  </button>
                </th>
                <th className="py-2.5 px-2.5">Waktu</th>
                <th className="py-2.5 px-2.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-ink">
              {loading ? (
                <tr>
                  <td colSpan={12} className="py-10 text-center text-ink-muted">
                    Memuat data...
                  </td>
                </tr>
              ) : displayedSubmissions.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-10 text-center text-ink-muted">
                    Belum ada data nilai.
                  </td>
                </tr>
              ) : (
                displayedSubmissions.map((sub, idx) => {
                  const courseDef = getCourseById(sub.course);
                  const modulTitle = moduleTitleMap[`${courseDef.id}_${sub.modul}`];

                  return (
                    <tr key={sub._id || idx} className="hover:bg-subtle transition-colors">
                      <td className="py-2.5 px-2.5 text-center font-mono text-ink-muted tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-2.5 font-mono font-semibold text-ink whitespace-nowrap">
                        {sub.tahun || "-"}
                      </td>
                      <td className="py-2.5 px-2.5 text-ink-secondary whitespace-nowrap">
                        {sub.prodi || "-"}
                      </td>
                      <td className="py-2.5 px-2.5 font-medium text-ink whitespace-nowrap">
                        {courseDef.name}
                      </td>
                      <td className="py-2.5 px-2.5">
                        <span className="font-semibold text-ink whitespace-nowrap">
                          Modul {sub.modul || 1}
                        </span>
                        {modulTitle && (
                          <span className="block text-[10px] text-ink-muted truncate max-w-[130px]">
                            {modulTitle}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 font-mono font-bold text-ink whitespace-nowrap">
                        {sub.npm}
                      </td>
                      <td className="py-2.5 px-2.5 text-ink-secondary whitespace-nowrap">
                        {sub.kelompok}
                      </td>
                      <td className="py-2.5 px-2.5 text-center font-medium text-ink whitespace-nowrap">
                        Soal {sub.questionNumber}
                      </td>
                      <td className="py-2.5 px-2.5 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-[3px] font-mono font-bold text-xs tabular-nums border ${
                            sub.score >= 80
                              ? "bg-signal-soft text-signal-deep border-signal-border"
                              : sub.score >= 70
                              ? "bg-subtle text-ink border-line-strong"
                              : "bg-red-50 text-red-700 border-red-200"
                          }`}
                        >
                          {sub.score}
                        </span>
                      </td>
                      <td className="py-2.5 px-2.5 text-center font-mono font-semibold text-ink">
                        {sub.evaluator || "-"}
                      </td>
                      <td
                        className="py-2.5 px-2.5 text-ink-secondary font-mono text-[11px] whitespace-nowrap tabular-nums"
                        title={formatFullDateTime(sub.createdAt)}
                      >
                        {formatCompactDateTime(sub.createdAt)}
                      </td>
                      <td className="py-2.5 px-2.5 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(sub)}
                            className="p-1 text-ink-muted hover:text-ink"
                            title="Edit"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          {sub.questionSnapshot && (
                            <button
                              type="button"
                              onClick={() => setInspectItem(sub)}
                              className="p-1 text-ink-muted hover:text-ink"
                              title="Lihat Soal"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(sub._id, sub.npm)}
                            className="p-1 text-ink-muted hover:text-red-700"
                            title="Hapus"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Edit Data */}
      {editItem && (
        <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
          <div className="bg-surface border border-line rounded-[4px] w-full max-w-lg flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-subtle border-b border-line flex items-center justify-between">
              <h3 className="font-bold text-ink text-sm">Edit Data Nilai</h3>
              <button
                type="button"
                onClick={() => setEditItem(null)}
                className="p-1 text-ink-muted hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-5 space-y-4 text-xs">
              {editError && (
                <div className="p-2.5 rounded-[3px] bg-red-50 border border-red-200 text-red-700">
                  {editError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-ink mb-1">Prodi</label>
                  <select
                    value={editForm.prodi}
                    onChange={(e) => setEditForm({ ...editForm, prodi: e.target.value })}
                    className="w-full px-3 py-2 border border-line-strong rounded-[3px] text-xs focus:border-ink focus:outline-none"
                  >
                    <option value="">-</option>
                    {editForm.prodi && !prodiList.includes(editForm.prodi) && (
                      <option value={editForm.prodi}>{editForm.prodi}</option>
                    )}
                    {prodiList.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-ink mb-1">Tahun</label>
                  <select
                    value={editForm.tahun}
                    onChange={(e) => setEditForm({ ...editForm, tahun: e.target.value })}
                    className="w-full px-3 py-2 border border-line-strong rounded-[3px] text-xs font-mono focus:border-ink focus:outline-none"
                  >
                    <option value="">-</option>
                    {editForm.tahun && !tahunList.includes(editForm.tahun) && (
                      <option value={editForm.tahun}>{editForm.tahun}</option>
                    )}
                    {tahunList.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-ink mb-1">Mata Kuliah</label>
                <select
                  value={editForm.course}
                  onChange={(e) =>
                    setEditForm({ ...editForm, course: e.target.value as CourseId })
                  }
                  className="w-full px-3 py-2 border border-line-strong rounded-[3px] text-xs font-semibold focus:border-ink focus:outline-none"
                >
                  {COURSES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-ink mb-1">NPM</label>
                  <input
                    type="text"
                    required
                    value={editForm.npm}
                    onChange={(e) => setEditForm({ ...editForm, npm: e.target.value })}
                    className="w-full px-3 py-2 border border-line-strong rounded-[3px] text-xs font-mono font-bold uppercase focus:border-ink focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-ink mb-1">Kelompok</label>
                  <input
                    type="text"
                    required
                    value={editForm.kelompok}
                    onChange={(e) => setEditForm({ ...editForm, kelompok: e.target.value })}
                    className="w-full px-3 py-2 border border-line-strong rounded-[3px] text-xs focus:border-ink focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-ink mb-1">Modul</label>
                  <select
                    value={editForm.modul}
                    onChange={(e) =>
                      setEditForm({ ...editForm, modul: parseInt(e.target.value, 10) })
                    }
                    className="w-full px-2.5 py-2 border border-line-strong rounded-[3px] text-xs focus:border-ink focus:outline-none"
                  >
                    {editCourseModules.length > 0
                      ? editCourseModules.map((m) => (
                          <option key={m.modul} value={m.modul}>
                            Modul {m.modul}
                          </option>
                        ))
                      : [1, 2, 3, 4, 5].map((num) => (
                          <option key={num} value={num}>
                            Modul {num}
                          </option>
                        ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-ink mb-1">Nilai</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    required
                    value={editForm.score}
                    onChange={(e) =>
                      setEditForm({ ...editForm, score: parseInt(e.target.value, 10) || 0 })
                    }
                    className="w-full px-3 py-2 border border-line-strong rounded-[3px] text-xs font-mono font-bold focus:border-ink focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-ink mb-1">Kode Asisten</label>
                  {evaluators.length > 0 ? (
                    <select
                      value={editForm.evaluator}
                      onChange={(e) => setEditForm({ ...editForm, evaluator: e.target.value })}
                      className="w-full px-2.5 py-2 border border-line-strong rounded-[3px] text-xs font-mono font-semibold focus:border-ink focus:outline-none"
                    >
                      {!evaluators.includes(editForm.evaluator) && editForm.evaluator && (
                        <option value={editForm.evaluator}>{editForm.evaluator}</option>
                      )}
                      {evaluators.map((code) => (
                        <option key={code} value={code}>
                          {code}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={editForm.evaluator}
                      onChange={(e) => setEditForm({ ...editForm, evaluator: e.target.value })}
                      className="w-full px-3 py-2 border border-line-strong rounded-[3px] text-xs font-mono focus:border-ink focus:outline-none"
                    />
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-line flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditItem(null)}
                  className="px-3.5 py-2 rounded-[3px] border border-line-strong text-ink-secondary hover:text-ink font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={editSaving}
                  className="px-4 py-2 rounded-[3px] bg-signal hover:bg-signal-hover text-white font-semibold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{editSaving ? "Menyimpan..." : "Simpan"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Pratinjau Soal */}
      {inspectItem && (
        <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
          <div className="bg-surface border border-line rounded-[4px] w-full max-w-xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-subtle border-b border-line flex items-center justify-between">
              <h3 className="font-bold text-ink text-sm">
                Soal {inspectItem.questionNumber} &middot; Modul {inspectItem.modul} ({inspectItem.npm})
              </h3>
              <button
                type="button"
                onClick={() => setInspectItem(null)}
                className="p-1 text-ink-muted hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto text-xs">
              <div
                className="rich-text-content text-ink p-4 bg-subtle rounded-[3px] border border-line leading-relaxed"
                dangerouslySetInnerHTML={{
                  __html: inspectItem.questionSnapshot || "<p>Tidak ada arsip soal.</p>",
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
