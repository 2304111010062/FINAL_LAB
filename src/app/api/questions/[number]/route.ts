import { NextResponse } from "next/server";
import { connectToDatabase, localStore } from "@/lib/db";
import Question from "@/models/Question";
import { requireAuthResponse } from "@/lib/auth";
import { sanitizeQuestionHtml } from "@/lib/sanitize";
import { buildCourseMongoFilter, CourseId, normalizeCourseId } from "@/lib/courses";
import { ensureSequentialQuestionNumbers } from "@/lib/questionOrder";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: { number: string } }
) {
  const authErr = requireAuthResponse(req);
  if (authErr) return authErr;

  try {
    const { searchParams } = new URL(req.url);
    const course: CourseId = normalizeCourseId(searchParams.get("course"));
    const modul = parseInt(searchParams.get("modul") || "1", 10);
    const qNum = parseInt(params.number, 10);

    if (isNaN(qNum) || qNum < 1) {
      return NextResponse.json({ success: false, error: "Nomor soal tidak valid" }, { status: 400 });
    }

    const db = await connectToDatabase();

    if (db) {
      const q = await Question.findOne({
        ...buildCourseMongoFilter(course),
        modul,
        number: qNum,
      }).lean();
      return NextResponse.json({ success: true, data: q || null });
    }

    const localQ = localStore.questions.get(`${course}_${modul}_${qNum}`) || null;
    return NextResponse.json({ success: true, data: localQ });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: { number: string } }
) {
  const authErr = requireAuthResponse(req);
  if (authErr) return authErr;

  try {
    const qNum = parseInt(params.number, 10);
    if (isNaN(qNum) || qNum < 1) {
      return NextResponse.json({ success: false, error: "Nomor soal tidak valid" }, { status: 400 });
    }

    const body = await req.json();
    const course: CourseId = normalizeCourseId(body.course);
    const modul = parseInt(body.modul || "1", 10);
    const cleanHtml = sanitizeQuestionHtml(body.htmlContent);
    const finalTitle = (body.title || "").trim() || `Soal ${qNum}`;

    const db = await connectToDatabase();

    if (db) {
      const updated = await Question.findOneAndUpdate(
        { ...buildCourseMongoFilter(course), modul, number: qNum },
        {
          $set: {
            course,
            modul,
            number: qNum,
            title: finalTitle,
            htmlContent: cleanHtml,
            fontFamily: body.fontFamily || "Arial",
          },
        },
        { upsert: true, new: true, runValidators: true }
      );

      return NextResponse.json({ success: true, data: updated });
    }

    const item = {
      course,
      modul,
      number: qNum,
      title: finalTitle,
      htmlContent: cleanHtml,
      fontFamily: body.fontFamily || "Arial",
      updatedAt: new Date(),
    };
    localStore.questions.set(`${course}_${modul}_${qNum}`, item);

    return NextResponse.json({ success: true, data: item });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { number: string } }
) {
  const authErr = requireAuthResponse(req);
  if (authErr) return authErr;

  try {
    const { searchParams } = new URL(req.url);
    const course: CourseId = normalizeCourseId(searchParams.get("course"));
    const modul = parseInt(searchParams.get("modul") || "1", 10);
    const qNum = parseInt(params.number, 10);

    const db = await connectToDatabase();

    if (db) {
      await Question.deleteOne({
        ...buildCourseMongoFilter(course),
        modul,
        number: qNum,
      });
    }

    localStore.questions.delete(`${course}_${modul}_${qNum}`);
    await ensureSequentialQuestionNumbers(course, modul, Boolean(db));

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
