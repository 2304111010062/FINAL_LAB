import { NextResponse } from "next/server";
import { connectToDatabase, getLastDbError, localStore } from "@/lib/db";
import Submission from "@/models/Submission";
import { requireAuthResponse } from "@/lib/auth";
import { sanitizeQuestionHtml } from "@/lib/sanitize";
import {
  buildCourseMongoFilter,
  CourseId,
  DEFAULT_COURSE_ID,
  isValidCourseId,
  normalizeCourseId,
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

    if (db) {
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

      const rawSubmissions = await Submission.find(query).sort({ createdAt: -1 }).lean();
      const submissions = rawSubmissions.map((s: any) => ({
        ...s,
        course: s.course || DEFAULT_COURSE_ID,
        prodi: s.prodi || "",
        tahun: s.tahun || "",
      }));

      const total = submissions.length;
      let avgScore = 0;
      let maxScore = 0;
      let minScore = 0;

      if (total > 0) {
        const sum = submissions.reduce((acc, curr) => acc + (curr.score || 0), 0);
        avgScore = Math.round((sum / total) * 10) / 10;
        maxScore = Math.max(...submissions.map((s) => s.score || 0));
        minScore = Math.min(...submissions.map((s) => s.score || 0));
      }

      return NextResponse.json({
        success: true,
        source: "mongodb-atlas",
        total,
        stats: { totalStudents: total, targetCapacity: 500, avgScore, maxScore, minScore },
        data: submissions,
      });
    }

    let list = localStore.submissions.map((s) => ({
      ...s,
      course: s.course || DEFAULT_COURSE_ID,
      prodi: s.prodi || "",
      tahun: s.tahun || "",
    }));

    if (courseParam && courseParam !== "all" && isValidCourseId(courseParam)) {
      list = list.filter((s) => s.course === courseParam);
    }
    if (prodiParam && prodiParam !== "all") {
      list = list.filter((s) => s.prodi === prodiParam);
    }
    if (tahunParam && tahunParam !== "all") {
      list = list.filter((s) => s.tahun === tahunParam);
    }
    if (modul && modul !== "all") {
      const mNum = parseInt(modul, 10);
      list = list.filter((s) => s.modul === mNum);
    }
    if (kelompok && kelompok !== "all") {
      list = list.filter((s) => s.kelompok === kelompok);
    }
    if (evaluatorParam && evaluatorParam !== "all") {
      const targetEval = evaluatorParam.trim().toUpperCase();
      list = list.filter((s) => (s.evaluator || "").toUpperCase() === targetEval);
    }
    if (search && search.trim() !== "") {
      const term = search.trim().toLowerCase();
      list = list.filter((s) => s.npm.toLowerCase().includes(term));
    }

    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const total = list.length;
    let avgScore = 0;
    let maxScore = 0;
    let minScore = 0;

    if (total > 0) {
      const sum = list.reduce((acc, curr) => acc + (curr.score || 0), 0);
      avgScore = Math.round((sum / total) * 10) / 10;
      maxScore = Math.max(...list.map((s) => s.score || 0));
      minScore = Math.min(...list.map((s) => s.score || 0));
    }

    return NextResponse.json({
      success: true,
      source: "local-fallback",
      dbError: getLastDbError(),
      total,
      stats: { totalStudents: total, targetCapacity: 500, avgScore, maxScore, minScore },
      data: list,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Gagal memuat rekap nilai" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const authErr = requireAuthResponse(req);
  if (authErr) return authErr;

  try {
    const body = await req.json();
    const {
      course,
      prodi,
      tahun,
      modul,
      npm,
      kelompok,
      questionNumber,
      questionSnapshot,
      score,
      evaluator,
    } = body;

    if (!npm || npm.trim() === "") {
      return NextResponse.json({ success: false, error: "NPM wajib diisi" }, { status: 400 });
    }

    if (!kelompok || kelompok.trim() === "") {
      return NextResponse.json({ success: false, error: "Kelompok wajib dipilih" }, { status: 400 });
    }

    const numericScore = Number(score);
    if (isNaN(numericScore) || numericScore < 0 || numericScore > 100) {
      return NextResponse.json(
        { success: false, error: "Nilai harus berupa angka 0 - 100" },
        { status: 400 }
      );
    }

    const normalizedCourse: CourseId = normalizeCourseId(course);
    const submissionData = {
      course: normalizedCourse,
      prodi: prodi ? String(prodi).trim() : "",
      tahun: tahun ? String(tahun).trim() : "",
      modul: parseInt(modul || "1", 10),
      npm: npm.trim().toUpperCase(),
      kelompok: kelompok.trim(),
      questionNumber: Number(questionNumber),
      questionSnapshot: sanitizeQuestionHtml(questionSnapshot || ""),
      score: numericScore,
      notes: "",
      evaluator: evaluator ? evaluator.trim().toUpperCase() : "-",
      createdAt: new Date(),
    };

    const db = await connectToDatabase();

    if (db) {
      const created = await Submission.create(submissionData);
      return NextResponse.json({ success: true, data: created });
    }

    const localEntry = {
      _id: "local_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
      ...submissionData,
      updatedAt: new Date(),
    };
    localStore.submissions.unshift(localEntry);

    return NextResponse.json({ success: true, data: localEntry });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Gagal menyimpan nilai" },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  const authErr = requireAuthResponse(req);
  if (authErr) return authErr;

  try {
    const body = await req.json();
    const { id, course, prodi, tahun, modul, npm, kelompok, questionNumber, score, evaluator } =
      body;

    if (!id) {
      return NextResponse.json({ success: false, error: "ID wajib ada" }, { status: 400 });
    }
    if (!npm || npm.trim() === "") {
      return NextResponse.json({ success: false, error: "NPM wajib diisi" }, { status: 400 });
    }
    if (!kelompok || kelompok.trim() === "") {
      return NextResponse.json({ success: false, error: "Kelompok wajib diisi" }, { status: 400 });
    }

    const numericScore = Number(score);
    if (isNaN(numericScore) || numericScore < 0 || numericScore > 100) {
      return NextResponse.json(
        { success: false, error: "Nilai harus berupa angka 0 - 100" },
        { status: 400 }
      );
    }

    const updatePayload: any = {
      npm: npm.trim().toUpperCase(),
      kelompok: kelompok.trim(),
      score: numericScore,
      evaluator: evaluator !== undefined ? evaluator.trim().toUpperCase() : "-",
    };

    if (course && isValidCourseId(course)) {
      updatePayload.course = course;
    }
    if (prodi !== undefined) {
      updatePayload.prodi = String(prodi).trim();
    }
    if (tahun !== undefined) {
      updatePayload.tahun = String(tahun).trim();
    }
    if (modul !== undefined) {
      updatePayload.modul = parseInt(modul, 10);
    }
    if (questionNumber !== undefined && questionNumber !== "") {
      updatePayload.questionNumber = Number(questionNumber);
    }

    const db = await connectToDatabase();

    if (db) {
      const updated = await Submission.findByIdAndUpdate(
        id,
        { $set: updatePayload },
        { new: true, runValidators: true }
      );
      if (!updated) {
        return NextResponse.json({ success: false, error: "Data tidak ditemukan" }, { status: 404 });
      }
      return NextResponse.json({ success: true, data: updated });
    }

    const idx = localStore.submissions.findIndex((s) => s._id?.toString() === id);
    if (idx !== -1) {
      localStore.submissions[idx] = {
        ...localStore.submissions[idx],
        ...updatePayload,
        updatedAt: new Date(),
      };
      return NextResponse.json({ success: true, data: localStore.submissions[idx] });
    }

    return NextResponse.json({ success: false, error: "Data tidak ditemukan" }, { status: 404 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Gagal memperbarui data" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const authErr = requireAuthResponse(req);
  if (authErr) return authErr;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const clearAll = searchParams.get("clearAll");
    const courseParam = searchParams.get("course");
    const prodiParam = searchParams.get("prodi");
    const tahunParam = searchParams.get("tahun");
    const evaluatorParam = searchParams.get("evaluator");

    const db = await connectToDatabase();

    if (clearAll === "true") {
      const filter: any = {};
      if (courseParam && courseParam !== "all" && isValidCourseId(courseParam)) {
        Object.assign(filter, buildCourseMongoFilter(courseParam));
      }
      if (prodiParam && prodiParam !== "all") {
        filter.prodi = prodiParam;
      }
      if (tahunParam && tahunParam !== "all") {
        filter.tahun = tahunParam;
      }
      if (evaluatorParam && evaluatorParam !== "all") {
        filter.evaluator = evaluatorParam.trim().toUpperCase();
      }

      if (db) await Submission.deleteMany(filter);

      localStore.submissions = localStore.submissions.filter((s) => {
        if (courseParam && courseParam !== "all" && (s.course || DEFAULT_COURSE_ID) !== courseParam) {
          return true;
        }
        if (prodiParam && prodiParam !== "all" && (s.prodi || "") !== prodiParam) {
          return true;
        }
        if (tahunParam && tahunParam !== "all" && (s.tahun || "") !== tahunParam) {
          return true;
        }
        if (
          evaluatorParam &&
          evaluatorParam !== "all" &&
          (s.evaluator || "").toUpperCase() !== evaluatorParam.trim().toUpperCase()
        ) {
          return true;
        }
        return false;
      });
      return NextResponse.json({ success: true });
    }

    if (id) {
      if (db) {
        await Submission.findByIdAndDelete(id);
      } else {
        localStore.submissions = localStore.submissions.filter((s) => s._id?.toString() !== id);
      }
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: "ID diperlukan" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
