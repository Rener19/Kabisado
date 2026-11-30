/**
 * SM-2 Spaced Repetition Algorithm
 * Schedules active-recall flashcard review intervals based on user recall quality.
 */

export type RecallQuality = 0 | 3 | 4 | 5;

export interface SM2State {
  repetitions: number;
  interval: number; // days
  easeFactor: number;
  nextReviewDate: string; // ISO date string
  lastQuality?: RecallQuality;
}

export const DEFAULT_SM2_STATE: SM2State = {
  repetitions: 0,
  interval: 0,
  easeFactor: 2.5,
  nextReviewDate: new Date(0).toISOString(),
};

/**
 * Computes the next SM-2 scheduling state from the previous state and recall quality:
 * - 0 (Again): Reset repetition streak, review again in 1 day.
 * - 3 (Hard): Keep progression conservative.
 * - 4 (Good): Standard SM-2 advancement (1d -> 6d -> interval * easeFactor).
 * - 5 (Easy): Boosts ease factor for longer retention intervals.
 */
export function calculateSM2(
  prev: SM2State,
  quality: RecallQuality,
  now: Date = new Date()
): SM2State {
  const prevReps = Math.max(0, prev.repetitions || 0);
  const prevInterval = Math.max(0, prev.interval || 0);
  const prevEase = prev.easeFactor || 2.5;

  let repetitions: number;
  let interval: number;

  if (quality < 3) {
    repetitions = 0;
    interval = 1;
  } else {
    if (prevReps === 0) {
      interval = 1;
    } else if (prevReps === 1) {
      interval = 6;
    } else {
      interval = Math.max(1, Math.round(prevInterval * prevEase));
    }
    repetitions = prevReps + 1;
  }

  const rawEase = prevEase + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  const easeFactor = Math.max(1.3, Number(rawEase.toFixed(2)));

  const nextDate = new Date(now.getTime() + interval * 24 * 60 * 60 * 1000);

  return {
    repetitions,
    interval,
    easeFactor,
    nextReviewDate: nextDate.toISOString(),
    lastQuality: quality,
  };
}

/**
 * Returns true if the card has never been reviewed or its nextReviewDate is <= now.
 */
export function isCardDue(state?: SM2State, now: Date = new Date()): boolean {
  if (!state || !state.nextReviewDate) return true;
  const dueTime = Date.parse(state.nextReviewDate);
  if (Number.isNaN(dueTime)) return true;
  return dueTime <= now.getTime();
}

/**
 * Formats an interval in days into a compact human-readable label.
 */
export function formatInterval(days: number): string {
  if (!days || days <= 0) return 'Due now';
  if (days === 1) return '1d';
  if (days < 30) return `${days}d`;
  const months = Math.round(days / 30);
  return `${months}mo`;
}
