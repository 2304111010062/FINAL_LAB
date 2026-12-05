import { NextResponse } from "next/server";
import { connectToDatabase, localStore } from "@/lib/db";
import Submission from "@/models/Submission";
import { requireAuthResponse } from "@/lib/auth";
import {
  buildCourseMongoFilter,
  DEFAULT_COURSE_ID,
  getCourseById,
  isValidCourseId,
} from "@/lib/courses";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const authErr = requireAuthResponse(req);
  if (authErr) return authErr;

  try {
    const { searchParams } = new URL(req.url);
    const courseParam = searchParams.get("course");
    const prodiParam = searchParams.get("prodi");
    const tahunParam = searchParams.get("tahun");
    const modul = searchParams.get("modul");
    const kelompok = searchParams.get("kelompok");
    const evaluatorParam = searchParams.get("evaluator");
    const search = searchParams.get("search");

    const db = await connectToDatabase();
    let submissions: any[] = [];

    const query: any = {};
    if (courseParam && courseParam !== "all" && isValidCourseId(courseParam)) {
      Object.assign(query, buildCourseMongoFilter(courseParam));
    }
    if (prodiParam && prodiParam !== "all") {
      query.prodi = prodiParam;
    }
    if (tahunParam && tahunParam !== "all") {
      query.tahun = tahunParam;
    }
    if (modul && modul !== "all") {
      query.modul = parseInt(modul, 10);
    }
    if (kelompok && kelompok !== "all") {
      query.kelompok = kelompok;
    }
    if (evaluatorParam && evaluatorParam !== "all") {
      query.evaluator = evaluatorParam.trim().toUpperCase();
    }
    if (search && search.trim() !== "") {
      query.npm = { $regex: search.trim(), $options: "i" };
    }

    if (db) {
      submissions = await Submission.find(query)
        .sort({ tahun: -1, prodi: 1, course: 1, modul: 1, kelompok: 1, npm: 1 })
        .lean();
    } else {
      submissions = localStore.submissions.map((s) => ({
        ...s,
        course: s.course || DEFAULT_COURSE_ID,
        prodi: s.prodi || "",
        tahun: s.tahun || "",
      }));
      if (courseParam && courseParam !== "all" && isValidCourseId(courseParam)) {
        submissions = submissions.filter((s) => s.course === courseParam);
      }
      if (prodiParam && prodiParam !== "all") {
        submissions = submissions.filter((s) => s.prodi === prodiParam);
      }
      if (tahunParam && tahunParam !== "all") {
        submissions = submissions.filter((s) => s.tahun === tahunParam);
      }
      if (modul && modul !== "all") {
        const m = parseInt(modul, 10);
        submissions = submissions.filter((s) => s.modul === m);
      }
      if (kelompok && kelompok !== "all") {
        submissions = submissions.filter((s) => s.kelompok === kelompok);
      }
      if (evaluatorParam && evaluatorParam !== "all") {
        const targetEval = evaluatorParam.trim().toUpperCase();
        submissions = submissions.filter((s) => (s.evaluator || "").toUpperCase() === targetEval);
      }
      if (search && search.trim() !== "") {
        const term = search.trim().toLowerCase();
        submissions = submissions.filter((s) => (s.npm || "").toLowerCase().includes(term));
      }
      submissions.sort(
        (a, b) =>
          (b.tahun || "").localeCompare(a.tahun || "") ||
          (a.prodi || "").localeCompare(b.prodi || "") ||
          (a.course || "").localeCompare(b.course || "") ||
          a.modul - b.modul ||
          (a.npm || "").localeCompare(b.npm || "")
      );
    }

    const headers = [
      "No",
      "Tahun",
      "Prodi",
      "Mata Kuliah",
      "Modul",
      "NPM",
      "Kelompok",
      "Soal",
      "Nilai",
      "Kode Asisten",
      "Waktu Ujian (WIB)",
    ];

    const rows = submissions.map((sub, idx) => {
      const courseDef = getCourseById(sub.course);
      const dateStr = sub.createdAt
        ? new Date(sub.createdAt).toLocaleString("id-ID", {
            timeZone: "Asia/Jakarta",
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }) + " WIB"
        : "-";

      return [
        idx + 1,
        `"${String(sub.tahun || "-").replace(/"/g, '""')}"`,
        `"${String(sub.prodi || "-").replace(/"/g, '""')}"`,
        `"${courseDef.name}"`,
        `"Modul ${sub.modul || 1}"`,
        `"${String(sub.npm || "").replace(/"/g, '""')}"`,
        `"${String(sub.kelompok || "").replace(/"/g, '""')}"`,
        `"Soal ${sub.questionNumber || ""}"`,
        sub.score ?? "",
        `"${String(sub.evaluator || "").replace(/"/g, '""')}"`,
        `"${dateStr}"`,
      ].join(",");
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\r\n");
    const safeSlug = (v: string) => v.replace(/[^a-zA-Z0-9_-]/g, "_").toUpperCase();
    const parts = ["REKAP_LAB_SISTEM_DIGITAL"];
    if (tahunParam && tahunParam !== "all") parts.push(safeSlug(tahunParam));
    if (prodiParam && prodiParam !== "all") parts.push(safeSlug(prodiParam));
    if (courseParam && courseParam !== "all" && isValidCourseId(courseParam)) {
      parts.push(getCourseById(courseParam).code);
    }
    if (modul && modul !== "all") parts.push(`MODUL_${modul}`);
    if (kelompok && kelompok !== "all") parts.push(safeSlug(kelompok));
    if (evaluatorParam && evaluatorParam !== "all") {
      parts.push(`ASISTEN_${safeSlug(evaluatorParam)}`);
    }
    parts.push(new Date().toISOString().slice(0, 10));
    const filename = `${parts.join("_")}.csv`;

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ success: false, error: "Gagal ekspor CSV" }, { status: 500 });
  }
}
