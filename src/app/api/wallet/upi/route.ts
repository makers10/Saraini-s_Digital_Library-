import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { upiRequests } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { parseJsonBody } from "@/lib/http";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const requests = await db
    .select()
    .from(upiRequests)
    .where(eq(upiRequests.phone, user.phone))
    .orderBy(desc(upiRequests.createdAt))
    .limit(20);

  return NextResponse.json({ requests });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in first." },
      { status: 401 }
    );
  }

  const body = await parseJsonBody(req);
  if (!body) {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }
  const amountInr = Number(body.amountInr);
  const utrReference = String(body.utrReference || "").trim();

  if (!Number.isInteger(amountInr) || amountInr < 5 || amountInr > 5000) {
    return NextResponse.json(
      { error: "Amount must be between ₹5 and ₹5000." },
      { status: 400 }
    );
  }

  if (utrReference.length < 6) {
    return NextResponse.json(
      {
        error:
          "Please enter a valid UPI UTR / Reference number (at least 6 characters).",
      },
      { status: 400 }
    );
  }

  const [created] = await db
    .insert(upiRequests)
    .values({
      userId: user.id,
      phone: user.phone,
      amountInr,
      utrReference,
      status: "pending",
    })
    .returning();

  return NextResponse.json({ request: created });
}
