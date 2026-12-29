"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BookOpen, BookOpenText, CreditCard, MessageCircle, ShieldCheck, UserPlus } from "lucide-react";
import { useUiLang } from "@/components/LanguageContext";

interface NavUser {
  id: number;
  cardId: string;
  name: string;
  walletBalanceInr: number;
}

export function Navbar() {
  const pathname = usePathname();
  const { uiLang, setUiLang } = useUiLang();
  const [user, setUser] = useState<NavUser | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (active && data?.user) setUser(data.user);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pathname]);

  const navItems = [
    { href: "/", label: "Books", hi: "किताबें", icon: BookOpen },
    { href: "/blog", label: "Blog", hi: "ब्लॉग", icon: BookOpenText },
    { href: "/groups", label: "Groups", hi: "समूह", icon: MessageCircle },
    { href: "/card", label: "Card", hi: "कार्ड", icon: CreditCard },
    { href: "/admin", label: "Admin", hi: "एडमिन", icon: ShieldCheck },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#faf6ef]/95 backdrop-blur border-b border-[#e7dfd3]">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-[#c2410c] text-white flex items-center justify-center text-xl font-bold shadow-sm">
              स
            </span>
            <div className="leading-tight">
              <div className="font-bold text-lg text-[#1e1b18]">
                {uiLang === "hi" ? "सरैनी" : "Saraini"}
              </div>
              <div className="text-xs text-[#5c5346]">
                {uiLang === "hi" ? "डिजिटल पुस्तकालय" : "Digital Library"}
              </div>
            </div>
          </Link>

          <nav className="hidden sm:flex items-center gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition ${
                    active
                      ? "bg-[#c2410c] text-white shadow-sm"
                      : "text-[#1e1b18] hover:bg-[#efe7da]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{uiLang === "hi" ? item.hi : item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setUiLang(uiLang === "hi" ? "en" : "hi")}
              className="px-2.5 py-2 rounded-xl bg-white border border-[#e7dfd3] text-xs font-bold text-[#1e1b18] hover:border-[#c2410c] cursor-pointer"
              title="Switch UI Language"
            >
              {uiLang === "hi" ? "EN" : "हिंदी"}
            </button>
            {user ? (
              <Link
                href="/card"
                className="px-3 py-2 rounded-xl bg-white border border-[#e7dfd3] hover:border-[#c2410c] text-sm font-semibold flex items-center gap-2 shadow-xs"
              >
                <span className="text-[#c2410c] font-bold">{user.cardId}</span>
                <span className="px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold">
                  ₹{user.walletBalanceInr}
                </span>
              </Link>
            ) : (
              <Link
                href="/card"
                className="px-3.5 py-2.5 rounded-xl bg-[#c2410c] text-white text-sm font-semibold flex items-center gap-1.5 shadow-sm hover:bg-[#9a3412]"
              >
                <UserPlus className="w-4 h-4" />
                <span>{uiLang === "hi" ? "लॉगिन" : "Login"}</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile bottom bar for effortless one-thumb tap */}
      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#e7dfd3] grid grid-cols-5 h-16">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 text-xs font-semibold ${
                active ? "text-[#c2410c]" : "text-[#5c5346]"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.hi}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
