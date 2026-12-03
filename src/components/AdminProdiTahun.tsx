"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Plus, Check, Edit2, Trash2, X } from "lucide-react";
import { CourseId, DEFAULT_COURSE_ID, getCourseById } from "@/lib/courses";

export default function AdminProdiTahun() {
  const [activeCourse, setActiveCourse] = useState<CourseId>(DEFAULT_COURSE_ID);
  const [activeProdi, setActiveProdi] = useState<string>("");
  const [activeTahun, setActiveTahun] = useState<string>("");
  const [prodiList, setProdiList] = useState<string[]>([]);
  const [tahunList, setTahunList] = useState<string[]>([]);

  const [newProdi, setNewProdi] = useState("");
  const [newTahun, setNewTahun] = useState("");

  const [editingProdiIdx, setEditingProdiIdx] = useState<number | null>(null);
  const [editingProdiVal, setEditingProdiVal] = useState("");

  const [editingTahunIdx, setEditingTahunIdx] = useState<number | null>(null);
  const [editingTahunVal, setEditingTahunVal] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2600);
  };

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setActiveCourse(data.activeCourse || DEFAULT_COURSE_ID);
        setActiveProdi(data.activeProdi || "");
        setActiveTahun(data.activeTahun || "");
        setProdiList(Array.isArray(data.prodiList) ? data.prodiList : []);
        setTahunList(Array.isArray(data.tahunList) ? data.tahunList : []);
      }
    } catch {
      setError("Gagal memuat pengaturan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const saveSettings = async (payload: Record<string, any>, successMsg: string) => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal menyimpan");
      }
      setActiveCourse(data.activeCourse);
      setActiveProdi(data.activeProdi);
      setActiveTahun(data.activeTahun);
      setProdiList(data.prodiList);
      setTahunList(data.tahunList);
      showNotice(successMsg);
    } catch (err: any) {
      setError(err.message || "Gagal menyimpan perubahan");
    } finally {
      setSaving(false);
    }
  };

  // --- CRUD PRODI ---
  const handleAddProdi = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newProdi.trim();
    if (!trimmed) return;
    if (prodiList.some((p) => p.toLowerCase() === trimmed.toLowerCase())) {
      setError(`Prodi "${trimmed}" sudah ada.`);
      return;
    }
    setNewProdi("");
    await saveSettings({ prodiList: [...prodiList, trimmed] }, `Prodi "${trimmed}" ditambahkan.`);
  };

  const handleSaveRenameProdi = async (idx: number) => {
    const trimmed = editingProdiVal.trim();
    if (!trimmed) return;
    const oldVal = prodiList[idx];
    if (
      trimmed.toLowerCase() !== oldVal.toLowerCase() &&
      prodiList.some((p) => p.toLowerCase() === trimmed.toLowerCase())
    ) {
      setError(`Prodi "${trimmed}" sudah ada.`);
      return;
    }
    const updatedList = [...prodiList];
    updatedList[idx] = trimmed;
    const payload: Record<string, any> = { prodiList: updatedList };
    if (activeProdi === oldVal) payload.activeProdi = trimmed;
    setEditingProdiIdx(null);
    await saveSettings(payload, "Nama prodi diperbarui.");
  };

  const handleDeleteProdi = async (item: string) => {
    if (prodiList.length <= 1) return;
    if (!confirm(`Hapus prodi "${item}"?`)) return;
    const updatedList = prodiList.filter((p) => p !== item);
    await saveSettings({ prodiList: updatedList }, `Prodi "${item}" dihapus.`);
  };

  // --- CRUD TAHUN ---
  const handleAddTahun = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTahun.trim();
    if (!trimmed) return;
    if (tahunList.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      setError(`Tahun "${trimmed}" sudah ada.`);
      return;
    }
    setNewTahun("");
    await saveSettings({ tahunList: [...tahunList, trimmed] }, `Tahun "${trimmed}" ditambahkan.`);
  };

  const handleSaveRenameTahun = async (idx: number) => {
    const trimmed = editingTahunVal.trim();
    if (!trimmed) return;
    const oldVal = tahunList[idx];
    if (
      trimmed.toLowerCase() !== oldVal.toLowerCase() &&
      tahunList.some((t) => t.toLowerCase() === trimmed.toLowerCase())
    ) {
      setError(`Tahun "${trimmed}" sudah ada.`);
      return;
    }
    const updatedList = [...tahunList];
    updatedList[idx] = trimmed;
    const payload: Record<string, any> = { tahunList: updatedList };
    if (activeTahun === oldVal) payload.activeTahun = trimmed;
    setEditingTahunIdx(null);
    await saveSettings(payload, "Tahun diperbarui.");
  };

  const handleDeleteTahun = async (item: string) => {
    if (tahunList.length <= 1) return;
    if (!confirm(`Hapus tahun "${item}"?`)) return;
    const updatedList = tahunList.filter((t) => t !== item);
    await saveSettings({ tahunList: updatedList }, `Tahun "${item}" dihapus.`);
  };

  const courseDef = getCourseById(activeCourse);

  return (
    <div className="space-y-4">
      {notice && (
        <div className="px-4 py-2.5 bg-ink text-surface text-xs rounded-[3px] font-medium">
          {notice}
        </div>
      )}

      {error && (
        <div className="px-4 py-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-[3px]">
          {error}
        </div>
      )}

      {/* Ringkasan Ujian Aktif */}
      <div className="bg-surface border border-line border-l-4 border-l-signal rounded-[4px] p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="block font-mono text-[11px] uppercase text-ink-muted">
            Ujian Aktif Saat Ini
          </span>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
            <span>{courseDef.name}</span>
            <span className="text-ink-muted">&middot;</span>
            <span>{activeProdi || "-"}</span>
            <span className="text-ink-muted">&middot;</span>
            <span className="font-mono text-signal">{activeTahun || "-"}</span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-10 text-center text-xs text-ink-muted bg-surface border border-line rounded-[4px]">
          Memuat...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
          {/* Kolom Prodi */}
          <div className="bg-surface border border-line rounded-[4px] p-5 space-y-4">
            <h2 className="text-sm font-bold text-ink pb-2.5 border-b border-line">
              Program Studi (Prodi)
            </h2>

            <form onSubmit={handleAddProdi} className="flex gap-2">
              <input
                type="text"
                placeholder="Tambah prodi (misal: Teknik Elektro)"
                value={newProdi}
                onChange={(e) => setNewProdi(e.target.value)}
                className="flex-1 bg-surface border border-line-strong rounded-[3px] px-3 py-2 text-xs text-ink focus:outline-none focus:border-ink"
              />
              <button
                type="submit"
                disabled={saving || !newProdi.trim()}
                className="px-3.5 py-2 rounded-[3px] bg-signal hover:bg-signal-hover text-white text-xs font-semibold flex items-center gap-1 transition-colors disabled:opacity-45"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah</span>
              </button>
            </form>

            <div className="divide-y divide-line border border-line rounded-[3px]">
              {prodiList.map((item, idx) => {
                const isActive = activeProdi === item;
                const isRowEditing = editingProdiIdx === idx;

                return (
                  <div
                    key={`${item}_${idx}`}
                    className={`px-3 py-2.5 flex items-center justify-between gap-2 ${
                      isActive ? "bg-signal-tint" : "bg-surface"
                    }`}
                  >
                    {isRowEditing ? (
                      <div className="flex items-center gap-1.5 flex-1">
                        <input
                          type="text"
                          value={editingProdiVal}
                          onChange={(e) => setEditingProdiVal(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleSaveRenameProdi(idx);
                            if (e.key === "Escape") setEditingProdiIdx(null);
                          }}
                          autoFocus
                          className="flex-1 bg-surface border border-ink rounded-[3px] px-2.5 py-1 text-xs text-ink focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveRenameProdi(idx)}
                          className="p-1.5 rounded-[3px] bg-signal text-white"
                          title="Simpan"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingProdiIdx(null)}
                          className="p-1.5 text-ink-muted hover:text-ink"
                          title="Batal"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <span
                          className={`text-xs truncate ${
                            isActive ? "font-bold text-ink" : "font-medium text-ink-secondary"
                          }`}
                        >
                          {item}
                        </span>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isActive ? (
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold px-2 py-0.5 rounded-[3px] bg-signal-soft text-signal-deep border border-signal-border">
                              <Check className="w-3 h-3" />
                              Aktif
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() =>
                                saveSettings({ activeProdi: item }, `Prodi aktif: ${item}.`)
                              }
                              className="text-[11px] font-semibold px-2 py-0.5 rounded-[3px] border border-line-strong bg-surface hover:bg-signal hover:border-signal text-ink hover:text-white transition-colors"
                            >
                              Aktifkan
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setEditingProdiIdx(idx);
                              setEditingProdiVal(item);
                            }}
                            className="p-1 text-ink-muted hover:text-ink"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {prodiList.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleDeleteProdi(item)}
                              className="p-1 text-ink-muted hover:text-red-700"
                              title="Hapus"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Kolom Tahun / Periode */}
          <div className="bg-surface border border-line rounded-[4px] p-5 space-y-4">
            <h2 className="text-sm font-bold text-ink pb-2.5 border-b border-line">
              Tahun / Periode Ujian
            </h2>

            <form onSubmit={handleAddTahun} className="flex gap-2">
              <input
                type="text"
                placeholder="Tambah tahun (misal: 2026 atau 2026/2027)"
                value={newTahun}
                onChange={(e) => setNewTahun(e.target.value)}
                className="flex-1 bg-surface border border-line-strong rounded-[3px] px-3 py-2 text-xs font-mono text-ink focus:outline-none focus:border-ink"
              />
              <button
                type="submit"
                disabled={saving || !newTahun.trim()}
                className="px-3.5 py-2 rounded-[3px] bg-signal hover:bg-signal-hover text-white text-xs font-semibold flex items-center gap-1 transition-colors disabled:opacity-45"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah</span>
              </button>
            </form>

            <div className="divide-y divide-line border border-line rounded-[3px]">
              {tahunList.map((item, idx) => {
                const isActive = activeTahun === item;
                const isRowEditing = editingTahunIdx === idx;

                return (
                  <div
                    key={`${item}_${idx}`}
                    className={`px-3 py-2.5 flex items-center justify-between gap-2 ${
                      isActive ? "bg-signal-tint" : "bg-surface"
                    }`}
                  >
                    {isRowEditing ? (
                      <div className="flex items-center gap-1.5 flex-1">
                        <input
                          type="text"
                          value={editingTahunVal}
                          onChange={(e) => setEditingTahunVal(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleSaveRenameTahun(idx);
                            if (e.key === "Escape") setEditingTahunIdx(null);
                          }}
                          autoFocus
                          className="flex-1 bg-surface border border-ink rounded-[3px] px-2.5 py-1 text-xs font-mono text-ink focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveRenameTahun(idx)}
                          className="p-1.5 rounded-[3px] bg-signal text-white"
                          title="Simpan"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTahunIdx(null)}
                          className="p-1.5 text-ink-muted hover:text-ink"
                          title="Batal"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <span
                          className={`text-xs font-mono truncate ${
                            isActive ? "font-bold text-ink" : "font-medium text-ink-secondary"
                          }`}
                        >
                          {item}
                        </span>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isActive ? (
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold px-2 py-0.5 rounded-[3px] bg-signal-soft text-signal-deep border border-signal-border">
                              <Check className="w-3 h-3" />
                              Aktif
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() =>
                                saveSettings({ activeTahun: item }, `Tahun aktif: ${item}.`)
                              }
                              className="text-[11px] font-semibold px-2 py-0.5 rounded-[3px] border border-line-strong bg-surface hover:bg-signal hover:border-signal text-ink hover:text-white transition-colors"
                            >
                              Aktifkan
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setEditingTahunIdx(idx);
                              setEditingTahunVal(item);
                            }}
                            className="p-1 text-ink-muted hover:text-ink"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {tahunList.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleDeleteTahun(item)}
                              className="p-1 text-ink-muted hover:text-red-700"
                              title="Hapus"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
