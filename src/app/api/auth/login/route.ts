import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createUserSession, normalizePhone, verifyPin } from "@/lib/auth";
import { parseJsonBody } from "@/lib/http";

export async function POST(req: Request) {
  try {
    const body = await parseJsonBody(req);
    if (!body) {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }
    const action = body.action as string | undefined;

    if (action === "lookup") {
      const phone = normalizePhone(String(body.phone || ""));
      if (phone.length !== 10) {
        return NextResponse.json(
          {
            error:
              "Enter a valid 10-digit phone number / 10 अंकों का मोबाइल नंबर डालें।",
          },
          { status: 400 }
        );
      }

      const profiles = await db
        .select({
          cardId: users.cardId,
          name: users.name,
          villageName: users.villageName,
        })
        .from(users)
        .where(eq(users.phone, phone));

      if (profiles.length === 0) {
        return NextResponse.json(
          {
            error:
              "No Library Card found for this number. Please register first / इस नंबर पर कोई कार्ड नहीं मिला। कृपया नया कार्ड बनाएँ।",
          },
          { status: 404 }
        );
      }

      return NextResponse.json({ profiles });
    }

    const cardId = String(body.cardId || "").trim().toUpperCase();
    const phone = normalizePhone(String(body.phone || ""));
    const pin = String(body.pin || "").trim();

    if (!pin) {
      return NextResponse.json(
        { error: "Please enter your 4-digit PIN / अपना 4 अंकों का पिन डालें।" },
        { status: 400 }
      );
    }

    let user;
    if (cardId) {
      const [found] = await db
        .select()
        .from(users)
        .where(eq(users.cardId, cardId))
        .limit(1);
      user = found;
    } else if (phone.length === 10) {
      const matches = await db
        .select()
        .from(users)
        .where(and(eq(users.phone, phone)));
      if (matches.length > 1) {
        return NextResponse.json(
          {
            error:
              "Multiple cards found on this number. Please select your name / इस नंबर पर 2 कार्ड हैं, कृपया अपना नाम चुनें।",
          },
          { status: 400 }
        );
      }
      user = matches[0];
    }

    if (!user || !verifyPin(pin, user.pinHash)) {
      return NextResponse.json(
        {
          error:
            "Incorrect Card ID or PIN / कार्ड नंबर या पिन गलत है।",
        },
        { status: 401 }
      );
    }

    await createUserSession(user.id, user.cardId);

    return NextResponse.json({
      user: {
        id: user.id,
        cardId: user.cardId,
        name: user.name,
        fatherName: user.fatherName,
        villageName: user.villageName,
        phone: user.phone,
        preferredLanguage: user.preferredLanguage,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Login failed. Please try again." },
      { status: 500 }
    );
  }
}
