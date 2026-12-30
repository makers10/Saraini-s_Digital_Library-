import { NextResponse } from "next/server";
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { phoneWallets, users } from "@/db/schema";
import { createUserSession, hashPin, normalizePhone } from "@/lib/auth";
import { parseJsonBody } from "@/lib/http";
import { logEvent, maskPhone } from "@/lib/logger";

export async function POST(req: Request) {
  try {
    const body = await parseJsonBody(req);
    if (!body) {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400 }
      );
    }
    const phone = normalizePhone(String(body.phone || ""));
    const pin = String(body.pin || "").trim();
    const name = String(body.name || "").trim();
    const fatherName = String(body.fatherName || "").trim();
    const villageName = String(body.villageName || "").trim();
    const preferredLanguage = String(body.preferredLanguage || "hindi").trim();
    const registrationUtr = String(body.registrationUtr || "").trim();

    if (phone.length !== 10) {
      return NextResponse.json(
        {
          error:
            "Please enter a valid 10-digit mobile number / कृपया 10 अंकों का सही मोबाइल नंबर डालें।",
        },
        { status: 400 }
      );
    }

    if (!/^\d{4}$/.test(pin)) {
      return NextResponse.json(
        {
          error:
            "PIN must be exactly 4 digits / पिन ठीक 4 अंकों का होना चाहिए।",
        },
        { status: 400 }
      );
    }

    if (!name || !fatherName || !villageName) {
      return NextResponse.json(
        {
          error:
            "Name, Father's Name, and Village Name are required / नाम, पिता का नाम और गाँव का नाम ज़रूरी है।",
        },
        { status: 400 }
      );
    }

    if (registrationUtr.length < 6) {
      return NextResponse.json(
        {
          error:
            "Please pay ₹1 registration fee via UPI and enter the UTR / कृपया ₹1 पंजीकरण शुल्क UPI से जमा कर UTR नंबर डालें।",
        },
        { status: 400 }
      );
    }

    const [dupUtr] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.registrationUtr, registrationUtr))
      .limit(1);

    if (dupUtr) {
      return NextResponse.json(
        {
          error:
            "This UTR reference has already been used / यह UTR नंबर पहले ही उपयोग हो चुका है।",
        },
        { status: 409 }
      );
    }

    const [{ value: existingCount }] = await db
      .select({ value: count() })
      .from(users)
      .where(eq(users.phone, phone));

    if (existingCount >= 2) {
      return NextResponse.json(
        {
          error:
            "Maximum 2 User IDs are allowed per phone number / एक मोबाइल नंबर से अधिकतम 2 ही लाइब्रेरी कार्ड बन सकते हैं।",
        },
        { status: 400 }
      );
    }

    // Ensure shared phone wallet exists
    await db
      .insert(phoneWallets)
      .values({ phone, balanceInr: 0 })
      .onConflictDoNothing();

    // Generate unique Library Card ID (e.g. SAR-4821)
    let cardId = "";
    for (let attempt = 0; attempt < 5; attempt++) {
      const num = Math.floor(1000 + Math.random() * 9000);
      const candidate = `SAR-${num}`;
      const [dup] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.cardId, candidate))
        .limit(1);
      if (!dup) {
        cardId = candidate;
        break;
      }
    }
    if (!cardId) {
      cardId = `SAR-${Date.now().toString().slice(-5)}`;
    }

    const [created] = await db
      .insert(users)
      .values({
        cardId,
        phone,
        pinHash: hashPin(pin),
        name,
        fatherName,
        villageName,
        preferredLanguage,
        role: "reader",
        registrationUtr,
        registrationStatus: "pending",
      })
      .returning();

    await createUserSession(created.id, created.cardId);
    logEvent("info", "auth.register_success", {
      userId: created.id,
      cardId: created.cardId,
      phone: maskPhone(phone),
    });

    return NextResponse.json({
      user: {
        id: created.id,
        cardId: created.cardId,
        phone: created.phone,
        name: created.name,
        fatherName: created.fatherName,
        villageName: created.villageName,
        preferredLanguage: created.preferredLanguage,
      },
    });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Registration failed. Please try again." },
      { status: 500 }
    );
  }
}
