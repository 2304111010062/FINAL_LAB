"use client";

import React, { useState, useEffect, useCallback } from "react";
import RichTextEditor from "./RichTextEditor";
import { COURSES, CourseId, DEFAULT_COURSE_ID, getCourseById } from "@/lib/courses";
import {
  Edit2,
  Trash2,
  X,
  RefreshCw,
  Plus,
  CheckSquare,
  Square,
  FolderPlus,
  Check,
} from "lucide-react";

interface QuestionItem {
  _id?: string;
  course: CourseId;
  modul: number;
  number: number;
  title: string;
  fontFamily: string;
  htmlContent: string;
}

interface ModuleItem {
  course: CourseId;
  modul: number;
  title: string;
  questionCount?: number;
}

export default function AdminBankSoal() {
  const [selectedCourse, setSelectedCourse] = useState<CourseId>(DEFAULT_COURSE_ID);
  const [examActiveCourse, setExamActiveCourse] = useState<CourseId>(DEFAULT_COURSE_ID);
  const [updatingCourse, setUpdatingCourse] = useState(false);

  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [selectedModul, setSelectedModul] = useState<number>(1);

  // Modal kelola modul
  const [isEditingModules, setIsEditingModules] = useState(false);
  const [tempModules, setTempModules] = useState<ModuleItem[]>([]);
  const [newModuleTitle, setNewModuleTitle] = useState("");
  const [isSavingTitles, setIsSavingTitles] = useState(false);

  // Daftar soal
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Modal tambah / edit soal
  const [editingNumber, setEditingNumber] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editHtml, setEditHtml] = useState("");
  const [isNewQuestion, setIsNewQuestion] = useState(false);

  // Multi-select
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  const activeCourseDef = getCourseById(selectedCourse);
  const activeModulObj = modules.find((m) => m.modul === selectedModul);

  const showNotice = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 2800);
  };

  useEffect(() => {
    const loadActiveCourse = async () => {
      try {
        const res = await fetch("/api/settings", { cache: "no-store" });
        const data = await res.json();
        if (data.success && data.activeCourse) {
          setExamActiveCourse(data.activeCourse);
          setSelectedCourse(data.activeCourse);
        }
      } catch {
        // ignore
      }
    };
    loadActiveCourse();
  }, []);

  const fetchModules = useCallback(async (targetCourse: CourseId, keepCurrentModul = false) => {
    try {
      const res = await fetch(`/api/modules?course=${targetCourse}`, { cache: "no-store" });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setModules(data.data);
        if (data.data.length > 0) {
          setSelectedModul((prev) => {
            if (keepCurrentModul && data.data.some((m: any) => m.modul === prev)) {
              return prev;
            }
            return data.data[0].modul;
          });
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const fetchQuestions = useCallback(
    async (targetCourse = selectedCourse, modulNum = selectedModul) => {
      setLoading(true);
      setSelectedNumbers([]);
      try {
        const res = await fetch(
          `/api/questions?course=${targetCourse}&modul=${modulNum}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (data.success) {
          setQuestions(data.data);
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    },
    [selectedCourse, selectedModul]
  );

  useEffect(() => {
    fetchModules(selectedCourse, false);
  }, [selectedCourse, fetchModules]);

  useEffect(() => {
    if (selectedModul) {
      fetchQuestions(selectedCourse, selectedModul);
    }
  }, [selectedCourse, selectedModul, fetchQuestions]);

  const handleActivateForExam = async (courseId: CourseId) => {
    setUpdatingCourse(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activeCourse: courseId }),
      });
      const data = await res.json();
      if (data.success) {
        setExamActiveCourse(courseId);
        showNotice(`Ruang Ujian aktif: ${getCourseById(courseId).name}.`);
      }
    } catch {
      // ignore
    } finally {
      setUpdatingCourse(false);
    }
  };

  const isAllSelected = questions.length > 0 && selectedNumbers.length === questions.length;

  const handleToggleSelectAll = () => {
    setSelectedNumbers(isAllSelected ? [] : questions.map((q) => q.number));
  };

  const handleToggleSelectItem = (number: number) => {
    setSelectedNumbers((prev) =>
      prev.includes(number) ? prev.filter((n) => n !== number) : [...prev, number]
    );
  };

  const handleDeleteSelected = async () => {
    if (selectedNumbers.length === 0) return;
    if (!confirm(`Hapus ${selectedNumbers.length} soal terpilih dari Modul ${selectedModul}?`)) {
      return;
    }

    setIsBulkDeleting(true);
    try {
      const res = await fetch(
        `/api/questions?course=${selectedCourse}&modul=${selectedModul}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ numbers: selectedNumbers }),
        }
      );
      const data = await res.json();
      if (data.success) {
        fetchQuestions(selectedCourse, selectedModul);
        fetchModules(selectedCourse, true);
      }
    } catch {
      // ignore
    } finally {
      setIsBulkDeleting(false);
    }
  };

  const openCreateQuestionModal = () => {
    setEditingNumber(null);
    setEditHtml("");
    setIsNewQuestion(true);
    setIsEditing(true);
  };

  const openEditModal = (q: QuestionItem) => {
    setEditingNumber(q.number);
    setEditHtml(q.htmlContent || "");
    setIsNewQuestion(false);
    setIsEditing(true);
  };

  const handleSaveQuestion = async () => {
    setIsSaving(true);
    try {
      const url = isNewQuestion ? "/api/questions" : `/api/questions/${editingNumber}`;
      const method = isNewQuestion ? "POST" : "PUT";

      const payload: any = {
        course: selectedCourse,
        modul: selectedModul,
        fontFamily: "Arial",
        htmlContent: editHtml,
      };
      if (!isNewQuestion && editingNumber !== null) {
        payload.number = editingNumber;
        payload.title = `Soal ${editingNumber}`;
      }

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal menyimpan soal");
      }

      setIsEditing(false);
      fetchQuestions(selectedCourse, selectedModul);
      fetchModules(selectedCourse, true);
      showNotice("Soal disimpan.");
    } catch (err: any) {
      alert(err.message || "Gagal menyimpan soal");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteQuestion = async (qNum: number) => {
    if (!confirm(`Hapus Soal ${qNum} dari Modul ${selectedModul}?`)) return;
    try {
      const res = await fetch(
        `/api/questions/${qNum}?course=${selectedCourse}&modul=${selectedModul}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (data.success) {
        fetchQuestions(selectedCourse, selectedModul);
        fetchModules(selectedCourse, true);
      }
    } catch {
      // ignore
    }
  };

  const openModuleTitlesModal = () => {
    setTempModules([...modules]);
    setNewModuleTitle("");
    setIsEditingModules(true);
  };

  const handleAddModule = async () => {
    if (!newModuleTitle.trim()) return;
    try {
      const res = await fetch("/api/modules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ course: selectedCourse, title: newModuleTitle.trim() }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        setTempModules([...tempModules, data.data]);
        setNewModuleTitle("");
        fetchModules(selectedCourse, true);
      }
    } catch {
      // ignore
    }
  };

  const handleDeleteModule = async (modulNum: number) => {
    if (!confirm(`Hapus Modul ${modulNum} beserta seluruh soal di dalamnya?`)) return;
    try {
      const res = await fetch(`/api/modules?course=${selectedCourse}&modul=${modulNum}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setTempModules(tempModules.filter((m) => m.modul !== modulNum));
        fetchModules(selectedCourse, false);
      }
    } catch {
      // ignore
    }
  };

  const handleSaveModuleTitles = async () => {
    setIsSavingTitles(true);
    try {
      const res = await fetch("/api/modules", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ course: selectedCourse, modules: tempModules }),
      });
      const data = await res.json();
      if (data.success) {
        setModules([...tempModules]);
        setIsEditingModules(false);
        showNotice("Daftar modul diperbarui.");
      }
    } catch {
      // ignore
    } finally {
      setIsSavingTitles(false);
    }
  };

  return (
    <div className="space-y-4">
      {feedbackMsg && (
        <div className="px-4 py-2.5 bg-ink text-surface text-xs rounded-[3px] font-medium">
          {feedbackMsg}
        </div>
      )}

      {/* Pilihan Mata Kuliah & Aktivasi Ruang Ujian */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {COURSES.map((c) => {
          const isSelected = selectedCourse === c.id;
          const isActiveInExam = examActiveCourse === c.id;
          return (
            <div
              key={c.id}
              onClick={() => setSelectedCourse(c.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") setSelectedCourse(c.id);
              }}
              className={`p-4 rounded-[4px] border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                isSelected
                  ? "bg-surface border-ink border-l-4 border-l-signal"
                  : "bg-subtle border-line hover:bg-surface"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded-[3px] shrink-0 ${
                    isSelected ? "bg-signal text-white" : "bg-surface text-ink-secondary border border-line"
                  }`}
                >
                  {c.code}
                </span>
                <span className="font-bold text-sm text-ink truncate">{c.name}</span>
              </div>

              {isActiveInExam ? (
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold px-2 py-1 rounded-[3px] bg-signal-soft text-signal-deep border border-signal-border shrink-0">
                  <Check className="w-3 h-3" />
                  Aktif di Ujian
                </span>
              ) : (
                <button
                  type="button"
                  disabled={updatingCourse}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleActivateForExam(c.id);
                  }}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-[3px] bg-surface hover:bg-signal border border-line-strong hover:border-signal text-ink hover:text-white transition-colors shrink-0"
                >
                  Aktifkan di Ujian
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Daftar Modul: Modul berapa & Judul Modul */}
      <div className="bg-surface border border-line rounded-[4px] p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-line">
          <h2 className="text-sm font-bold text-ink">
            Modul {selectedModul}{activeModulObj ? ` — ${activeModulObj.title}` : ""}
          </h2>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={openModuleTitlesModal}
              className="px-3 py-1.5 rounded-[3px] bg-subtle hover:bg-line border border-line text-ink text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>Kelola Modul</span>
            </button>

            <button
              type="button"
              onClick={openCreateQuestionModal}
              className="px-3 py-1.5 rounded-[3px] bg-signal hover:bg-signal-hover text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Soal</span>
            </button>

            <button
              type="button"
              onClick={() => fetchQuestions(selectedCourse, selectedModul)}
              disabled={loading}
              className="p-1.5 rounded-[3px] bg-subtle hover:bg-line border border-line text-ink-secondary transition-colors"
              title="Muat Ulang"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Tombol Daftar Modul */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {modules.map((m) => {
            const isSelected = selectedModul === m.modul;
            return (
              <button
                key={`${m.course}_${m.modul}`}
                type="button"
                onClick={() => setSelectedModul(m.modul)}
                className={`px-3.5 py-2.5 rounded-[3px] text-left border transition-colors flex items-center justify-between gap-2 ${
                  isSelected
                    ? "bg-signal-soft border-signal-border text-ink"
                    : "bg-subtle border-line text-ink-secondary hover:bg-surface hover:border-line-strong hover:text-ink"
                }`}
              >
                <div className="min-w-0">
                  <span className="block font-mono text-[11px] font-bold text-ink">
                    Modul {m.modul}
                  </span>
                  <span className="block text-xs truncate mt-0.5">{m.title}</span>
                </div>
                {typeof m.questionCount === "number" && (
                  <span className="font-mono text-[11px] text-ink-secondary shrink-0 tabular-nums">
                    {m.questionCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bar Seleksi Massal */}
      {questions.length > 0 && (
        <div className="bg-surface border border-line rounded-[4px] px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleToggleSelectAll}
              className="flex items-center gap-1.5 font-semibold text-ink-secondary hover:text-ink transition-colors"
            >
              {isAllSelected ? (
                <CheckSquare className="w-4 h-4 text-ink" />
              ) : (
                <Square className="w-4 h-4 text-ink-muted" />
              )}
              <span>{isAllSelected ? "Batal Pilih Semua" : "Pilih Semua"}</span>
            </button>

            {selectedNumbers.length > 0 && (
              <span className="text-ink-muted font-mono">
                {selectedNumbers.length}/{questions.length}
              </span>
            )}
          </div>

          {selectedNumbers.length > 0 && (
            <button
              type="button"
              onClick={handleDeleteSelected}
              disabled={isBulkDeleting}
              className="px-3 py-1.5 rounded-[3px] bg-red-700 hover:bg-red-800 text-surface font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isBulkDeleting ? "Menghapus..." : `Hapus (${selectedNumbers.length})`}</span>
            </button>
          )}
        </div>
      )}

      {/* Daftar Soal Modul Terpilih */}
      {loading ? (
        <div className="py-12 text-center text-ink-muted text-xs bg-surface rounded-[4px] border border-line">
          Memuat soal...
        </div>
      ) : questions.length === 0 ? (
        <div className="py-12 px-4 text-center text-ink-muted text-xs bg-surface rounded-[4px] border border-line space-y-3">
          <p>Belum ada soal di Modul {selectedModul}.</p>
          <button
            type="button"
            onClick={openCreateQuestionModal}
            className="px-3.5 py-2 rounded-[3px] bg-signal hover:bg-signal-hover text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Soal</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {questions.map((q) => {
            const hasContent = q && q.htmlContent && q.htmlContent.trim().length > 0;
            const isSelected = selectedNumbers.includes(q.number);

            return (
              <div
                key={q.number}
                className={`w-full bg-surface border rounded-[4px] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                  isSelected ? "border-ink bg-signal-tint" : "border-line hover:border-line-strong"
                }`}
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => handleToggleSelectItem(q.number)}
                    className="mt-0.5 text-ink-muted hover:text-ink transition-colors shrink-0"
                  >
                    {isSelected ? (
                      <CheckSquare className="w-4 h-4 text-ink" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0 space-y-2">
                    <h4 className="font-bold text-sm text-ink">Soal {q.number}</h4>

                    <div className="p-3 rounded-[3px] bg-subtle border border-line text-xs text-ink-secondary leading-relaxed max-h-36 overflow-y-auto rich-text-content rich-text-preview">
                      {hasContent ? (
                        <div dangerouslySetInnerHTML={{ __html: q.htmlContent }} />
                      ) : (
                        <span className="italic text-ink-muted">Kosong</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 shrink-0 border-t md:border-t-0 pt-2.5 md:pt-0 border-line">
                  <button
                    type="button"
                    onClick={() => handleDeleteQuestion(q.number)}
                    className="px-3 py-1.5 rounded-[3px] border border-line-strong bg-surface hover:bg-red-50 hover:border-red-300 text-ink-secondary hover:text-red-700 text-xs font-medium flex items-center gap-1 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(q)}
                    className="px-3.5 py-1.5 rounded-[3px] bg-signal hover:bg-signal-hover text-white text-xs font-semibold flex items-center gap-1 transition-colors"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Kelola Modul */}
      {isEditingModules && (
        <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
          <div className="bg-surface border border-line rounded-[4px] w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-5 py-3.5 bg-subtle border-b border-line flex items-center justify-between">
              <h3 className="font-bold text-ink text-sm">
                Kelola Modul &middot; {activeCourseDef.name}
              </h3>
              <button
                type="button"
                onClick={() => setIsEditingModules(false)}
                className="p-1 text-ink-muted hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newModuleTitle}
                  onChange={(e) => setNewModuleTitle(e.target.value)}
                  placeholder="Judul modul baru"
                  className="flex-1 bg-surface border border-line-strong rounded-[3px] px-3 py-2 text-xs text-ink focus:outline-none focus:border-ink"
                />
                <button
                  type="button"
                  onClick={handleAddModule}
                  disabled={!newModuleTitle.trim()}
                  className="px-3.5 py-2 rounded-[3px] bg-signal hover:bg-signal-hover disabled:opacity-40 text-white text-xs font-semibold transition-colors"
                >
                  Tambah
                </button>
              </div>

              <div className="space-y-2.5">
                {tempModules.map((m, idx) => (
                  <div key={m.modul} className="flex items-center gap-2">
                    <span className="w-16 font-mono text-xs font-bold text-ink shrink-0">
                      Modul {m.modul}
                    </span>
                    <input
                      type="text"
                      value={m.title}
                      onChange={(e) => {
                        const updated = [...tempModules];
                        updated[idx] = { ...m, title: e.target.value };
                        setTempModules(updated);
                      }}
                      className="flex-1 bg-surface border border-line-strong rounded-[3px] px-3 py-1.5 text-xs text-ink focus:outline-none focus:border-ink"
                    />
                    {tempModules.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteModule(m.modul)}
                        className="p-1.5 text-ink-muted hover:text-red-700 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="px-5 py-3 bg-subtle border-t border-line flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditingModules(false)}
                className="px-4 py-2 rounded-[3px] border border-line-strong bg-surface text-ink-secondary hover:text-ink text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveModuleTitles}
                disabled={isSavingTitles}
                className="px-5 py-2 rounded-[3px] bg-signal hover:bg-signal-hover text-white text-xs font-semibold"
              >
                {isSavingTitles ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Soal (Tanpa kolom Nomor Soal) */}
      {isEditing && (
        <div className="fixed inset-0 z-50 bg-ink/50 flex items-center justify-center p-4">
          <div className="bg-surface border border-line rounded-[4px] w-full max-w-3xl flex flex-col overflow-hidden max-h-[90vh]">
            <div className="px-5 py-3.5 bg-subtle border-b border-line flex items-center justify-between">
              <h3 className="font-bold text-ink text-sm">
                {isNewQuestion ? "Tambah Soal" : `Edit Soal ${editingNumber}`} &middot; Modul{" "}
                {selectedModul}
              </h3>

              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="p-1 text-ink-muted hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto">
              <RichTextEditor
                initialContent={editHtml}
                onChange={(html) => setEditHtml(html)}
                placeholder="Ketik isi soal..."
              />
            </div>

            <div className="px-5 py-3 bg-subtle border-t border-line flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 rounded-[3px] border border-line-strong bg-surface text-ink-secondary hover:text-ink text-xs font-semibold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveQuestion}
                disabled={isSaving}
                className="px-5 py-2 rounded-[3px] bg-signal hover:bg-signal-hover text-white text-xs font-semibold"
              >
                {isSaving ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
