import { NextResponse } from "next/server";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { borrows } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null, activeBookIds: [] });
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
}
