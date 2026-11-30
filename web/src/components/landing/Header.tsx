"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";

export function Header() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#022C22]/95 backdrop-blur-md px-4 md:px-8 py-3.5">
      <div className="max-w-7xl mx-auto flex flex-row items-center justify-between gap-4">
        {/* Left Side: Logo & Desktop Nav */}
        <div className="flex items-center gap-10">
          <Link
            href="/"
            className="flex items-center gap-3 text-2xl sm:text-3xl font-black text-white font-sans tracking-tight hover:opacity-90 transition-opacity"
          >
            <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#16A34A] to-[#84CC16] shadow-md shrink-0">
              <svg
                width="24"
                height="24"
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

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Primary">
            <Link href="/#features" className="text-white/85 hover:text-white transition-colors">
              Features
            </Link>
            <Link href="/#how-it-works" className="text-white/85 hover:text-white transition-colors">
              How It Works
            </Link>
            <Link href="/buttons" className="text-emerald-300 hover:text-white transition-colors font-semibold">
              Motion Lab
            </Link>
          </nav>
        </div>

        {/* Right Side: Desktop Actions & Mobile Controls */}
        <div className="flex flex-row items-center gap-3">
          <ThemeToggle />

          <div className="hidden md:flex items-center">
            <Link
              href="/chat"
              className="min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#22C55E] px-5 py-2.5 text-sm font-bold text-[#022C22] hover:bg-[#4ADE80] transition-colors"
            >
              Open Workspace
            </Link>
          </div>

          {/* Hamburger Menu Toggle (Mobile Only) */}
          <button
            type="button"
            className="md:hidden w-11 h-11 flex items-center justify-center rounded-lg text-white hover:bg-white/10 transition-colors focus-visible:ring-2 focus-visible:ring-[#22C55E] cursor-pointer"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle mobile menu"
            aria-expanded={isMobileMenuOpen}
          >
            <svg
              className="w-6 h-6 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              {isMobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div className="md:hidden absolute top-full left-0 w-full bg-background border-b border-border p-4 flex flex-col gap-3 shadow-lg">
          <nav className="flex flex-col gap-1" aria-label="Mobile Navigation">
            <Link
              href="/#features"
              className="min-h-[44px] flex items-center px-4 py-2.5 text-base font-semibold text-foreground hover:bg-muted rounded-lg"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Features
            </Link>
            <Link
              href="/#how-it-works"
              className="min-h-[44px] flex items-center px-4 py-2.5 text-base font-semibold text-foreground hover:bg-muted rounded-lg"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              How It Works
            </Link>
            <Link
              href="/buttons"
              className="min-h-[44px] flex items-center px-4 py-2.5 text-base font-semibold text-primary hover:bg-muted rounded-lg"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Motion Lab
            </Link>
          </nav>
          <div className="pt-2 border-t border-border">
            <Link
              href="/chat"
              onClick={() => setIsMobileMenuOpen(false)}
              className="min-h-[44px] w-full flex items-center justify-center rounded-xl bg-primary px-5 py-3 text-base font-bold text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              Open Study Workspace
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
