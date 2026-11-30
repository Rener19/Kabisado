import type { Metadata, Viewport } from "next";
import { Space_Grotesk, DM_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/landing/Header";
import { Footer } from "@/components/landing/Footer";
import { ThemeProvider } from "@/components/ThemeProvider";
import { OfflineBanner } from "@/components/OfflineBanner";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#022C22" },
  ],
};

export const metadata: Metadata = {
  title: "Kabisado Copilot — AI Study & Active Recall Workspace",
  description:
    "Turn lecture PDFs and study notes into cited answers, active-recall flashcard decks, and exam readiness scorecards.",
  manifest: "/manifest.json",
  openGraph: {
    title: "Kabisado Copilot — AI Study & Active Recall Workspace",
    description:
      "Turn lecture PDFs and study notes into cited answers, active-recall flashcard decks, and exam readiness scorecards.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kabisado Copilot",
    description:
      "Turn lecture PDFs and study notes into cited answers, active-recall flashcard decks, and exam readiness scorecards.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      dir="ltr"
      suppressHydrationWarning
      className={`${spaceGrotesk.variable} ${dmSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <ThemeProvider attribute="data-theme" defaultTheme="light" enableSystem={false}>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:absolute focus:z-[9999] focus:p-4 focus:bg-primary focus:text-primary-foreground focus:font-bold focus:rounded-br-lg top-0 left-0"
          >
            Skip to main content
          </a>
          <Header />
          <OfflineBanner />
          <main id="main-content" className="flex-1 w-full">
            {children}
          </main>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
