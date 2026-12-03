import { NextResponse } from "next/server";
import { connectToDatabase, DEFAULT_EVALUATORS, localStore } from "@/lib/db";
import LabSetting from "@/models/LabSetting";
import { requireAuthResponse } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function loadEvaluators(): Promise<string[]> {
  const db = await connectToDatabase();
  if (db) {
    const doc = await LabSetting.findOne({ key: "evaluators" }).lean();
    if (doc && Array.isArray(doc.value) && doc.value.length > 0) {
      return doc.value.map((v: any) => String(v).trim().toUpperCase()).filter(Boolean);
    }
    await LabSetting.findOneAndUpdate(
      { key: "evaluators" },
      { $set: { key: "evaluators", value: DEFAULT_EVALUATORS } },
      { upsert: true }
    );
    return [...DEFAULT_EVALUATORS];
  }

  if (!localStore.evaluators || localStore.evaluators.length === 0) {
    localStore.evaluators = [...DEFAULT_EVALUATORS];
  }
  return [...localStore.evaluators];
}

async function saveEvaluators(codes: string[]): Promise<void> {
  const unique = Array.from(new Set(codes.map((c) => c.trim().toUpperCase()).filter(Boolean)));
  const db = await connectToDatabase();
  if (db) {
    await LabSetting.findOneAndUpdate(
      { key: "evaluators" },
      { $set: { key: "evaluators", value: unique } },
      { upsert: true }
    );
  }
  localStore.evaluators = unique;
}

export async function GET(req: Request) {
  const authErr = requireAuthResponse(req);
  if (authErr) return authErr;

  try {
    const data = await loadEvaluators();
    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Gagal memuat kode asisten" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const authErr = requireAuthResponse(req);
  if (authErr) return authErr;

  try {
    const body = await req.json();
    const rawCode = String(body.code || "").trim().toUpperCase().replace(/[^A-Z0-9._-]/g, "");

    if (rawCode.length < 1 || rawCode.length > 12) {
      return NextResponse.json(
        { success: false, error: "Kode asisten harus 1–12 karakter (huruf/angka)." },
        { status: 400 }
      );
    }

    const current = await loadEvaluators();
    if (current.includes(rawCode)) {
      return NextResponse.json(
        { success: false, error: `Kode asisten "${rawCode}" sudah ada.` },
        { status: 409 }
      );
    }

    const updated = [...current, rawCode];
    await saveEvaluators(updated);

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Gagal menambah kode asisten" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const authErr = requireAuthResponse(req);
  if (authErr) return authErr;

  try {
    const { searchParams } = new URL(req.url);
    const code = (searchParams.get("code") || "").trim().toUpperCase();

    if (!code) {
      return NextResponse.json({ success: false, error: "Kode tidak valid" }, { status: 400 });
    }

    const current = await loadEvaluators();
    if (current.length <= 1) {
      return NextResponse.json(
        { success: false, error: "Minimal harus tersisa 1 kode asisten." },
        { status: 400 }
      );
    }

    const updated = current.filter((c) => c !== code);
    await saveEvaluators(updated);

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Gagal menghapus kode asisten" },
      { status: 500 }
    );
  }
}
