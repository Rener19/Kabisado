import React from "react";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Upload your module PDF",
    description:
      "Drop a syllabus or 100-page textbook chapter into the workspace. Kabisado indexes text blocks locally by page number and chapter outline.",
  },
  {
    step: "02",
    title: "Ask with verifiable citations",
    description:
      "Every explanation retrieves matching document excerpts and cites exact [Page X] sources so you can trace definitions back to your slides.",
  },
  {
    step: "03",
    title: "Drill flashcards & quizzes offline",
    description:
      "Generated decks and quizzes open directly in the right panel and persist in your browser so you can review and retake them offline.",
  },
];

export function ValueProp() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-24 w-full border-b border-border bg-muted/35 py-16 md:py-24"
    >
      <div className="max-w-7xl mx-auto px-4 md:px-8 space-y-12">
        <div className="max-w-2xl space-y-3">
          <h2 className="text-3xl md:text-4xl font-extrabold text-foreground tracking-[-0.025em] text-balance">
            Built for Focused Exam Preparation
          </h2>
          <p className="text-base md:text-lg text-secondary leading-relaxed">
            Move from passive re-reading to cited recall in three direct steps.
          </p>
        </div>

        <ol className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10">
          {WORKFLOW_STEPS.map((item) => (
            <li
              key={item.step}
              className="border-t-2 border-primary/35 pt-6 space-y-3"
            >
              <span className="block font-display text-2xl font-extrabold text-primary tabular-nums">
                {item.step}
              </span>
              <h3 className="text-xl font-bold text-foreground tracking-tight">
                {item.title}
              </h3>
              <p className="text-sm md:text-base text-secondary leading-relaxed">
                {item.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
