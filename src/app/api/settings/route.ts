import { NextResponse } from "next/server";
import {
  connectToDatabase,
  DEFAULT_ACTIVE_PRODI,
  DEFAULT_ACTIVE_TAHUN,
  DEFAULT_PRODI_LIST,
  DEFAULT_TAHUN_LIST,
  localStore,
} from "@/lib/db";
import LabSetting from "@/models/LabSetting";
import { requireAuthResponse } from "@/lib/auth";
import { CourseId, DEFAULT_COURSE_ID, isValidCourseId, normalizeCourseId } from "@/lib/courses";

export const dynamic = "force-dynamic";

interface LabSettingsPayload {
  activeCourse: CourseId;
  activeProdi: string;
  activeTahun: string;
  prodiList: string[];
  tahunList: string[];
}

function cleanStringList(input: any, fallback: string[]): string[] {
  if (!Array.isArray(input)) return [...fallback];
  const cleaned = Array.from(
    new Set(
      input
        .map((v) => String(v || "").trim())
        .filter((v) => v.length > 0 && v.length <= 80)
    )
  );
  return cleaned.length > 0 ? cleaned : [...fallback];
}

async function loadAllSettings(): Promise<LabSettingsPayload> {
  const db = await connectToDatabase();

  if (db) {
    const docs = await LabSetting.find({
      key: { $in: ["active_course", "active_prodi", "active_tahun", "prodi_list", "tahun_list"] },
    }).lean();

    const map = new Map<string, any>();
    docs.forEach((d: any) => map.set(d.key, d.value));

    const activeCourse = normalizeCourseId(map.get("active_course") || DEFAULT_COURSE_ID);
    const prodiList = cleanStringList(map.get("prodi_list"), DEFAULT_PRODI_LIST);
    const tahunList = cleanStringList(map.get("tahun_list"), DEFAULT_TAHUN_LIST);

    const rawActiveProdi = String(map.get("active_prodi") || "").trim();
    const activeProdi =
      rawActiveProdi && prodiList.includes(rawActiveProdi)
        ? rawActiveProdi
        : prodiList[0] || DEFAULT_ACTIVE_PRODI;

    const rawActiveTahun = String(map.get("active_tahun") || "").trim();
    const activeTahun =
      rawActiveTahun && tahunList.includes(rawActiveTahun)
        ? rawActiveTahun
        : tahunList[tahunList.length - 1] || DEFAULT_ACTIVE_TAHUN;

    return { activeCourse, activeProdi, activeTahun, prodiList, tahunList };
  }

  const prodiList = cleanStringList(localStore.prodiList, DEFAULT_PRODI_LIST);
  const tahunList = cleanStringList(localStore.tahunList, DEFAULT_TAHUN_LIST);
  const activeProdi = prodiList.includes(localStore.activeProdi)
    ? localStore.activeProdi
    : prodiList[0];
  const activeTahun = tahunList.includes(localStore.activeTahun)
    ? localStore.activeTahun
    : tahunList[tahunList.length - 1];

  return {
    activeCourse: localStore.activeCourse || DEFAULT_COURSE_ID,
    activeProdi,
    activeTahun,
    prodiList,
    tahunList,
  };
}

async function upsertSetting(key: string, value: any) {
  const db = await connectToDatabase();
  if (db) {
    await LabSetting.findOneAndUpdate(
      { key },
      { $set: { key, value } },
      { upsert: true, new: true }
    );
  }
}

export async function GET(req: Request) {
  const authErr = requireAuthResponse(req);
  if (authErr) return authErr;

  try {
    const settings = await loadAllSettings();
    return NextResponse.json({ success: true, ...settings });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Gagal memuat pengaturan" },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  const authErr = requireAuthResponse(req);
  if (authErr) return authErr;

  try {
    const body = await req.json();
    const current = await loadAllSettings();

    let nextCourse = current.activeCourse;
    let nextProdiList = [...current.prodiList];
    let nextTahunList = [...current.tahunList];
    let nextActiveProdi = current.activeProdi;
    let nextActiveTahun = current.activeTahun;

    if (body.activeCourse !== undefined) {
      if (!isValidCourseId(body.activeCourse)) {
        return NextResponse.json(
          { success: false, error: "Mata kuliah tidak valid" },
          { status: 400 }
        );
      }
      nextCourse = body.activeCourse;
      await upsertSetting("active_course", nextCourse);
      localStore.activeCourse = nextCourse;
    }

    if (body.prodiList !== undefined) {
      if (!Array.isArray(body.prodiList) || body.prodiList.length === 0) {
        return NextResponse.json(
          { success: false, error: "Minimal harus ada 1 prodi." },
          { status: 400 }
        );
      }
      nextProdiList = cleanStringList(body.prodiList, DEFAULT_PRODI_LIST);
      await upsertSetting("prodi_list", nextProdiList);
      localStore.prodiList = nextProdiList;
    }

    if (body.tahunList !== undefined) {
      if (!Array.isArray(body.tahunList) || body.tahunList.length === 0) {
        return NextResponse.json(
          { success: false, error: "Minimal harus ada 1 tahun." },
          { status: 400 }
        );
      }
      nextTahunList = cleanStringList(body.tahunList, DEFAULT_TAHUN_LIST);
      await upsertSetting("tahun_list", nextTahunList);
      localStore.tahunList = nextTahunList;
    }

    if (body.activeProdi !== undefined) {
      const candidate = String(body.activeProdi || "").trim();
      if (!candidate) {
        return NextResponse.json({ success: false, error: "Prodi tidak valid" }, { status: 400 });
      }
      if (!nextProdiList.includes(candidate)) {
        nextProdiList = [...nextProdiList, candidate];
        await upsertSetting("prodi_list", nextProdiList);
        localStore.prodiList = nextProdiList;
      }
      nextActiveProdi = candidate;
      await upsertSetting("active_prodi", nextActiveProdi);
      localStore.activeProdi = nextActiveProdi;
    } else if (!nextProdiList.includes(nextActiveProdi)) {
      nextActiveProdi = nextProdiList[0];
      await upsertSetting("active_prodi", nextActiveProdi);
      localStore.activeProdi = nextActiveProdi;
    }

    if (body.activeTahun !== undefined) {
      const candidate = String(body.activeTahun || "").trim();
      if (!candidate) {
        return NextResponse.json({ success: false, error: "Tahun tidak valid" }, { status: 400 });
      }
      if (!nextTahunList.includes(candidate)) {
        nextTahunList = [...nextTahunList, candidate];
        await upsertSetting("tahun_list", nextTahunList);
        localStore.tahunList = nextTahunList;
      }
      nextActiveTahun = candidate;
      await upsertSetting("active_tahun", nextActiveTahun);
      localStore.activeTahun = nextActiveTahun;
    } else if (!nextTahunList.includes(nextActiveTahun)) {
      nextActiveTahun = nextTahunList[nextTahunList.length - 1];
      await upsertSetting("active_tahun", nextActiveTahun);
      localStore.activeTahun = nextActiveTahun;
    }

    return NextResponse.json({
      success: true,
      activeCourse: nextCourse,
      activeProdi: nextActiveProdi,
      activeTahun: nextActiveTahun,
      prodiList: nextProdiList,
      tahunList: nextTahunList,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Gagal menyimpan pengaturan" },
      { status: 500 }
    );
  }
}
