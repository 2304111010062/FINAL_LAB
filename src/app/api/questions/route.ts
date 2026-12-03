import { NextResponse } from "next/server";
import { connectToDatabase, localStore } from "@/lib/db";
import Question from "@/models/Question";
import SpinBag from "@/models/SpinBag";
import { requireAuthResponse } from "@/lib/auth";
import { sanitizeQuestionHtml } from "@/lib/sanitize";
import { buildCourseMongoFilter, CourseId, normalizeCourseId } from "@/lib/courses";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const authErr = requireAuthResponse(req);
  if (authErr) return authErr;

  try {
    const { searchParams } = new URL(req.url);
    const course: CourseId = normalizeCourseId(searchParams.get("course"));
    const modul = parseInt(searchParams.get("modul") || "1", 10);
    const targetModul = isNaN(modul) || modul < 1 ? 1 : modul;

    const db = await connectToDatabase();

    if (db) {
      const questions = await Question.find({
        ...buildCourseMongoFilter(course),
        modul: targetModul,
      })
        .sort({ number: 1 })
        .lean();

      return NextResponse.json({
        success: true,
        course,
        modul: targetModul,
        total: (questions || []).length,
        data: questions || [],
      });
    }

    const fallbackList: any[] = [];
    const prefix = `${course}_${targetModul}_`;
    Array.from(localStore.questions.entries()).forEach(([key, val]) => {
      if (key.startsWith(prefix)) {
        fallbackList.push(val);
      }
    });
    fallbackList.sort((a, b) => a.number - b.number);

    return NextResponse.json({
      success: true,
      course,
      modul: targetModul,
      total: fallbackList.length,
      data: fallbackList,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Gagal memuat soal" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const authErr = requireAuthResponse(req);
  if (authErr) return authErr;

  try {
    const body = await req.json();
    const course: CourseId = normalizeCourseId(body.course);
    const { modul, number, title, htmlContent, fontFamily } = body;
    const modulNum = parseInt(modul || "1", 10);
    const cleanHtml = sanitizeQuestionHtml(htmlContent) || "<p>Ketik soal di sini...</p>";

    const db = await connectToDatabase();

    let targetNumber = parseInt(number, 10);
    if (isNaN(targetNumber) || targetNumber < 1) {
      if (db) {
        const highest = await Question.findOne({
          ...buildCourseMongoFilter(course),
          modul: modulNum,
        })
          .sort({ number: -1 })
          .lean();
        targetNumber = highest ? highest.number + 1 : 1;
      } else {
        let maxNum = 0;
        const prefix = `${course}_${modulNum}_`;
        Array.from(localStore.questions.entries()).forEach(([k, v]) => {
          if (k.startsWith(prefix) && v.number > maxNum) {
            maxNum = v.number;
          }
        });
        targetNumber = maxNum + 1;
      }
    }

    const finalTitle = (title || "").trim() || `Soal ${targetNumber}`;

    if (db) {
      const updated = await Question.findOneAndUpdate(
        { ...buildCourseMongoFilter(course), modul: modulNum, number: targetNumber },
        {
          $set: {
            course,
            modul: modulNum,
            number: targetNumber,
            title: finalTitle,
            htmlContent: cleanHtml,
            fontFamily: fontFamily || "Arial",
          },
        },
        { upsert: true, new: true, runValidators: true }
      );

      // Reset remaining bag agar soal baru ikut diundi
      await SpinBag.updateOne({ course, modul: modulNum }, { $set: { remaining: [] } });

      return NextResponse.json({
        success: true,
        data: updated,
      });
    }

    const item = {
      course,
      modul: modulNum,
      number: targetNumber,
      title: finalTitle,
      htmlContent: cleanHtml,
      fontFamily: fontFamily || "Arial",
      updatedAt: new Date(),
    };
    localStore.questions.set(`${course}_${modulNum}_${targetNumber}`, item);
    localStore.spinBags.delete(`${course}_${modulNum}`);

    return NextResponse.json({
      success: true,
      data: item,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Gagal menyimpan soal" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const authErr = requireAuthResponse(req);
  if (authErr) return authErr;

  try {
    const { searchParams } = new URL(req.url);
    const course: CourseId = normalizeCourseId(searchParams.get("course"));
    const modul = parseInt(searchParams.get("modul") || "1", 10);
    const clearAll = searchParams.get("clearAll") === "true";

    let numbers: number[] = [];
    try {
      const body = await req.json();
      if (Array.isArray(body.numbers)) {
        numbers = body.numbers
          .map((n: any) => parseInt(n, 10))
          .filter((n: number) => !isNaN(n));
      }
    } catch {
      // no body
    }

    const db = await connectToDatabase();

    if (clearAll) {
      if (db) {
        await Question.deleteMany({ ...buildCourseMongoFilter(course), modul });
        await SpinBag.deleteOne({ course, modul });
      }
      const prefix = `${course}_${modul}_`;
      Array.from(localStore.questions.keys()).forEach((k) => {
        if (k.startsWith(prefix)) {
          localStore.questions.delete(k);
        }
      });
      localStore.spinBags.delete(`${course}_${modul}`);
      return NextResponse.json({ success: true });
    }

    if (numbers.length > 0) {
      if (db) {
        await Question.deleteMany({
          ...buildCourseMongoFilter(course),
          modul,
          number: { $in: numbers },
        });
      }
      numbers.forEach((num) => {
        localStore.questions.delete(`${course}_${modul}_${num}`);
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json(
      { success: false, error: "Tentukan soal yang ingin dihapus" },
      { status: 400 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Gagal menghapus soal" },
      { status: 500 }
    );
  }
}
