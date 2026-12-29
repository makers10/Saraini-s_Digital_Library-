import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { readerGroups } from "@/db/schema";

export async function GET() {
  const groups = await db
    .select()
    .from(readerGroups)
    .orderBy(asc(readerGroups.id));

  return NextResponse.json({ groups });
}
