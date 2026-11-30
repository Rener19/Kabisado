'use client';

import React, { useState } from 'react';
import { Layers, Target, Play, Sparkles, Trash2, Clock, History } from 'lucide-react';
import { InteractiveStudyDeck } from './tools/InteractiveStudyDeck';
import { InteractiveQuiz } from './tools/InteractiveQuiz';
import { isCardDue } from '@/lib/sm2';
import {
  deleteDeck,
  deleteQuizAttempt,
  getQuizAttempts,
  getSavedDecks,
  saveDeck,
  type SavedQuizAttempt,
  type SavedStudyDeck,
} from '@/lib/study-store';
import type { QuizResult, StudyDeckResult } from '@/lib/study-tools';

export const SAMPLE_DECK: StudyDeckResult = {
  deckId: 'sample-ds-review',
  subject: 'Computer Science',
  deckTitle: 'Data Structures Quick Review',
  totalCards: 4,
  difficultySummary: { easy: 2, medium: 2, hard: 0 },
  estimatedReviewMinutes: 6,
  createdAt: 'Built-in Sample',
  cards: [
    {
      id: 'sample-card-1',
      term: 'Hash Table Lookup',
      definition: 'A key-value data structure using a hash function to compute bucket indices.',
      mnemonic: 'Think of a library call number pointing directly to a shelf.',
      practiceQuestion: 'What is the average time complexity for lookup in a well-sized hash table?',
      answer: 'O(1) constant time on average (O(n) worst-case under heavy collisions).',
      difficulty: 'easy',
    },
    {
      id: 'sample-card-2',
      term: 'Binary Search Tree Invariant',
      definition: 'Every node in the left subtree is smaller than the root, and every node in the right subtree is larger.',
      mnemonic: 'Left is Lesser, Right is Greater.',
      practiceQuestion: 'What traversal order visits BST keys in ascending sorted sequence?',
      answer: 'In-order traversal (Left → Root → Right).',
      difficulty: 'easy',
    },
    {
      id: 'sample-card-3',
      term: 'Breadth-First Search (BFS)',
      definition: 'Explores a graph level by level using a FIFO queue, guaranteeing shortest paths in unweighted graphs.',
      mnemonic: 'BFS = Breadth = ripples in a pond using a Queue.',
      practiceQuestion: 'Which auxiliary data structure powers iterative Breadth-First Search?',
      answer: 'A FIFO Queue.',
      difficulty: 'medium',
    },
    {
      id: 'sample-card-4',
      term: 'Amortized Dynamic Array Append',
      definition: 'Doubling capacity upon overflow spreads occasional O(n) copies across n pushes.',
      mnemonic: 'Double the room size, pay O(1) rent on average.',
      practiceQuestion: 'What is the amortized time complexity of pushing an item onto a resizing dynamic array?',
      answer: 'O(1) amortized time.',
      difficulty: 'medium',
    },
  ],
};

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export interface StudySidePanelProps {
  activeTab: 'flashcards' | 'quizzes';
  onTabChange: (tab: 'flashcards' | 'quizzes') => void;
  activeDeck: StudyDeckResult | null;
  onSelectDeck: (deck: StudyDeckResult | null) => void;
  activeQuiz: QuizResult | null;
  onSelectQuiz: (quiz: QuizResult | null) => void;
  onPracticeWeakTopics: (prompt: string) => void;
  onRequestGenerate: (prompt: string) => void;
}

