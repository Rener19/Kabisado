import React from "react";
import Link from "next/link";
import { ArrowRight, MessageSquare, Layers, Target, FileText, CheckCircle2 } from "lucide-react";

export function FeatureGrid() {
  return (
    <section id="features" className="scroll-mt-24 w-full bg-background py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-4 md:px-8 space-y-12">
        <div className="max-w-2xl space-y-3">
          <h2 className="text-3xl md:text-5xl font-extrabold text-foreground tracking-[-0.025em] text-balance">
            Three Study Tools in One Workspace
          </h2>
          <p className="text-base md:text-lg text-secondary leading-relaxed">
            Keep your conversation on the left and switch between flashcards and graded quizzes on the right without losing context.
          </p>
        </div>

        {/* Asymmetric Editorial Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Lead Full-Width Capability: Page-Cited PDF RAG Chat */}
          <Link
            href="/chat"
            className="md:col-span-2 group rounded-2xl border border-border bg-card text-card-foreground p-6 sm:p-8 lg:p-10 hover:border-primary/60 transition-colors grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
          >
            <div className="lg:col-span-6 space-y-4">
              <div className="inline-flex items-center gap-2 text-sm font-bold text-primary">
                <MessageSquare className="w-4 h-4" aria-hidden="true" />
                <span>Page-Cited PDF Study Chat</span>
              </div>
              <h3 className="text-2xl md:text-3xl font-extrabold text-foreground tracking-tight group-hover:text-primary transition-colors">
                Query full-length modules and jump straight to the page.
              </h3>
              <p className="text-sm md:text-base leading-relaxed text-secondary max-w-xl">
                Upload PDFs up to 1,500 text blocks with local IndexedDB caching. Chapter-outline targeting and BM25 ranking retrieve relevant sections with inline page citations and instant retry on network hiccups.
              </p>
              <div className="pt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                <span>Open Study Workspace</span>
                <ArrowRight
                  className="w-4 h-4 group-hover:translate-x-0.5 transition-transform"
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="lg:col-span-6 rounded-xl border border-border bg-muted/40 p-5 space-y-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground border-b border-border/70 pb-2.5">
                <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                  <FileText className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                  Retrieved Context Excerpts
                </span>
                <span className="font-mono text-[11px] tabular-nums">Top 16 blocks</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-lg bg-background border border-border/80 flex items-start gap-2.5">
                  <span className="font-mono text-[11px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded shrink-0 tabular-nums">
                    p. 14
                  </span>
                  <p className="text-foreground/90 leading-relaxed">
                    Human-computer interaction bridges machine capabilities and user mental models across task flows.
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-background border border-border/80 flex items-start gap-2.5">
                  <span className="font-mono text-[11px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded shrink-0 tabular-nums">
                    p. 86
                  </span>
                  <p className="text-foreground/90 leading-relaxed">
                    Strong affordances and timely feedback reduce cognitive load and prevent avoidable user errors.
                  </p>
                </div>
              </div>
            </div>
          </Link>

          {/* Secondary Card 1: SM-2 Flashcards */}
          <Link
            href="/chat?tab=flashcards"
            className="group flex flex-col justify-between rounded-2xl border border-border bg-card text-card-foreground p-6 sm:p-8 hover:border-primary/60 transition-colors space-y-6"
          >
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-sm font-bold text-primary">
                <Layers className="w-4 h-4" aria-hidden="true" />
                <span>Offline SM-2 Flashcards</span>
              </div>
              <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors">
                3D Active-Recall Decks
              </h3>
              <p className="text-sm leading-relaxed text-secondary">
                Question fronts keep answers hidden until flipped, paired with memory hooks, Kabisado mastery toggles, and SM-2 interval scheduling saved offline.
              </p>
            </div>

            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-muted/45 border border-border/80 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-foreground inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                    Deck Mastery
                  </span>
                  <span className="font-mono tabular-nums text-primary">12/15 Kabisado</span>
                </div>
                <div className="w-full h-2 rounded-full bg-background border border-border/60 overflow-hidden">
                  <div className="h-full w-4/5 rounded-full bg-primary" />
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                <span>Open Flashcards Studio</span>
                <ArrowRight
                  className="w-4 h-4 group-hover:translate-x-0.5 transition-transform"
                  aria-hidden="true"
                />
              </div>
            </div>
          </Link>

          {/* Secondary Card 2: Dynamic Quizzes & Readiness Audits */}
          <Link
            href="/chat?tab=quizzes"
            className="group flex flex-col justify-between rounded-2xl border border-border bg-card text-card-foreground p-6 sm:p-8 hover:border-primary/60 transition-colors space-y-6"
          >
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-sm font-bold text-primary">
                <Target className="w-4 h-4" aria-hidden="true" />
                <span>Graded Quizzes &amp; Audits</span>
              </div>
              <h3 className="text-xl font-bold text-foreground group-hover:text-primary transition-colors">
                Exam Readiness Scorecards
              </h3>
              <p className="text-sm leading-relaxed text-secondary">
                Take multiple-choice and fill-in-the-blank quizzes, track subtopic weak spots against an 85% benchmark, and retake past attempts anytime offline.
              </p>
            </div>

            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-muted/45 border border-border/80 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground">Cognitive Models</span>
                  <span className="font-mono font-bold text-primary tabular-nums">92% Ready</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground">Design Principles</span>
                  <span className="font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">65% Focus</span>
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                <span>Open Quizzes Studio</span>
                <ArrowRight
                  className="w-4 h-4 group-hover:translate-x-0.5 transition-transform"
                  aria-hidden="true"
                />
              </div>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
