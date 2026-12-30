import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import {
  clearAdminSession,
  createAdminSession,
  isAdminAuthenticated,
} from "@/lib/auth";
import { parseJsonBody } from "@/lib/http";

const MAX_ATTEMPTS = 10;
const WINDOW_MS = 15 * 60 * 1000;
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

function getClientKey(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "local";
}

function safeEqualSecret(input: string, expected: string): boolean {
  const a = createHash("sha256").update(input).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({ authenticated });
}

export async function POST(req: Request) {
  const expected = process.env.ADMIN_PASSWORD?.trim();
  if (!expected) {
    return NextResponse.json(
      { error: "Admin login is not configured on the server." },
      { status: 500 }
    );
  }

  const key = getClientKey(req);
  const now = Date.now();
  const entry = failedAttempts.get(key);
  if (entry && entry.resetAt > now && entry.count >= MAX_ATTEMPTS) {
    return NextResponse.json(
      { error: "Too many failed admin login attempts. Try again later." },
      { status: 429 }
    );
  }

  const body = await parseJsonBody<{ password?: unknown }>(req);
  if (!body) {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const password = String(body.password || "");

  if (!safeEqualSecret(password, expected)) {
    const current =
      entry && entry.resetAt > now
        ? entry
        : { count: 0, resetAt: now + WINDOW_MS };
    current.count += 1;
    failedAttempts.set(key, current);

    return NextResponse.json(
      { error: "Incorrect admin password" },
      { status: 401 }
    );
  }

  failedAttempts.delete(key);
  await createAdminSession();
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  await clearAdminSession();
  return NextResponse.json({ ok: true });
}
