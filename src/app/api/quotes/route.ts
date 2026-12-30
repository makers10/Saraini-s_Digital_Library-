import { NextResponse } from "next/server";
import { QUOTES_366, getDayOfYearIndex } from "@/data/quotes366";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawDay = searchParams.get("day");
  const total = QUOTES_366.length;

  let index: number;
  if (rawDay !== null) {
    const parsed = Number(rawDay);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > total) {
      return NextResponse.json({ error: "Invalid day" }, { status: 400 });
    }
    index = parsed - 1;
  } else {
    index = getDayOfYearIndex(new Date());
  }

  return NextResponse.json({
    quote: QUOTES_366[index] ?? QUOTES_366[0],
    index,
    total,
  });
}
