import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { phoneWallets, users } from "@/db/schema";

const SESSION_COOKIE = "saraini_session";
const ADMIN_COOKIE = "saraini_admin";

let devEphemeralSecret: Uint8Array | null = null;

function getJwtSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET?.trim();
  if (secret && secret.length >= 16) {
    return new TextEncoder().encode(secret);
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET environment variable must be set (16+ characters) in production."
    );
  }
  if (!devEphemeralSecret) {
    devEphemeralSecret = randomBytes(32);
  }
  return devEphemeralSecret;
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length > 10 && digits.startsWith("91")) {
    return digits.slice(-10);
  }
  return digits;
}

export function hashPin(pin: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(pin, salt, 32).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPin(pin: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = scryptSync(pin, salt, 32);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return timingSafeEqual(derived, keyBuf);
}

export async function createUserSession(userId: number, cardId: string) {
  const token = await new SignJWT({ userId, cardId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getJwtSecret());

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearUserSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    const userId = Number(payload.userId);
    if (!userId) return null;

    const [row] = await db
      .select({
        user: users,
        walletBalanceInr: phoneWallets.balanceInr,
      })
      .from(users)
      .leftJoin(phoneWallets, eq(users.phone, phoneWallets.phone))
      .where(eq(users.id, userId))
      .limit(1);

    if (!row) return null;
    const { user, walletBalanceInr } = row;

    return {
      id: user.id,
      cardId: user.cardId,
      phone: user.phone,
      name: user.name,
      fatherName: user.fatherName,
      villageName: user.villageName,
      preferredLanguage: user.preferredLanguage,
      role: user.role,
      registrationStatus: user.registrationStatus,
      walletBalanceInr: walletBalanceInr ?? 0,
      createdAt: user.createdAt,
    };
  } catch {
    return null;
  }
}

export async function createAdminSession() {
  const token = await new SignJWT({ isAdmin: true })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearAdminSession() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE)?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return payload.isAdmin === true;
  } catch {
    return false;
  }
}
