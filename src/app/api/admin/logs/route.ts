import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { books, phoneWallets, readingLogs, users } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const logs = await db
    .select({
      id: readingLogs.id,
      action: readingLogs.action,
      createdAt: readingLogs.createdAt,
      userName: users.name,
      userCardId: users.cardId,
      villageName: users.villageName,
      bookTitle: books.title,
      bookLanguage: books.language,
      bookAudience: books.audience,
    })
    .from(readingLogs)
    .innerJoin(users, eq(readingLogs.userId, users.id))
    .innerJoin(books, eq(readingLogs.bookId, books.id))
    .orderBy(desc(readingLogs.createdAt))
    .limit(100);

  const memberList = await db
    .select({
      id: users.id,
      cardId: users.cardId,
      name: users.name,
      fatherName: users.fatherName,
      villageName: users.villageName,
      phone: users.phone,
      registrationUtr: users.registrationUtr,
      registrationStatus: users.registrationStatus,
      createdAt: users.createdAt,
      walletBalanceInr: phoneWallets.balanceInr,
    })
    .from(users)
    .leftJoin(phoneWallets, eq(users.phone, phoneWallets.phone))
    .orderBy(desc(users.createdAt))
    .limit(100);

  return NextResponse.json({ logs, members: memberList });
}
