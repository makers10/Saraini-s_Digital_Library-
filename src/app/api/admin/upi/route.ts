import { NextResponse } from "next/server";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { phoneWallets, upiRequests, users } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/auth";
import { parseJsonBody } from "@/lib/http";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = await db
    .select({
      id: upiRequests.id,
      phone: upiRequests.phone,
      amountInr: upiRequests.amountInr,
      utrReference: upiRequests.utrReference,
      status: upiRequests.status,
      createdAt: upiRequests.createdAt,
      reviewedAt: upiRequests.reviewedAt,
      userName: users.name,
      userCardId: users.cardId,
      villageName: users.villageName,
    })
    .from(upiRequests)
    .innerJoin(users, eq(upiRequests.userId, users.id))
    .orderBy(desc(upiRequests.createdAt))
    .limit(50);

  return NextResponse.json({ requests: rows });
}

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
  const requestId = Number(body.requestId);
  const decision = body.decision === "approved" ? "approved" : "rejected";

  if (!requestId) {
    return NextResponse.json({ error: "Invalid request ID" }, { status: 400 });
  }

  const [updatedReq] = await db
    .update(upiRequests)
    .set({ status: decision, reviewedAt: new Date() })
    .where(and(eq(upiRequests.id, requestId), eq(upiRequests.status, "pending")))
    .returning();

  if (!updatedReq) {
    return NextResponse.json(
      { error: "Request not found or already reviewed" },
      { status: 404 }
    );
  }

  if (decision === "approved") {
    await db
      .insert(phoneWallets)
      .values({ phone: updatedReq.phone, balanceInr: updatedReq.amountInr })
      .onConflictDoUpdate({
        target: phoneWallets.phone,
        set: {
          balanceInr: sql`${phoneWallets.balanceInr} + ${updatedReq.amountInr}`,
          updatedAt: new Date(),
        },
      });
  }

  return NextResponse.json({ request: updatedReq });
}
