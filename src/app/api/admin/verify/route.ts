import { NextResponse } from "next/server";
import {
  attachSessionCookie,
  checkRateLimit,
  clearFailedAttempts,
  createSessionToken,
  getClientIp,
  recordFailedAttempt,
  verifyCredentials,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const limit = checkRateLimit(ip);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: `Terlalu banyak percobaan gagal. Coba lagi dalam ${Math.ceil(limit.retryAfterSec / 60)} menit.`,
        },
        { status: 429 }
      );
    }

    const body = await req.json();
    const username = (body.username || "").trim();
    const password = (body.password || "").trim();

    if (!username || !password) {
      return NextResponse.json(
        { success: false, error: "Username dan Password wajib diisi." },
        { status: 400 }
      );
    }

    if (!verifyCredentials(username, password)) {
      recordFailedAttempt(ip);
      await new Promise((r) => setTimeout(r, 300));
      return NextResponse.json(
        { success: false, error: "Username atau Password salah." },
        { status: 401 }
      );
    }

    clearFailedAttempts(ip);
    const token = createSessionToken(username);

    const res = NextResponse.json({
      success: true,
      user: username,
      modul: "all",
    });
    attachSessionCookie(res, token, req);
    return res;
  } catch {
    return NextResponse.json(
      { success: false, error: "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}
