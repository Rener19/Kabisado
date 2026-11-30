'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Target,
  ArrowRight,
  FileText,
} from 'lucide-react';
import type { QuizResult, QuizQuestion } from '@/lib/study-tools';
import { saveQuizAttempt, type SavedQuizAttempt } from '@/lib/study-store';

export interface InteractiveQuizProps {
  data: QuizResult;
  onComplete?: (attempt: SavedQuizAttempt) => void;
  onPracticeWeakTopics?: (prompt: string) => void;
}

function isAnswerCorrect(question: QuizQuestion, userAnswer: string): boolean {
  const normalizedUser = (userAnswer || '').trim().toLowerCase();
  const normalizedExpected = (question.correctAnswer || '').trim().toLowerCase();
  if (!normalizedUser || !normalizedExpected) return false;
  return normalizedUser === normalizedExpected;
}

export function InteractiveQuiz({ data, onComplete, onPracticeWeakTopics }: InteractiveQuizProps) {
  const safeQuestions = Array.isArray(data?.questions) ? data.questions : [];
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submittedAttempt, setSubmittedAttempt] = useState<SavedQuizAttempt | null>(null);

  if (safeQuestions.length === 0) {
    return (
      <div className="w-full my-3 p-6 rounded-2xl border border-border bg-card text-card-foreground text-center space-y-2">
        <Target className="w-6 h-6 text-muted-foreground mx-auto" aria-hidden="true" />
        <h3 className="text-base font-bold text-foreground">{data?.quizTitle || 'Practice Quiz'}</h3>
        <p className="text-xs text-muted-foreground">
          No quiz questions are available yet. Ask Kabisado to generate a practice quiz.
        </p>
      </div>
    );
  }

  const answeredCount = safeQuestions.filter((q) => (answers[q.id] || '').trim().length > 0).length;

  const handleSelectAnswer = (questionId: string, value: string) => {
    if (submittedAttempt) return;
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let correctCount = 0;
    const missedTopicsSet = new Set<string>();

    for (const q of safeQuestions) {
      if (isAnswerCorrect(q, answers[q.id] || '')) {
        correctCount += 1;
      } else if (q.topic) {
        missedTopicsSet.add(q.topic);
      }
    }

    const totalQuestions = safeQuestions.length;
    const scorePercent = Math.round((correctCount / totalQuestions) * 100);
    const attempt: SavedQuizAttempt = {
      attemptId: `attempt-${Date.now().toString(36)}`,
      quiz: data,
      scorePercent,
      correctCount,
      totalQuestions,
      missedTopics: Array.from(missedTopicsSet),
      completedAt: new Date().toISOString(),
    };

    saveQuizAttempt(attempt);
    setSubmittedAttempt(attempt);
    onComplete?.(attempt);
  };

  const handleRetake = () => {
    setAnswers({});
    setSubmittedAttempt(null);
  };

  return (
    <div className="w-full my-3 rounded-2xl border border-border bg-card text-card-foreground shadow-lg overflow-hidden">
      {/* Quiz Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 md:p-5 border-b border-border bg-muted/40">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
            <Target className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                Dynamic Quiz Engine
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {safeQuestions.length} questions
              </span>
            </div>
            <h3 className="text-base md:text-lg font-bold text-foreground mt-0.5">
              {data.quizTitle}
            </h3>
            <p className="text-xs text-muted-foreground">{data.subject}</p>
          </div>
        </div>

        <div className="text-right">
          {submittedAttempt ? (
            <div className="px-3 py-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-bold tabular-nums">
              Score: {submittedAttempt.correctCount}/{submittedAttempt.totalQuestions} ({submittedAttempt.scorePercent}%)
            </div>
          ) : (
            <span className="text-xs font-semibold text-muted-foreground tabular-nums">
              {answeredCount}/{safeQuestions.length} answered
            </span>
          )}
        </div>
      </div>

      {/* Questions Form */}
      <form onSubmit={handleSubmit} className="p-4 md:p-6 space-y-5" aria-label={data.quizTitle}>
        {safeQuestions.map((q, index) => {
          const userVal = answers[q.id] || '';
          const gradedCorrect = submittedAttempt ? isAnswerCorrect(q, userVal) : null;

          return (
            <div
              key={q.id}
              className={`p-4 rounded-xl border space-y-3 ${
                submittedAttempt
                  ? gradedCorrect
                    ? 'border-emerald-500/40 bg-emerald-500/5'
                    : 'border-rose-500/40 bg-rose-500/5'
                  : 'border-border bg-background/60'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-muted-foreground uppercase tracking-wider tabular-nums">
                  Question {index + 1} • {q.topic}
                </span>
                <div className="flex items-center gap-2">
                  {q.pageReference && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-muted text-muted-foreground font-mono text-[11px] tabular-nums">
                      <FileText className="w-3 h-3" aria-hidden="true" /> Page {q.pageReference}
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-[10px] font-bold uppercase">
                    {q.difficulty}
                  </span>
                </div>
              </div>

              {q.type === 'multiple-choice' && q.options && q.options.length > 0 ? (
                <fieldset className="space-y-2.5" disabled={Boolean(submittedAttempt)}>
                  <legend className="text-sm font-bold text-foreground leading-snug mb-2">
                    {q.question}
                  </legend>
                  <div className="grid grid-cols-1 gap-2">
                    {q.options.map((option) => {
                      const isSelected = userVal === option;
                      const isCorrectOption =
                        submittedAttempt &&
                        option.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();

                      return (
                        <label
                          key={option}
                          className={`min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer ${
                            submittedAttempt && isCorrectOption
                              ? 'border-emerald-500 bg-emerald-500/15 text-foreground font-semibold'
                              : submittedAttempt && isSelected && !gradedCorrect
                              ? 'border-rose-500 bg-rose-500/15 text-foreground'
                              : isSelected
                              ? 'border-primary bg-primary/10 text-foreground font-semibold'
                              : 'border-border bg-card hover:bg-muted/60 text-foreground'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`question-${q.id}`}
                            value={option}
                            checked={isSelected}
                            onChange={() => handleSelectAnswer(q.id, option)}
                            className="accent-emerald-600 w-4 h-4 flex-shrink-0"
                          />
                          <span>{option}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ) : (
                <div className="space-y-2">
                  <label
                    htmlFor={`blank-${q.id}`}
                    className="block text-sm font-bold text-foreground leading-snug"
                  >
                    {q.question}
                  </label>
                  <input
                    id={`blank-${q.id}`}
                    type="text"
                    autoComplete="off"
                    disabled={Boolean(submittedAttempt)}
                    value={userVal}
                    onChange={(e) => handleSelectAnswer(q.id, e.target.value)}
                    placeholder="Type your answer…"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-border bg-card text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </div>
              )}

              {/* Post-Submission Explanation */}
              {submittedAttempt && (
                <div className="pt-2 border-t border-border/60 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    {gradedCorrect ? (
                      <span className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> Correct
                      </span>
                    ) : (
                      <span className="text-rose-700 dark:text-rose-400 inline-flex items-center gap-1">
                        <XCircle className="w-4 h-4" aria-hidden="true" /> Expected: {q.correctAnswer}
                      </span>
                    )}
                  </div>
                  <p className="text-muted-foreground leading-relaxed">{q.explanation}</p>
                </div>
              )}
            </div>
          );
        })}

        {/* Knowledge Gap Summary after Grading */}
        {submittedAttempt && (
          <div className="p-4 rounded-xl border border-border bg-muted/40 space-y-3" role="status">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-foreground">
                Knowledge Gap Summary — {submittedAttempt.scorePercent}%
              </h4>
              <span className="text-xs text-muted-foreground tabular-nums">
                {submittedAttempt.correctCount} of {submittedAttempt.totalQuestions} correct
              </span>
            </div>

            {submittedAttempt.missedTopics.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">
                  Topics to review next:{' '}
                  <strong className="text-rose-700 dark:text-rose-400">
                    {submittedAttempt.missedTopics.join(', ')}
                  </strong>
                </p>
                {(() => {
                  const practicePrompt = `Create a focused flashcard deck and explain these weak quiz topics: ${submittedAttempt.missedTopics.join(', ')}`;
                  return (
                    <Link
                      href={`/chat?prompt=${encodeURIComponent(practicePrompt)}`}
                      onClick={(e) => {
                        if (onPracticeWeakTopics) {
                          e.preventDefault();
                          onPracticeWeakTopics(practicePrompt);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline cursor-pointer"
                    >
                      Practice Weak Topics in Chat <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  );
                })()}
              </div>
            ) : (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                Every topic passed. Great mastery across this assessment.
              </p>
            )}
          </div>
        )}

        {/* Submit / Retake Controls */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          {submittedAttempt ? (
            <button
              type="button"
              onClick={handleRetake}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:bg-primary/90 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" /> Retake Quiz
            </button>
          ) : (
            <button
              type="submit"
              disabled={answeredCount === 0}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              Submit Quiz
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
