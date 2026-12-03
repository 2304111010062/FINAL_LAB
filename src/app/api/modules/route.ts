import { NextResponse } from "next/server";
import { connectToDatabase, localStore } from "@/lib/db";
import ModuleConfig from "@/models/ModuleConfig";
import Question from "@/models/Question";
import SpinBag from "@/models/SpinBag";
import { requireAuthResponse } from "@/lib/auth";
import {
  buildCourseMongoFilter,
  COURSES,
  CourseId,
  getCourseById,
  normalizeCourseId,
} from "@/lib/courses";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const authErr = requireAuthResponse(req);
  if (authErr) return authErr;

  try {
    const { searchParams } = new URL(req.url);
    const courseParam = searchParams.get("course");
    const fetchAll = courseParam === "all";
    const targetCourse: CourseId = normalizeCourseId(courseParam);

    const db = await connectToDatabase();

    if (db) {
      if (fetchAll) {
        const allConfigs: any[] = [];
        for (const c of COURSES) {
          let configs = await ModuleConfig.find(buildCourseMongoFilter(c.id))
            .sort({ modul: 1 })
            .lean();
          if (!configs || configs.length === 0) {
            await ModuleConfig.insertMany(
              c.defaultPackages.map((dp) => ({ course: c.id, modul: dp.modul, title: dp.title }))
            );
            configs = await ModuleConfig.find(buildCourseMongoFilter(c.id))
              .sort({ modul: 1 })
              .lean();
          }
          const counts = await Question.aggregate([
            { $match: buildCourseMongoFilter(c.id) },
            { $group: { _id: "$modul", count: { $sum: 1 } } },
          ]);
          const countMap = new Map<number, number>();
          counts.forEach((row: any) => countMap.set(row._id, row.count));

          configs.forEach((cfg: any) => {
            allConfigs.push({
              ...cfg,
              course: cfg.course || c.id,
              questionCount: countMap.get(cfg.modul) || 0,
            });
          });
        }
        return NextResponse.json({ success: true, data: allConfigs });
      }

      const courseDef = getCourseById(targetCourse);
      let configs = await ModuleConfig.find(buildCourseMongoFilter(targetCourse))
        .sort({ modul: 1 })
        .lean();

      if (!configs || configs.length === 0) {
        await ModuleConfig.insertMany(
          courseDef.defaultPackages.map((dp) => ({
            course: targetCourse,
            modul: dp.modul,
            title: dp.title,
          }))
        );
        configs = await ModuleConfig.find(buildCourseMongoFilter(targetCourse))
          .sort({ modul: 1 })
          .lean();
      }

      const counts = await Question.aggregate([
        { $match: buildCourseMongoFilter(targetCourse) },
        { $group: { _id: "$modul", count: { $sum: 1 } } },
      ]);
      const countMap = new Map<number, number>();
      counts.forEach((row: any) => countMap.set(row._id, row.count));

      const enriched = configs.map((cfg: any) => ({
        ...cfg,
        course: cfg.course || targetCourse,
        questionCount: countMap.get(cfg.modul) || 0,
      }));

      return NextResponse.json({
        success: true,
        course: targetCourse,
        data: enriched,
      });
    }

    const targetCourses: CourseId[] = fetchAll ? COURSES.map((c) => c.id) : [targetCourse];

    const list: any[] = [];
    for (const cId of targetCourses) {
      let entries = Array.from(localStore.modules.values())
        .filter((m) => m.course === cId)
        .sort((a, b) => a.modul - b.modul);

      if (entries.length === 0) {
        const courseDef = getCourseById(cId);
        courseDef.defaultPackages.forEach((dp) => {
          localStore.modules.set(`${cId}_${dp.modul}`, {
            course: cId,
            modul: dp.modul,
            title: dp.title,
          });
        });
        entries = Array.from(localStore.modules.values())
          .filter((m) => m.course === cId)
          .sort((a, b) => a.modul - b.modul);
      }

      entries.forEach((entry) => {
        let qCount = 0;
        Array.from(localStore.questions.keys()).forEach((k) => {
          if (k.startsWith(`${cId}_${entry.modul}_`)) qCount++;
        });
        list.push({
          course: entry.course,
          modul: entry.modul,
          title: entry.title,
          questionCount: qCount,
        });
      });
    }

    return NextResponse.json({
      success: true,
      course: fetchAll ? "all" : targetCourse,
      data: list,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Gagal memuat modul" },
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
    const title = (body.title || "").trim();

    const db = await connectToDatabase();

    let nextModulNum = 1;
    if (db) {
      const highest = await ModuleConfig.findOne(buildCourseMongoFilter(course))
        .sort({ modul: -1 })
        .lean();
      if (highest) {
        nextModulNum = highest.modul + 1;
      }
      const newMod = await ModuleConfig.create({
        course,
        modul: nextModulNum,
        title: title || `Modul ${nextModulNum}`,
      });

      return NextResponse.json({
        success: true,
        data: { ...newMod.toObject(), questionCount: 0 },
      });
    }

    const existingNums = Array.from(localStore.modules.values())
      .filter((m) => m.course === course)
      .map((m) => m.modul);
    if (existingNums.length > 0) {
      nextModulNum = Math.max(...existingNums) + 1;
    }

    const created = {
      course,
      modul: nextModulNum,
      title: title || `Modul ${nextModulNum}`,
    };
    localStore.modules.set(`${course}_${nextModulNum}`, created);

    return NextResponse.json({
      success: true,
      data: { ...created, questionCount: 0 },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Gagal menambah modul" },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  const authErr = requireAuthResponse(req);
  if (authErr) return authErr;

  try {
    const body = await req.json();
    const course: CourseId = normalizeCourseId(body.course);
    const { modules } = body;

    if (!Array.isArray(modules) || modules.length === 0) {
      return NextResponse.json(
        { success: false, error: "Data modul tidak valid" },
        { status: 400 }
      );
    }

    const db = await connectToDatabase();

    for (const item of modules) {
      const mNum = parseInt(item.modul, 10);
      const title = (item.title || "").trim();
      const itemCourse: CourseId = item.course ? normalizeCourseId(item.course) : course;
      if (!isNaN(mNum) && mNum >= 1 && title.length > 0) {
        if (db) {
          await ModuleConfig.findOneAndUpdate(
            { ...buildCourseMongoFilter(itemCourse), modul: mNum },
            { $set: { course: itemCourse, modul: mNum, title } },
            { upsert: true, new: true }
          );
        }
        localStore.modules.set(`${itemCourse}_${mNum}`, {
          course: itemCourse,
          modul: mNum,
          title,
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Gagal menyimpan modul" },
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
    const modul = parseInt(searchParams.get("modul") || "", 10);

    if (isNaN(modul) || modul < 1) {
      return NextResponse.json(
        { success: false, error: "Nomor modul tidak valid" },
        { status: 400 }
      );
    }

    const db = await connectToDatabase();

    if (db) {
      await ModuleConfig.deleteOne({ ...buildCourseMongoFilter(course), modul });
      await Question.deleteMany({ ...buildCourseMongoFilter(course), modul });
      await SpinBag.deleteOne({ course, modul });
    }

    localStore.modules.delete(`${course}_${modul}`);
    localStore.spinBags.delete(`${course}_${modul}`);
    Array.from(localStore.questions.keys()).forEach((key) => {
      if (key.startsWith(`${course}_${modul}_`)) {
        localStore.questions.delete(key);
      }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Gagal menghapus modul" },
      { status: 500 }
    );
  }
}
