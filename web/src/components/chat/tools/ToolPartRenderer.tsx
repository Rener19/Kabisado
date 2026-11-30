'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Loader2, AlertCircle, Wrench, Terminal, RefreshCw, Cpu, Layers, Target, ArrowRight } from 'lucide-react';
import { StudyReadinessScorecard } from './StudyReadinessScorecard';
import { InteractiveStudyDeck } from './InteractiveStudyDeck';
import { InteractiveQuiz } from './InteractiveQuiz';
import type { StudyReadinessResult, StudyDeckResult, QuizResult } from '@/lib/study-tools';

export interface ToolPart {
  type?: string;
  toolName?: string;
  toolCallId?: string;
  state?: 'input-streaming' | 'input-available' | 'output-available' | 'output-error' | string;
  input?: Record<string, unknown>;
  output?: unknown;
  errorText?: string;
  error?: string;
}

export interface ToolPartRendererProps {
  part: ToolPart;
  onOpenInPanel?: (tab: 'flashcards' | 'quizzes', data: StudyDeckResult | QuizResult) => void;
}

function formatToolError(raw?: string): string {
  if (!raw) {
    return 'Something went wrong while preparing this study tool. Please try again.';
  }

  const lower = raw.toLowerCase();

  if (lower.includes('too_big') || lower.includes('expected array to have <=')) {
    const maxMatch = raw.match(/"maximum"\s*:\s*(\d+)/) || raw.match(/<=(\d+)/);
    const maxVal = maxMatch ? maxMatch[1] : null;
    if (lower.includes('question')) {
      return maxVal
        ? `That request exceeded the maximum of ${maxVal} questions per quiz. Try generating a smaller quiz or splitting it by chapter.`
        : 'Too many quiz questions were requested at once. Try generating a smaller set or splitting by chapter.';
    }
    if (lower.includes('conceptcard') || lower.includes('card')) {
      return maxVal
        ? `That deck exceeded the maximum of ${maxVal} flashcards at once. Try asking for fewer cards or one chapter at a time.`
        : 'Too many flashcards were requested at once. Try asking for a smaller deck.';
    }
    return 'Too many items were requested at once. Try breaking this down into a smaller batch.';
  }

  if (lower.includes('too_small') || lower.includes('expected array to have >=')) {
    return 'Not enough study items were generated for that prompt. Try naming a specific topic or chapter.';
  }

  if (
    lower.includes('ai_invalidtoolinputerror') ||
    lower.includes('ai_typevalidationerror') ||
    lower.includes('type validation failed')
  ) {
    return "Kabisado couldn't format this study activity cleanly. Try asking again or focusing on a single topic.";
  }

  if (lower.includes('429') || lower.includes('rate limit') || lower.includes('quota')) {
    return 'The AI service is temporarily busy. Wait a few seconds and try again.';
  }

  if (lower.includes('network') || lower.includes('failed to fetch') || lower.includes('timeout') || lower.includes('abort')) {
    return 'The connection was interrupted before the activity finished. Please try again.';
  }

  // Strip raw JSON payloads so users never see bracketed technical dumps
  const jsonStart = raw.search(/[\[{]/);
  const cleaned = (jsonStart !== -1 ? raw.slice(0, jsonStart) : raw)
    .replace(/^Error message:\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned || cleaned.length < 8) {
    return "Kabisado ran into an issue building this study activity. Try rephrasing or splitting your request.";
  }

  return cleaned.length > 220 ? `${cleaned.slice(0, 220)}…` : cleaned;
}

export function ToolPartRenderer({ part, onOpenInPanel }: ToolPartRendererProps) {
  const toolName: string =
    part.toolName ||
    (typeof part.type === 'string' && part.type.startsWith('tool-')
      ? part.type.replace('tool-', '')
      : 'studyTool');

  const state: 'input-streaming' | 'input-available' | 'output-available' | 'output-error' | string =
    part.state || 'output-available';

  const input = (part.input || {}) as Record<string, unknown>;
  const output = part.output;
  const errorText = part.errorText || part.error;

  const friendlyToolTitle = (name: string) => {
    switch (name) {
      case 'evaluateStudyReadiness':
        return 'Study & Exam Readiness Evaluator';
      case 'generateStudyDeck':
        return 'Interactive Concept Flashcard Deck';
      case 'generateQuiz':
        return 'Interactive Practice Quiz';
      default:
        return name.replace(/([A-Z])/g, ' $1').trim();
    }
  };

  // State 1: Input Streaming
  if (state === 'input-streaming') {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="w-full my-2.5 p-4 rounded-xl border border-teal-500/30 bg-teal-500/5 dark:bg-teal-950/20 text-foreground shadow-sm backdrop-blur-sm"
      >
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-teal-500/15 text-teal-700 dark:text-teal-300">
            <Cpu className="w-4 h-4" aria-hidden="true" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-700 dark:text-teal-300">
                1. Preparing Tool
              </span>
              <span className="text-xs font-semibold text-foreground truncate">
                {friendlyToolTitle(toolName)}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Formulating structured parameter schema…
            </p>
          </div>
        </div>

        {input && Object.keys(input).length > 0 && (
          <div className="mt-3 p-2.5 rounded-lg bg-background/70 border border-teal-500/20 text-[11px] font-mono text-muted-foreground">
            <div className="flex items-center gap-1.5 text-teal-700 dark:text-teal-300 mb-1 font-semibold">
              <Terminal className="w-3 h-3" aria-hidden="true" /> Live Parameter Stream:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(input).map(([key, val]) => (
                <span key={key} className="px-2 py-0.5 rounded bg-muted text-foreground border border-border/50">
                  <span className="text-teal-700 dark:text-teal-300">{key}:</span>{' '}
                  {typeof val === 'object' ? JSON.stringify(val) : String(val)}
                </span>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    );
  }

  // State 2: Input Available / Executing
  if (state === 'input-available') {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="w-full my-2.5 p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-950/20 text-foreground shadow-sm backdrop-blur-sm"
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                2. Running Analysis
              </span>
              <span className="text-xs font-semibold text-foreground truncate">
                {friendlyToolTitle(toolName)}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Computing readiness metrics and building interactive materials…
            </p>
          </div>
        </div>

        {input && Object.keys(input).length > 0 && (
          <div className="mt-3 p-2.5 rounded-lg bg-background/70 border border-emerald-500/20 text-xs text-foreground">
            <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider block mb-1">
              Parameters:
            </span>
            <div className="flex flex-wrap gap-2 text-xs">
              {Boolean(input.topic) && (
                <span className="px-2 py-1 rounded-md bg-muted border border-border">
                  <strong>Topic:</strong> {String(input.topic)}
                </span>
              )}
              {Boolean(input.subject) && (
                <span className="px-2 py-1 rounded-md bg-muted border border-border">
                  <strong>Subject:</strong> {String(input.subject)}
                </span>
              )}
              {Boolean(input.targetExam) && (
                <span className="px-2 py-1 rounded-md bg-muted border border-border">
                  <strong>Exam:</strong> {String(input.targetExam)}
                </span>
              )}
              {Array.isArray(input.subtopics) && (
                <span className="px-2 py-1 rounded-md bg-muted border border-border tabular-nums">
                  <strong>Subtopics:</strong> {input.subtopics.length} items
                </span>
              )}
            </div>
          </div>
        )}
      </motion.div>
    );
  }

  // State 4: Output Error
  if (state === 'output-error' || errorText) {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
        role="alert"
        className="w-full my-3 p-4 md:p-5 rounded-2xl border border-rose-500/30 bg-rose-500/5 dark:bg-rose-950/20 text-card-foreground shadow-md backdrop-blur-sm"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/25 text-rose-700 dark:text-rose-400 flex items-center justify-center flex-shrink-0 mt-0.5">
            <AlertCircle className="w-5 h-5" aria-hidden="true" />
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/25">
                Couldn&apos;t Load Activity
              </span>
              <span className="text-xs text-muted-foreground">{friendlyToolTitle(toolName)}</span>
            </div>

            <h4 className="text-sm font-bold text-foreground">
              Unable to complete {friendlyToolTitle(toolName)}
            </h4>

            <p className="text-xs text-rose-700 dark:text-rose-300 leading-relaxed break-words">
              {formatToolError(errorText)}
            </p>

            <div className="pt-2 border-t border-border/50 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-muted-foreground">
                Tip: Try requesting a smaller batch or focusing on one chapter at a time.
              </span>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="text-xs px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-500/25 font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" /> Refresh Session
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  // State 3: Output Available
  if (state === 'output-available' && output) {
    if (toolName === 'generateStudyDeck' && onOpenInPanel) {
      const deck = output as StudyDeckResult;
      return (
        <div className="w-full my-2.5 p-4 rounded-xl border border-emerald-500/30 bg-card text-card-foreground shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
              <Layers className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-foreground truncate">{deck.deckTitle}</div>
              <div className="text-[11px] text-muted-foreground tabular-nums">
                {deck.totalCards ?? deck.cards?.length ?? 0} flashcards • Ready in side panel
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenInPanel('flashcards', deck)}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors cursor-pointer"
          >
            Open in Flashcards Panel <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      );
    }

    if (toolName === 'generateQuiz' && onOpenInPanel) {
      const quiz = output as QuizResult;
      return (
        <div className="w-full my-2.5 p-4 rounded-xl border border-emerald-500/30 bg-card text-card-foreground shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
              <Target className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-foreground truncate">{quiz.quizTitle}</div>
              <div className="text-[11px] text-muted-foreground tabular-nums">
                {quiz.totalQuestions ?? quiz.questions?.length ?? 0} questions • Ready in side panel
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenInPanel('quizzes', quiz)}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors cursor-pointer"
          >
            Open in Quizzes Panel <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      );
    }

    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="w-full"
      >
        {toolName === 'evaluateStudyReadiness' ? (
          <StudyReadinessScorecard data={output as StudyReadinessResult} />
        ) : toolName === 'generateStudyDeck' ? (
          <InteractiveStudyDeck data={output as StudyDeckResult} />
        ) : toolName === 'generateQuiz' ? (
          <InteractiveQuiz data={output as QuizResult} />
        ) : (
          <div className="w-full my-3 p-4 rounded-xl border border-border bg-card text-card-foreground shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <Wrench className="w-4 h-4 text-primary" aria-hidden="true" />
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {friendlyToolTitle(toolName)}
              </span>
            </div>
            <pre className="text-xs font-mono p-3 bg-muted rounded-lg overflow-x-auto">
              {JSON.stringify(output, null, 2)}
            </pre>
          </div>
        )}
      </motion.div>
    );
  }

  return null;
}
