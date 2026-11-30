import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, FileText, Layers, Target } from "lucide-react";

export function Hero() {
  return (
    <section className="w-full bg-background border-b border-border/60">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-12">
        {/* Left: Direct Product Positioning */}
        <div className="lg:col-span-6 flex flex-col text-center lg:text-left items-center lg:items-start space-y-6">
          <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-[-0.03em] text-foreground leading-[1.06] text-balance">
            Turn dense lecture PDFs into{" "}
            <span className="text-primary">cited answers</span> and active recall.
          </h1>

          <p className="text-base sm:text-lg leading-relaxed text-secondary max-w-xl">
            Upload your syllabus or module PDF, verify every explanation with inline page citations, and drill flashcards or adaptive quizzes in a split study workspace — saved locally for offline review.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 w-full sm:w-auto pt-1">
            <Link
              href="/chat"
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-7 py-3.5 text-base font-bold text-primary-foreground hover:bg-primary/90 hover:-translate-y-0.5 transition-transform transition-colors"
            >
              Start Studying Free <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              href="/#how-it-works"
              className="min-h-[48px] inline-flex items-center justify-center rounded-xl bg-card border border-border px-7 py-3.5 text-base font-bold text-foreground hover:bg-muted transition-colors"
            >
              See How It Works
            </Link>
          </div>
        </div>

        {/* Right: Authentic Split-Pane Workspace Preview */}
        <div className="lg:col-span-6 w-full">
          <div className="rounded-2xl border border-border bg-card text-card-foreground shadow-md overflow-hidden">
            {/* Workspace Chrome Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-border bg-muted/50 text-xs">
              <div className="flex items-center gap-2 font-semibold text-foreground">
                <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
                <span translate="no">Kabisado Workspace</span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-800 dark:text-emerald-300 font-medium">
                <FileText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>CS-412-HCI.pdf</span>
                <span className="font-mono text-[11px] opacity-80 tabular-nums">• 103 pages</span>
              </div>
            </div>

            {/* Split Workspace Simulation: Chat Left + Toggleable Flashcards/Quizzes Right */}
            <div className="grid grid-cols-1 sm:grid-cols-12 bg-background/60">
              {/* Left Chat Column */}
              <div className="sm:col-span-7 p-4 space-y-3 border-b sm:border-b-0 sm:border-r border-border">
                <div className="flex justify-end">
                  <div className="px-3.5 py-2 rounded-2xl rounded-tr-sm bg-primary text-primary-foreground text-xs font-medium max-w-[90%]">
                    Explain affordance and generate a quick recall check from Chapter 9.
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-border bg-card space-y-2 text-xs leading-relaxed">
                  <p className="text-foreground">
                    An <strong>affordance</strong> signals how an interface control should be used — such as a handle inviting pulling or a raised button inviting pressing{" "}
                    <span className="inline-block font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-primary/10 text-primary">
                      [Page 86]
                    </span>
                    .
                  </p>
                  <div className="flex items-center justify-between pt-1 border-t border-border/60 text-[11px] text-muted-foreground font-mono">
                    <span>BM25 + Chapter Outline</span>
                    <span className="text-primary font-sans font-semibold">Cited Response</span>
                  </div>
                </div>
              </div>

              {/* Right Flashcards | Quizzes Side Panel */}
              <div className="sm:col-span-5 p-3.5 bg-muted/25 flex flex-col justify-between gap-3">
                <div className="grid grid-cols-2 p-0.5 rounded-lg bg-muted border border-border text-[11px] font-bold">
                  <span className="flex items-center justify-center gap-1 py-1.5 rounded-md bg-background text-foreground">
                    <Layers className="w-3 h-3 text-primary" aria-hidden="true" />
                    Flashcards
                  </span>
                  <span className="flex items-center justify-center gap-1 py-1.5 text-muted-foreground">
                    <Target className="w-3 h-3" aria-hidden="true" />
                    Quizzes
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-[#064E3B] border border-emerald-500/40 text-white space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                    <span>Page 86 • Medium</span>
                    <span className="flex items-center gap-1 text-emerald-200">
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> Kabisado
                    </span>
                  </div>
                  <p className="text-xs font-bold leading-snug">
                    Which design property communicates an object&apos;s intended physical or digital action at a glance?
                  </p>
                  <div className="p-2 rounded-lg bg-[#022C22] border border-emerald-500/30 text-[11px] text-emerald-100">
                    <strong className="text-emerald-300">Answer:</strong> Affordance.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
