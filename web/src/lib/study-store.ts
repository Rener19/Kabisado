/**
 * Client-Side Study Persistence & Telemetry Store (localStorage)
 * Persists SM-2 flashcard decks, quiz attempts, and active uploaded PDF RAG chunks.
 */

import { calculateSM2, DEFAULT_SM2_STATE, type RecallQuality, type SM2State } from './sm2';
import type { StoredStudyDocument } from './pdf-rag';
import type { QuizResult, RealStudyMetrics, StudyDeckResult } from './study-tools';

export interface SavedStudyDeck extends StudyDeckResult {
  sm2ByCardId: Record<string, SM2State>;
}

export interface SavedQuizAttempt {
  attemptId: string;
  quiz: QuizResult;
  scorePercent: number;
  correctCount: number;
  totalQuestions: number;
  missedTopics: string[];
  completedAt: string;
}

const DECKS_KEY = 'kabisado_decks_v1';
const QUIZZES_KEY = 'kabisado_quizzes_v1';
const ACTIVE_DOC_KEY = 'kabisado_active_doc_v1';

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota exceeded or private-browsing storage failures
  }
}

export function getSavedDecks(): SavedStudyDeck[] {
  const decks = readStorage<SavedStudyDeck[]>(DECKS_KEY, []);
  return Array.isArray(decks) ? decks : [];
}

export function saveDeck(deck: StudyDeckResult): SavedStudyDeck {
  const existing = getSavedDecks();
  const match = existing.find((d) => d.deckId === deck.deckId);
  if (match) return match;

  const sm2ByCardId: Record<string, SM2State> = {};
  for (const card of deck.cards || []) {
    sm2ByCardId[card.id] = { ...DEFAULT_SM2_STATE };
  }

  const saved: SavedStudyDeck = {
    ...deck,
    sm2ByCardId,
  };

  writeStorage(DECKS_KEY, [saved, ...existing].slice(0, 25));
  return saved;
}

export function recordCardReview(
  deckId: string,
  cardId: string,
  quality: RecallQuality
): SavedStudyDeck | null {
  const decks = getSavedDecks();
  const idx = decks.findIndex((d) => d.deckId === deckId);
  if (idx === -1) return null;

  const target = decks[idx];
  const prevState = target.sm2ByCardId?.[cardId] || DEFAULT_SM2_STATE;
  const nextState = calculateSM2(prevState, quality);

  const updated: SavedStudyDeck = {
    ...target,
    sm2ByCardId: {
      ...(target.sm2ByCardId || {}),
      [cardId]: nextState,
    },
  };

  const nextDecks = [...decks];
  nextDecks[idx] = updated;
  writeStorage(DECKS_KEY, nextDecks);
  return updated;
}

export function deleteDeck(deckId: string): void {
  const decks = getSavedDecks();
  writeStorage(
    DECKS_KEY,
    decks.filter((d) => d.deckId !== deckId)
  );
}

export function getQuizAttempts(): SavedQuizAttempt[] {
  const attempts = readStorage<SavedQuizAttempt[]>(QUIZZES_KEY, []);
  return Array.isArray(attempts) ? attempts : [];
}

export function saveQuizAttempt(attempt: SavedQuizAttempt): void {
  const existing = getQuizAttempts();
  writeStorage(QUIZZES_KEY, [attempt, ...existing].slice(0, 30));
}

export function deleteQuizAttempt(attemptId: string): void {
  const existing = getQuizAttempts();
  writeStorage(
    QUIZZES_KEY,
    existing.filter((a) => a.attemptId !== attemptId)
  );
}

export function getActiveDocument(): StoredStudyDocument | null {
  return readStorage<StoredStudyDocument | null>(ACTIVE_DOC_KEY, null);
}

export function saveActiveDocument(doc: StoredStudyDocument): void {
  writeStorage(ACTIVE_DOC_KEY, doc);
}

export function clearActiveDocument(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(ACTIVE_DOC_KEY);
  } catch {
    // Ignore storage failures
  }
}

export function getRealStudyMetrics(): RealStudyMetrics {
  const decks = getSavedDecks();
  const attempts = getQuizAttempts();

  let reviewedCards = 0;
  let rememberedCards = 0;

  for (const deck of decks) {
    for (const card of deck.cards || []) {
      const state = deck.sm2ByCardId?.[card.id];
      if (state && (state.repetitions > 0 || state.lastQuality !== undefined)) {
        reviewedCards += 1;
        if ((state.lastQuality ?? 0) >= 3) {
          rememberedCards += 1;
        }
      }
    }
  }

  const averageCardMastery =
    reviewedCards > 0 ? Math.round((rememberedCards / reviewedCards) * 100) : null;

  const totalQuizzesTaken = attempts.length;
  const averageQuizScore =
    totalQuizzesTaken > 0
      ? Math.round(
          attempts.reduce((sum, a) => sum + (a.scorePercent || 0), 0) / totalQuizzesTaken
        )
      : null;

  const recentWeakTopics = Array.from(
    new Set(attempts.slice(0, 5).flatMap((a) => a.missedTopics || []))
  ).slice(0, 6);

  return {
    totalDecks: decks.length,
    totalCardsReviewed: reviewedCards,
    averageCardMastery,
    totalQuizzesTaken,
    averageQuizScore,
    recentWeakTopics,
  };
}
