import crypto from "crypto";
import { NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "lsd_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 12; // 12 jam

const REQUIRED_USER = process.env.ADMIN_USER || "FinalLabSistemDigital";
const REQUIRED_PASS = process.env.ADMIN_PASS || "FinalPrakDGTL#11111101010_2!";
const AUTH_SECRET =
  process.env.AUTH_SECRET || "finallabdigital111111_01010_hmac_secret_2026_usk";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

declare global {
  var __loginRateLimits: Map<string, RateLimitEntry> | undefined;
}

const rateLimits = global.__loginRateLimits || new Map<string, RateLimitEntry>();
if (!global.__loginRateLimits) {
  global.__loginRateLimits = rateLimits;
}

const MAX_ATTEMPTS = 8;
const WINDOW_MS = 15 * 60 * 1000; // 15 menit

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

export function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = rateLimits.get(ip);
  if (!entry || now > entry.resetAt) {
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSec: Math.ceil((entry.resetAt - now) / 1000),
    };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordFailedAttempt(ip: string): void {
  const now = Date.now();
  const entry = rateLimits.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimits.set(ip, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
    rateLimits.set(ip, entry);
  }
}

export function clearFailedAttempts(ip: string): void {
  rateLimits.delete(ip);
}

export function safeCompare(a: string, b: string): boolean {
  try {
    const bufA = Buffer.from(a, "utf8");
    const bufB = Buffer.from(b, "utf8");
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

export function verifyCredentials(username: string, password: string): boolean {
  return safeCompare(username, REQUIRED_USER) && safeCompare(password, REQUIRED_PASS);
}

export function createSessionToken(username: string): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS;
  const nonce = crypto.randomBytes(12).toString("hex");
  const payload = `${username}|${exp}|${nonce}`;
  const sig = crypto.createHmac("sha256", AUTH_SECRET).update(payload).digest("hex");
  return Buffer.from(`${payload}|${sig}`, "utf8").toString("base64url");
}

export function verifySessionToken(token: string | undefined | null): { valid: boolean; user?: string } {
  if (!token) return { valid: false };
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const parts = decoded.split("|");
    if (parts.length !== 4) return { valid: false };

    const [user, expStr, nonce, sig] = parts;
    const exp = parseInt(expStr, 10);
    if (isNaN(exp) || Math.floor(Date.now() / 1000) > exp) {
      return { valid: false };
    }

    const payload = `${user}|${expStr}|${nonce}`;
    const expectedSig = crypto.createHmac("sha256", AUTH_SECRET).update(payload).digest("hex");
    if (!safeCompare(sig, expectedSig)) {
      return { valid: false };
    }

    return { valid: true, user };
  } catch {
    return { valid: false };
  }
}

export function parseCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

export function getSessionFromRequest(req: Request): { valid: boolean; user?: string } {
  const cookieHeader = req.headers.get("cookie");
  const token = parseCookieValue(cookieHeader, SESSION_COOKIE_NAME);
  return verifySessionToken(token);
}

export function requireAuthResponse(req: Request): NextResponse | null {
  const session = getSessionFromRequest(req);
  if (!session.valid) {
    return NextResponse.json(
      { success: false, error: "Sesi tidak valid. Silakan masuk terlebih dahulu." },
      { status: 401 }
    );
  }
  return null;
}

export function isHttpsRequest(req?: Request): boolean {
  if (!req) return process.env.NODE_ENV === "production";
  const proto = req.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return req.url.startsWith("https://");
}

export function attachSessionCookie(res: NextResponse, token: string, req?: Request): void {
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: isHttpsRequest(req),
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(res: NextResponse, req?: Request): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "strict",
    secure: isHttpsRequest(req),
    path: "/",
    maxAge: 0,
  });
}
