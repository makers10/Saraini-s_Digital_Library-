import { NextResponse } from "next/server";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { borrows } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ user: null, activeBorrows: [] });
    }

    const activeBorrows = await db
      .select({
        bookId: borrows.bookId,
        expiresAt: borrows.expiresAt,
      })
      .from(borrows)
      .where(and(eq(borrows.userId, user.id), gt(borrows.expiresAt, new Date())));

    return NextResponse.json({
      user,
      activeBorrows,
    });
  } catch (err) {
    console.error("GET /api/auth/me error:", err);
    return NextResponse.json(
      { error: "Unable to load library card right now." },
      { status: 503 }
    );
  }
}
