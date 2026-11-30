import React from "react";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="w-full border-t border-border bg-background pt-14 pb-8">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-10">
          {/* Brand Column */}
          <div className="flex flex-col col-span-1 md:col-span-2">
            <Link
              href="/"
              className="flex items-center gap-3 text-2xl font-black text-foreground font-sans tracking-tight mb-3 w-fit"
            >
              <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-[#16A34A] to-[#84CC16] shadow-sm shrink-0">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="white"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 2L4 7L12 12L20 7L12 2Z" />
                  <path d="M4 12L12 17L20 12" className="opacity-70" />
                  <path d="M4 17L12 22L20 17" className="opacity-40" />
                </svg>
              </div>
              <span translate="no">Kabisado</span>
            </Link>
            <p className="text-secondary text-sm leading-relaxed max-w-md">
              AI-powered active recall workspace. Generate cited study answers, 3D flashcard decks, and subtopic exam readiness scorecards in one place.
            </p>
          </div>

          {/* Product Links */}
          <div className="flex flex-col gap-3">
            <h2 className="text-sm font-bold text-foreground uppercase tracking-wider">Workspace</h2>
            <Link href="/chat" className="text-sm text-secondary hover:text-primary transition-colors">
              Study Workspace
            </Link>
            <Link href="/buttons" className="text-sm text-secondary hover:text-primary transition-colors">
              Motion Lab
            </Link>
          </div>

          {/* Overview & System Links */}
          <div className="flex flex-col gap-3">
            <h2 className="text-sm font-bold text-foreground uppercase tracking-wider">Overview</h2>
            <Link href="/#features" className="text-sm text-secondary hover:text-primary transition-colors">
              Features
            </Link>
            <Link href="/#how-it-works" className="text-sm text-secondary hover:text-primary transition-colors">
              How It Works
            </Link>
            <Link href="/health" className="text-sm text-secondary hover:text-primary transition-colors">
              System Health
            </Link>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-border">
          <p className="text-xs text-secondary">
            © {new Date().getFullYear()} <span translate="no">Kabisado Copilot</span>. All rights reserved.
          </p>
          <p className="text-xs text-muted-foreground">
            Built for active recall and focused exam preparation.
          </p>
        </div>
      </div>
    </footer>
  );
}
