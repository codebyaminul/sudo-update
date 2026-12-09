import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import TerminalHeader from "@/components/layout/TerminalHeader";
import LiveTicker from "@/components/layout/LiveTicker";
import SectionNav from "@/components/layout/SectionNav";
import MobileBottomNav from "@/components/layout/MobileBottomNav";
import TerminalFooter from "@/components/layout/TerminalFooter";
import SessionProvider from "@/components/auth/SessionProvider";
import { ThemeProvider } from "@/components/layout/ThemeContext";
import CommandPalette from "@/components/layout/CommandPalette";
import KeymapModal from "@/components/layout/KeymapModal";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "sudo update // Global AI, Tech & World News",
  description: "International AI, tech and world news, written from multiple open sources with every claim cited, plus community dispatches.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-mono selection:bg-[var(--accent)] selection:text-black">
        <SessionProvider>
          <ThemeProvider>
            <CommandPalette />
            <KeymapModal />
            <div className="flex flex-col min-h-screen">
              <TerminalHeader />
              <SectionNav />
              <LiveTicker />
              <main className="flex-1 grid-container py-6">
                {children}
              </main>
              <TerminalFooter />
              <MobileBottomNav />
            </div>
          </ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
