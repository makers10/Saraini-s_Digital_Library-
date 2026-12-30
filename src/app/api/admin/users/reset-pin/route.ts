import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPin, isAdminAuthenticated } from "@/lib/auth";
import { parseJsonBody } from "@/lib/http";

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await parseJsonBody(req);
  if (!body) {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }
  const userId = Number(body.userId);
  const newPin = String(body.newPin || "").trim();

  if (!userId || !/^\d{4}$/.test(newPin)) {
    return NextResponse.json(
      { error: "Valid userId and 4-digit PIN required" },
      { status: 400 }
    );
  }

  await db
    .update(users)
    .set({ pinHash: hashPin(newPin) })
    .where(eq(users.id, userId));

  return NextResponse.json({ ok: true });
}
