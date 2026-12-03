import { NextResponse } from "next/server";
import crypto from "crypto";
import { connectToDatabase, localStore } from "@/lib/db";
import Question from "@/models/Question";
import SpinBag from "@/models/SpinBag";
import { requireAuthResponse } from "@/lib/auth";
import { buildCourseMongoFilter, CourseId, normalizeCourseId } from "@/lib/courses";

export const dynamic = "force-dynamic";

function cryptoShuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Buat antrean acak baru (CSPRNG Fisher-Yates) tanpa pengulangan di dalam 1 siklus penuh,
 * serta mencegah soal pertama siklus baru sama dengan beberapa soal terakhir siklus sebelumnya.
 */
function buildFreshShuffledBag(allNumbers: number[], recentHistory: number[]): number[] {
  if (allNumbers.length <= 1) return [...allNumbers];

  const guardCount = Math.min(Math.max(1, Math.floor(allNumbers.length / 3)), 3, allNumbers.length - 1);
  const recentSet = new Set(recentHistory.slice(0, guardCount));

  let bag = cryptoShuffle(allNumbers);

  // Pastikan elemen yang akan diambil duluan (ujung depan) tidak termasuk dalam recentSet
  if (recentSet.has(bag[0])) {
    const safeIdx = bag.findIndex((n) => !recentSet.has(n));
    if (safeIdx > 0) {
      [bag[0], bag[safeIdx]] = [bag[safeIdx], bag[0]];
    }
  }

  return bag;
}

export async function POST(req: Request) {
  const authErr = requireAuthResponse(req);
  if (authErr) return authErr;

  try {
    const body = await req.json().catch(() => ({}));
    const { npm, kelompok } = body;
    const course: CourseId = normalizeCourseId(body.course);
    const modul = parseInt(body.modul || "1", 10);
    const targetModul = isNaN(modul) || modul < 1 ? 1 : modul;

    const db = await connectToDatabase();

    let availableQuestions: any[] = [];
    if (db) {
      availableQuestions = await Question.find({
        ...buildCourseMongoFilter(course),
        modul: targetModul,
      })
        .sort({ number: 1 })
        .lean();
    } else {
      const prefix = `${course}_${targetModul}_`;
      Array.from(localStore.questions.entries()).forEach(([key, val]) => {
        if (key.startsWith(prefix)) {
          availableQuestions.push(val);
        }
      });
      availableQuestions.sort((a, b) => a.number - b.number);
    }

    if (!availableQuestions || availableQuestions.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Belum ada soal pada Modul ${targetModul}.`,
        },
        { status: 404 }
      );
    }

    const validNumbers = availableQuestions.map((q) => q.number);
    const validSet = new Set(validNumbers);
    const bagKey = `${course}_${targetModul}`;

    // Muat state kantong acak (Shuffled Bag) persisten
    let remaining: number[] = [];
    let recentHistory: number[] = [];

    if (db) {
      const bagDoc = await SpinBag.findOne({ course, modul: targetModul }).lean();
      if (bagDoc) {
        remaining = (bagDoc.remaining || []).filter((n) => validSet.has(n));
        recentHistory = (bagDoc.recentHistory || []).filter((n) => validSet.has(n));
      }
    } else {
      const localBag = localStore.spinBags.get(bagKey);
      if (localBag) {
        remaining = localBag.remaining.filter((n) => validSet.has(n));
        recentHistory = localBag.recentHistory.filter((n) => validSet.has(n));
      }
    }

    // Jika kantong kosong (siklus baru), acak ulang seluruh soal dengan CSPRNG
    if (remaining.length === 0) {
      remaining = buildFreshShuffledBag(validNumbers, recentHistory);
    }

    // Ambil 1 nomor dari posisi acak aman jika tersisa banyak, atau dari antrean yang sudah teracak
    const pickedNumber = remaining.shift()!;
    const updatedHistory = [pickedNumber, ...recentHistory].slice(0, Math.max(validNumbers.length, 15));

    // Simpan kembali state kantong agar mahasiswa berikutnya dijamin mendapat soal berbeda
    if (db) {
      await SpinBag.findOneAndUpdate(
        { course, modul: targetModul },
        {
          $set: {
            course,
            modul: targetModul,
            remaining,
            recentHistory: updatedHistory,
          },
        },
        { upsert: true }
      );
    } else {
      localStore.spinBags.set(bagKey, {
        remaining,
        recentHistory: updatedHistory,
      });
    }

    const selectedQ =
      availableQuestions.find((q) => q.number === pickedNumber) || availableQuestions[0];

    return NextResponse.json({
      success: true,
      pickedNumber: selectedQ.number,
      course,
      modul: targetModul,
      totalAvailable: availableQuestions.length,
      question: selectedQ,
      metadata: {
        timestamp: new Date().toISOString(),
        npm: npm || "",
        kelompok: kelompok || "",
        course,
        modul: targetModul,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Gagal mengundi soal",
      },
      { status: 500 }
    );
  }
}
