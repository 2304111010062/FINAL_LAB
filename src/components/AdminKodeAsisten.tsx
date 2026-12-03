"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Plus, X } from "lucide-react";

export default function AdminKodeAsisten() {
  const [codes, setCodes] = useState<string[]>([]);
  const [newCode, setNewCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCodes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/evaluators", { cache: "no-store" });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setCodes(data.data);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCodes();
  }, [fetchCodes]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newCode.trim().toUpperCase();
    if (!cleaned) return;

    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/evaluators", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: cleaned }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal menambah kode asisten");
      }
      setCodes(data.data);
      setNewCode("");
    } catch (err: any) {
      setError(err.message || "Gagal menambah kode");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (code: string) => {
    if (!confirm(`Hapus kode asisten "${code}"?`)) return;
    setError(null);
    try {
      const res = await fetch(`/api/evaluators?code=${encodeURIComponent(code)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal menghapus kode asisten");
      }
      setCodes(data.data);
    } catch (err: any) {
      setError(err.message || "Gagal menghapus kode");
    }
  };

  return (
    <div className="bg-surface border border-line rounded-[4px] p-5 space-y-5 w-full max-w-3xl">
      <h2 className="text-sm font-bold text-ink pb-3 border-b border-line">
        Daftar Kode Asisten
      </h2>

      {error && (
        <div className="px-3 py-2 rounded-[3px] bg-red-50 border border-red-200 text-red-700 text-xs">
          {error}
        </div>
      )}

      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          type="text"
          maxLength={12}
          placeholder="Kode baru (misal: RZ)"
          value={newCode}
          onChange={(e) => setNewCode(e.target.value.toUpperCase())}
          className="flex-1 bg-surface border border-line-strong rounded-[3px] px-3 py-2 text-xs font-mono font-bold uppercase text-ink focus:outline-none focus:border-ink"
        />
        <button
          type="submit"
          disabled={saving || !newCode.trim()}
          className="px-4 py-2 rounded-[3px] bg-signal hover:bg-signal-hover text-white text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-45"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Tambah</span>
        </button>
      </form>

      {loading ? (
        <p className="text-xs text-ink-muted">Memuat...</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {codes.map((code) => (
            <div
              key={code}
              className="inline-flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-[3px] bg-subtle border border-line text-xs font-mono font-bold text-ink"
            >
              <span>{code}</span>
              {codes.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleDelete(code)}
                  className="p-0.5 text-ink-muted hover:text-red-700 transition-colors"
                  title={`Hapus ${code}`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
