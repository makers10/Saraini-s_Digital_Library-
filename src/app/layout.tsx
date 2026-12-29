import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { LanguageProvider } from "@/components/LanguageContext";

export const metadata: Metadata = {
  title: "Saraini Digital Library | सरैनी डिजिटल पुस्तकालय",
  description:
    "Village digital library in Hindi, Awadhi, Hinglish, and English with Read & Listen (TTS) support.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#c2410c",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="hi">
      <body className="min-h-screen flex flex-col bg-[#faf6ef] text-[#1e1b18]">
        <LanguageProvider>
          <Navbar />
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6 pb-24 sm:pb-10">
            {children}
          </main>
          <footer className="hidden sm:block border-t border-[#e7dfd3] bg-white/60 py-5 text-center text-xs text-[#5c5346]">
            सरैनी डिजिटल पुस्तकालय • Saraini Village Digital Library
          </footer>
        </LanguageProvider>
      </body>
    </html>
  );
}
