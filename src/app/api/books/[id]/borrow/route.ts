import { NextResponse } from "next/server";
import { and, eq, gt, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { books, borrows, phoneWallets } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { logEvent } from "@/lib/logger";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in with your Library Card first." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const bookId = Number(id);
  if (!bookId) {
    return NextResponse.json({ error: "Invalid book ID" }, { status: 400 });
  }

  const [book] = await db
    .select()
    .from(books)
    .where(eq(books.id, bookId))
    .limit(1);

  if (!book) {
    return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }

  if (book.isFree || book.borrowPriceInr <= 0) {
    return NextResponse.json({ ok: true, alreadyFree: true });
  }

  const [existing] = await db
    .select()
    .from(borrows)
    .where(
      and(
        eq(borrows.userId, user.id),
        eq(borrows.bookId, bookId),
        gt(borrows.expiresAt, new Date())
      )
    )
    .limit(1);

  if (existing) {
    return NextResponse.json({ ok: true, borrow: existing });
  }

  // Atomic conditional wallet deduction on shared phone wallet
  const updatedWallets = await db
    .update(phoneWallets)
    .set({
      balanceInr: sql`${phoneWallets.balanceInr} - ${book.borrowPriceInr}`,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(phoneWallets.phone, user.phone),
        gte(phoneWallets.balanceInr, book.borrowPriceInr)
      )
    )
    .returning();

  if (updatedWallets.length === 0) {
    return NextResponse.json(
      {
        error: `Insufficient wallet balance (need ₹${book.borrowPriceInr}). Please top up via UPI on your Library Card page.`,
      },
      { status: 402 }
    );
  }

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + (book.borrowDays || 7));

  try {
    const [borrow] = await db
      .insert(borrows)
      .values({
        userId: user.id,
        bookId: book.id,
        paidInr: book.borrowPriceInr,
        expiresAt,
      })
      .returning();

    logEvent("info", "book.borrowed", {
      userId: user.id,
      bookId: book.id,
      paidInr: book.borrowPriceInr,
    });

    return NextResponse.json({
      ok: true,
      borrow,
      newBalanceInr: updatedWallets[0].balanceInr,
    });
  } catch (err) {
    // Compensating refund if borrow row insertion fails after wallet deduction
    await db
      .update(phoneWallets)
      .set({
        balanceInr: sql`${phoneWallets.balanceInr} + ${book.borrowPriceInr}`,
        updatedAt: new Date(),
      })
      .where(eq(phoneWallets.phone, user.phone))
      .catch(() => {});

    logEvent("error", "book.borrow_failed_refunded", {
      userId: user.id,
      bookId: book.id,
      message: err instanceof Error ? err.message : "unknown",
    });

    return NextResponse.json(
      { error: "Borrow failed. Your wallet balance was not charged." },
      { status: 500 }
    );
  }
}
