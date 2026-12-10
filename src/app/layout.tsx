import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import TerminalHeader from "@/components/layout/TerminalHeader";
import SectionNav from "@/components/layout/SectionNav";
import LiveTicker from "@/components/layout/LiveTicker";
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
  title: "sudo update — AI, Cybersecurity, Tech & Markets News",
  description: "The last 3 days in AI, cybersecurity and hacking, tech and markets, written from multiple sources with every claim cited.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans selection:bg-[var(--accent)] selection:text-[var(--bg-primary)]">
        <SessionProvider>
          <ThemeProvider>
            <CommandPalette />
            <KeymapModal />
            <div className="flex min-h-screen flex-col">
              <TerminalHeader />
              <SectionNav />
              <LiveTicker />
              <main className="grid-container flex-1 py-8">{children}</main>
              <TerminalFooter />
              <MobileBottomNav />
            </div>
          </ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
