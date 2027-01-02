"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  CreditCard,
  IndianRupee,
  LogOut,
  Printer,
  UserPlus,
  XCircle,
} from "lucide-react";
import { LANGUAGES } from "@/lib/constants";

interface UserProfile {
  id: number;
  cardId: string;
  phone: string;
  name: string;
  fatherName: string;
  villageName: string;
  preferredLanguage: string;
  registrationStatus: string;
  walletBalanceInr: number;
}

interface LookupProfile {
  cardId: string;
  name: string;
  villageName: string;
}

interface UpiRequest {
  id: number;
  amountInr: number;
  utrReference: string;
  status: string;
  createdAt: string;
}

export default function CardPage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"login" | "register">("login");

  // Login state
  const [loginPhone, setLoginPhone] = useState("");
  const [lookupProfiles, setLookupProfiles] = useState<LookupProfile[]>([]);
  const [selectedCardId, setSelectedCardId] = useState("");
  const [loginPin, setLoginPin] = useState("");

  // Register state
  const [regPhone, setRegPhone] = useState("");
  const [regPin, setRegPin] = useState("");
  const [regName, setRegName] = useState("");
  const [regFather, setRegFather] = useState("");
  const [regVillage, setRegVillage] = useState("");
  const [regLang, setRegLang] = useState("hindi");
  const [regUtr, setRegUtr] = useState("");

  // UPI top-up state
  const [upiAmount, setUpiAmount] = useState("21");
  const [utrRef, setUtrRef] = useState("");
  const [upiRequests, setUpiRequests] = useState<UpiRequest[]>([]);

  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const upiId = process.env.NEXT_PUBLIC_UPI_ID || "saraini@upi";
  const upiName = process.env.NEXT_PUBLIC_UPI_NAME || "Saraini Library";

  const loadMe = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        setLoadError(
          data?.error ||
            "Could not load your Library Card right now. Please check your connection and retry."
        );
        return;
      }
      if (data?.user) {
        setUser(data.user);
        try {
          const upiRes = await fetch("/api/wallet/upi", { cache: "no-store" });
          const upiData = await upiRes.json().catch(() => null);
          if (upiRes.ok && upiData?.requests) {
            setUpiRequests(upiData.requests);
          }
        } catch {
          // Top-up history is secondary; keep card visible
        }
      } else {
        setUser(null);
      }
    } catch {
      setLoadError(
        "Network error while loading your Library Card. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      const params = new URLSearchParams(window.location.search);
      if (params.get("tab") === "register") {
        setTab("register");
      }
      loadMe();
    });
  }, []);

  const handleLookupPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "lookup", phone: loginPhone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        setLookupProfiles([]);
        return;
      }
      setLookupProfiles(data.profiles || []);
      if (data.profiles?.length > 0) {
        setSelectedCardId(data.profiles[0].cardId);
      }
    } catch {
      setError("Network error while looking up card. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cardId: selectedCardId,
          phone: loginPhone,
          pin: loginPin,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return;
      }
      window.location.href = "/card";
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: regPhone,
          pin: regPin,
          name: regName,
          fatherName: regFather,
          villageName: regVillage,
          preferredLanguage: regLang,
          registrationUtr: regUtr,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return;
      }
      window.location.href = "/card";
    } catch {
      setError("Network error while creating card. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/wallet/upi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountInr: Number(upiAmount),
          utrReference: utrRef,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        return;
      }
      setSuccess(
        "UPI request submitted! Admin will verify your UTR and credit your family wallet shortly."
      );
      setUtrRef("");
      loadMe();
    } catch {
      setError("Network error while submitting UTR. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Reload regardless so user can retry cleanly
    }
    window.location.href = "/card";
  };

  if (loading) {
    return (
      <div className="max-w-lg mx-auto p-8 text-center text-[#5c5346]">
        Loading Library Card...
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="max-w-lg mx-auto bg-white rounded-3xl border border-[#e7dfd3] p-8 text-center space-y-4 shadow-xs">
        <p className="text-sm text-red-700 font-medium">{loadError}</p>
        <button
          type="button"
          onClick={loadMe}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#c2410c] text-white font-bold text-sm hover:bg-[#9a3412] cursor-pointer"
        >
          Retry / पुनः प्रयास करें
        </button>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold">
            Saraini Library Card / पुस्तकालय कार्ड
          </h1>
          <p className="text-sm text-[#5c5346]">
            Up to 2 User IDs can be created per mobile number.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 bg-[#efe7da] p-1.5 rounded-2xl">
          <button
            type="button"
            onClick={() => {
              setTab("login");
              setError(null);
            }}
            className={`min-h-[44px] rounded-xl font-bold text-sm cursor-pointer ${
              tab === "login"
                ? "bg-white text-[#1e1b18] shadow-xs"
                : "text-[#5c5346]"
            }`}
          >
            Sign In / लॉगिन
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("register");
              setError(null);
            }}
            className={`min-h-[44px] rounded-xl font-bold text-sm cursor-pointer ${
              tab === "register"
                ? "bg-white text-[#1e1b18] shadow-xs"
                : "text-[#5c5346]"
            }`}
          >
            New Card / नया कार्ड
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium">
            {error}
          </div>
        )}

        {tab === "login" ? (
          <div className="bg-white rounded-3xl border border-[#e7dfd3] p-6 space-y-5 shadow-xs">
            <form onSubmit={handleLookupPhone} className="space-y-3">
              <label className="block text-sm font-bold">
                Mobile Number / मोबाइल नंबर
              </label>
              <div className="flex gap-2">
                <input
                  type="tel"
                  required
                  value={loginPhone}
                  onChange={(e) => setLoginPhone(e.target.value)}
                  placeholder="10-digit number"
                  className="flex-1 px-4 py-3 rounded-xl border border-[#e7dfd3] focus:outline-none focus:border-[#c2410c]"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-3 rounded-xl bg-[#1e1b18] text-white font-bold text-sm cursor-pointer"
                >
                  Find Card
                </button>
              </div>
            </form>

            {lookupProfiles.length > 0 && (
              <form
                onSubmit={handleLoginSubmit}
                className="space-y-4 pt-4 border-t border-[#f2ece1]"
              >
                <div className="space-y-2">
                  <label className="block text-sm font-bold">
                    Select Your Profile / अपना नाम चुनें
                  </label>
                  <div className="grid gap-2">
                    {lookupProfiles.map((p) => (
                      <button
                        key={p.cardId}
                        type="button"
                        onClick={() => setSelectedCardId(p.cardId)}
                        className={`p-3 rounded-xl border text-left flex items-center justify-between cursor-pointer ${
                          selectedCardId === p.cardId
                            ? "border-[#c2410c] bg-amber-50"
                            : "border-[#e7dfd3]"
                        }`}
                      >
                        <div>
                          <div className="font-bold">{p.name}</div>
                          <div className="text-xs text-[#5c5346]">
                            Village: {p.villageName}
                          </div>
                        </div>
                        <span className="text-xs font-bold text-[#c2410c]">
                          {p.cardId}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold mb-1">
                    4-Digit PIN / 4 अंकों का पिन
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={loginPin}
                    onChange={(e) => setLoginPin(e.target.value)}
                    placeholder="••••"
                    className="w-full px-4 py-3 rounded-xl border border-[#e7dfd3] focus:outline-none focus:border-[#c2410c] tracking-widest text-lg"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] rounded-xl bg-[#c2410c] text-white font-bold hover:bg-[#9a3412] cursor-pointer"
                >
                  Sign In / लॉगिन करें
                </button>
              </form>
            )}
          </div>
        ) : (
          <form
            onSubmit={handleRegister}
            className="bg-white rounded-3xl border border-[#e7dfd3] p-6 space-y-4 shadow-xs"
          >
            <div>
              <label className="block text-sm font-bold mb-1">
                Full Name / पूरा नाम *
              </label>
              <input
                type="text"
                required
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="e.g. Ramesh Kumar"
                className="w-full px-4 py-3 rounded-xl border border-[#e7dfd3]"
              />
            </div>

            <div>
              <label className="block text-sm font-bold mb-1">
                Father&apos;s Name / पिता का नाम *
              </label>
              <input
                type="text"
                required
                value={regFather}
                onChange={(e) => setRegFather(e.target.value)}
                placeholder="e.g. Shri Ram Prasad"
                className="w-full px-4 py-3 rounded-xl border border-[#e7dfd3]"
              />
            </div>

            <div>
              <label className="block text-sm font-bold mb-1">
                Village Name / गाँव का नाम *
              </label>
              <input
                type="text"
                required
                value={regVillage}
                onChange={(e) => setRegVillage(e.target.value)}
                placeholder="e.g. Saraini"
                className="w-full px-4 py-3 rounded-xl border border-[#e7dfd3]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-bold mb-1">
                  Mobile No. / मोबाइल *
                </label>
                <input
                  type="tel"
                  required
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="10-digit number"
                  className="w-full px-4 py-3 rounded-xl border border-[#e7dfd3]"
                />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">
                  4-Digit PIN / पिन *
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  required
                  value={regPin}
                  onChange={(e) => setRegPin(e.target.value)}
                  placeholder="e.g. 1234"
                  className="w-full px-4 py-3 rounded-xl border border-[#e7dfd3]"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold mb-1">
                Preferred Language / पसंदीदा भाषा
              </label>
              <select
                value={regLang}
                onChange={(e) => setRegLang(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-[#e7dfd3] bg-white"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.key} value={l.key}>
                    {l.nativeLabel} ({l.label})
                  </option>
                ))}
              </select>
            </div>

            <div className="p-4 rounded-2xl bg-[#faf6ef] border border-[#e7dfd3] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-[#1e1b18]">
                    Registration Fee: ₹1 / पंजीकरण शुल्क: ₹1
                  </div>
                  <div className="text-xs text-[#5c5346]">
                    Pay ₹1 to <strong className="text-[#c2410c] select-all">{upiId}</strong> and enter the UTR below.
                  </div>
                </div>
                <a
                  href={`upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(upiName)}&am=1&cu=INR&tn=${encodeURIComponent("Saraini-Registration")}`}
                  className="px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800"
                >
                  Pay ₹1 via UPI
                </a>
              </div>
              <input
                type="text"
                required
                value={regUtr}
                onChange={(e) => setRegUtr(e.target.value)}
                placeholder="Enter ₹1 UPI UTR / Reference No. *"
                className="w-full px-4 py-2.5 rounded-xl border border-[#e7dfd3] bg-white text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] rounded-xl bg-[#c2410c] text-white font-bold flex items-center justify-center gap-2 hover:bg-[#9a3412] cursor-pointer"
            >
              <UserPlus className="w-5 h-5" />
              <span>Create Library Card / कार्ड बनाएँ</span>
            </button>
          </form>
        )}
      </div>
    );
  }

  const upiDeepLink = `upi://pay?pa=${encodeURIComponent(
    upiId
  )}&pn=${encodeURIComponent(upiName)}&am=${encodeURIComponent(
    upiAmount || "20"
  )}&cu=INR&tn=${encodeURIComponent(`Saraini-${user.cardId}`)}`;

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Digital Library Card */}
      <section className="rounded-3xl bg-[#1e1b18] border border-[#3d352e] text-white p-6 sm:p-8 shadow-md relative overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-widest text-amber-300 font-bold">
              Saraini Village Digital Library
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold mt-1">
              {user.name}
            </h1>
            <p className="text-white/80 text-sm mt-0.5">
              S/o / D/o: {user.fatherName}
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs text-white/70">Library Card ID</div>
            <div className="text-xl sm:text-2xl font-mono font-bold text-amber-300">
              {user.cardId}
            </div>
            <div className="mt-1">
              {user.registrationStatus === "approved" ? (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 text-xs font-bold">
                  ✓ ₹1 Verified
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 text-xs font-bold">
                  ⏳ ₹1 Verification Pending
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-6 pt-5 border-t border-white/15 text-sm">
          <div>
            <div className="text-white/60 text-xs">Village / गाँव</div>
            <div className="font-semibold">{user.villageName}</div>
          </div>
          <div>
            <div className="text-white/60 text-xs">Mobile / मोबाइल</div>
            <div className="font-semibold">{user.phone}</div>
          </div>
          <div>
            <div className="text-white/60 text-xs">
              Family Wallet / वॉलेट
            </div>
            <div className="font-bold text-emerald-300 text-lg">
              ₹{user.walletBalanceInr}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Card</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-red-500/30 text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Switch / Logout</span>
          </button>
        </div>
      </section>

      {/* UPI Wallet Top-Up */}
      <section className="bg-white rounded-3xl border border-[#e7dfd3] p-6 sm:p-8 space-y-5 shadow-xs print:hidden">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <IndianRupee className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-xl font-bold">
              Add Borrow Credit via UPI / वॉलेट में पैसे जोड़ें
            </h2>
            <p className="text-sm text-[#5c5346]">
              Shared across both User IDs on phone{" "}
              <strong>{user.phone}</strong>.
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium">
            {error}
          </div>
        )}
        {success && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
            {success}
          </div>
        )}

        <div className="p-4 rounded-2xl bg-[#faf6ef] border border-[#e7dfd3] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm space-y-1">
            <div>
              Pay via any UPI app (PhonePe, GPay, Paytm) to:{" "}
              <strong className="text-[#c2410c] select-all">{upiId}</strong>
            </div>
            <div className="text-xs text-[#5c5346]">
              After paying, enter the 12-digit UTR / Transaction ID below.
            </div>
          </div>
          <a
            href={upiDeepLink}
            className="shrink-0 min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-emerald-800"
          >
            <CreditCard className="w-4 h-4" />
            <span>Pay ₹{upiAmount || 20} via UPI App</span>
          </a>
        </div>

        <form onSubmit={handleUpiSubmit} className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold mb-1">
              Amount (₹) / राशि
            </label>
            <input
              type="number"
              min={5}
              max={5000}
              required
              value={upiAmount}
              onChange={(e) => setUpiAmount(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-[#e7dfd3]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">
              UPI UTR / Reference No.
            </label>
            <input
              type="text"
              required
              value={utrRef}
              onChange={(e) => setUtrRef(e.target.value)}
              placeholder="e.g. 432198765432"
              className="w-full px-4 py-3 rounded-xl border border-[#e7dfd3]"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] rounded-xl bg-[#c2410c] text-white font-bold hover:bg-[#9a3412] cursor-pointer"
            >
              Submit UTR
            </button>
          </div>
        </form>

        {upiRequests.length > 0 && (
          <div className="pt-4 border-t border-[#f2ece1] space-y-2">
            <h3 className="text-sm font-bold text-[#5c5346]">
              Recent Top-Up Requests
            </h3>
            <div className="space-y-2">
              {upiRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-3 rounded-xl bg-[#faf6ef] flex items-center justify-between text-sm"
                >
                  <div>
                    <span className="font-bold">₹{req.amountInr}</span> • UTR:{" "}
                    <span className="font-mono">{req.utrReference}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-bold text-xs uppercase">
                    {req.status === "approved" && (
                      <span className="text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> Approved
                      </span>
                    )}
                    {req.status === "pending" && (
                      <span className="text-amber-700 flex items-center gap-1">
                        <Clock className="w-4 h-4" /> Pending
                      </span>
                    )}
                    {req.status === "rejected" && (
                      <span className="text-red-700 flex items-center gap-1">
                        <XCircle className="w-4 h-4" /> Rejected
                      </span>
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