export function StudySidePanel({
  activeTab,
  onTabChange,
  activeDeck,
  onSelectDeck,
  activeQuiz,
  onSelectQuiz,
  onPracticeWeakTopics,
  onRequestGenerate,
}: StudySidePanelProps) {
  const [savedDecks, setSavedDecks] = useState<SavedStudyDeck[]>(() => getSavedDecks());
  const [attempts, setAttempts] = useState<SavedQuizAttempt[]>(() => getQuizAttempts());
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteAttemptId, setConfirmDeleteAttemptId] = useState<string | null>(null);

  const refreshDecks = () => setSavedDecks(getSavedDecks());
  const refreshAttempts = () => setAttempts(getQuizAttempts());

  const displayedDecks = (() => {
    if (!activeDeck) return savedDecks;
    const exists = savedDecks.some((d) => d.deckId === activeDeck.deckId);
    if (exists) return savedDecks;
    return [
      { ...activeDeck, sm2ByCardId: {} } as SavedStudyDeck,
      ...savedDecks,
    ];
  })();

  const handleLoadSampleDeck = () => {
    const saved = saveDeck(SAMPLE_DECK);
    refreshDecks();
    onSelectDeck(saved);
  };

  const handleDeleteDeck = (deckId: string) => {
    deleteDeck(deckId);
    if (activeDeck?.deckId === deckId) {
      onSelectDeck(null);
    }
    setConfirmDeleteId(null);
    refreshDecks();
  };

  const handleDeleteAttempt = (attempt: SavedQuizAttempt) => {
    deleteQuizAttempt(attempt.attemptId);
    if (activeQuiz?.quizId === attempt.quiz.quizId) {
      onSelectQuiz(null);
    }
    setConfirmDeleteAttemptId(null);
    refreshAttempts();
  };

  return (
    <aside
      aria-label="Interactive Study Panel"
      className="flex flex-col h-full border border-border rounded-2xl overflow-hidden bg-background shadow-sm"
    >
      {/* Tab Toggle Header (Only one panel visible at a time) */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-border bg-card flex-shrink-0">
        <div
          role="tablist"
          aria-label="Study tools panel"
          className="grid grid-cols-2 p-1 rounded-xl bg-muted border border-border w-full"
        >
          <button
            type="button"
            role="tab"
            id="tab-flashcards"
            aria-selected={activeTab === 'flashcards'}
            aria-controls="panel-flashcards"
            onClick={() => {
              refreshDecks();
              onTabChange('flashcards');
            }}
            className={`min-h-[38px] flex items-center justify-center gap-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              activeTab === 'flashcards'
                ? 'bg-background text-foreground shadow-sm border border-border/60'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Layers className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>Flashcards</span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-quizzes"
            aria-selected={activeTab === 'quizzes'}
            aria-controls="panel-quizzes"
            onClick={() => {
              refreshAttempts();
              onTabChange('quizzes');
            }}
            className={`min-h-[38px] flex items-center justify-center gap-2 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              activeTab === 'quizzes'
                ? 'bg-background text-foreground shadow-sm border border-border/60'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Target className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>Quizzes</span>
          </button>
        </div>
      </div>

      {/* Scrollable Panel Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 overscroll-y-contain">
        {activeTab === 'flashcards' ? (
          <div
            role="tabpanel"
            id="panel-flashcards"
            aria-labelledby="tab-flashcards"
            className="space-y-4"
          >
            {activeDeck ? (
              <InteractiveStudyDeck key={activeDeck.deckId} data={activeDeck} />
            ) : (
              <div className="p-6 rounded-2xl border border-border bg-card/60 text-center space-y-4">
                <div className="w-12 h-12 mx-auto rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
                  <Layers className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-bold text-foreground">
                    Flashcards Appear Here
                  </h3>
                  <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
                    Ask the chat on the left to generate a flashcard deck from your notes or PDF, or try the built-in sample deck now.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      onRequestGenerate('Create a 5-card flashcard deck from the key concepts in my study material.')
                    }
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" /> Generate in Chat
                  </button>
                  <button
                    type="button"
                    onClick={handleLoadSampleDeck}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-card text-foreground text-xs font-semibold hover:bg-muted transition-colors cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 text-primary" aria-hidden="true" /> Load Sample Deck
                  </button>
                </div>
              </div>
            )}

            {/* Saved Decks List */}
            {displayedDecks.length > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-border/60">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Saved Decks ({displayedDecks.length})
                  </h4>
                  <button
                    type="button"
                    onClick={handleLoadSampleDeck}
                    className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                  >
                    + Sample Deck
                  </button>
                </div>

                <div className="space-y-2">
                  {displayedDecks.map((deck) => {
                    const dueCount = (deck.cards || []).filter((c) =>
                      isCardDue(deck.sm2ByCardId?.[c.id])
                    ).length;
                    const isSelected = activeDeck?.deckId === deck.deckId;

                    return (
                      <div
                        key={deck.deckId}
                        className={`p-3 rounded-xl border bg-card flex items-center justify-between gap-2 ${
                          isSelected ? 'border-primary ring-1 ring-primary/30' : 'border-border'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectDeck(deck)}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div className="text-xs font-bold text-foreground truncate">
                            {deck.deckTitle}
                          </div>
                          <div className="text-[11px] text-muted-foreground flex items-center gap-2 tabular-nums">
                            <span>{deck.subject}</span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" aria-hidden="true" /> {dueCount}/{deck.cards.length} due
                            </span>
                          </div>
                        </button>

                        {confirmDeleteId === deck.deckId ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteDeck(deck.deckId)}
                              className="px-2 py-1 rounded bg-destructive text-destructive-foreground text-[11px] font-semibold cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(deck.deckId)}
                            aria-label={`Delete ${deck.deckTitle}`}
                            className="p-2 rounded-lg text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-muted transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div
            role="tabpanel"
            id="panel-quizzes"
            aria-labelledby="tab-quizzes"
            className="space-y-4"
          >
            {activeQuiz ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">
                    Active Quiz Assessment
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onRequestGenerate('Create a 5-question practice quiz mixing multiple-choice and fill-in-the-blank from my study material.')
                    }
                    className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer flex-shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" /> New AI Quiz
                  </button>
                </div>

                <InteractiveQuiz
                  key={activeQuiz.quizId}
                  data={activeQuiz}
                  onPracticeWeakTopics={onPracticeWeakTopics}
                  onComplete={() => refreshAttempts()}
                />
              </>
            ) : (
              <div className="p-6 rounded-2xl border border-border bg-card/60 text-center space-y-4">
                <div className="w-12 h-12 mx-auto rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
                  <Target className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-bold text-foreground">
                    Quizzes Appear Here
                  </h3>
                  <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
                    Ask the chat on the left to create a practice quiz from your notes or uploaded PDF, or retake a past quiz below.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      onRequestGenerate('Create a 5-question practice quiz mixing multiple-choice and fill-in-the-blank from my study material.')
                    }
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" /> Generate Quiz in Chat
                  </button>
                </div>
              </div>
            )}

            {/* Recent Quiz History */}
            {attempts.length > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-border/60">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <History className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                  <span>Recent Quiz Attempts ({attempts.length})</span>
                </div>

                <div className="space-y-2">
                  {attempts.slice(0, 10).map((attempt) => {
                    const formattedDate = (() => {
                      const ms = Date.parse(attempt.completedAt);
                      return Number.isNaN(ms)
                        ? attempt.completedAt
                        : dateTimeFormatter.format(new Date(ms));
                    })();

                    return (
                      <div
                        key={attempt.attemptId}
                        className="p-3 rounded-xl border border-border bg-card flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-foreground truncate">
                            {attempt.quiz.quizTitle}
                          </div>
                          <div className="text-[11px] text-muted-foreground tabular-nums">
                            {formattedDate}
                            {attempt.missedTopics.length > 0
                              ? ` • Weak: ${attempt.missedTopics.slice(0, 2).join(', ')}`
                              : ''}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-primary/10 text-primary tabular-nums">
                            {attempt.scorePercent}%
                          </span>
                          <button
                            type="button"
                            onClick={() => onSelectQuiz(attempt.quiz)}
                            className="px-2.5 py-1 rounded-lg border border-border bg-muted/40 hover:bg-muted text-[11px] font-semibold text-foreground cursor-pointer"
                          >
                            Retake
                          </button>

                          {confirmDeleteAttemptId === attempt.attemptId ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDeleteAttempt(attempt)}
                                className="px-2 py-1 rounded bg-destructive text-destructive-foreground text-[11px] font-semibold cursor-pointer"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteAttemptId(null)}
                                className="px-2 py-1 rounded text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAttemptId(attempt.attemptId)}
                              aria-label={`Delete ${attempt.quiz.quizTitle}`}
                              className="p-2 rounded-lg text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 hover:bg-muted transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
