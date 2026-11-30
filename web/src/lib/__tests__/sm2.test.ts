import { describe, it, expect } from 'vitest';
import {
  calculateSM2,
  DEFAULT_SM2_STATE,
  formatInterval,
  isCardDue,
} from '../sm2';

describe('SM-2 Spaced Repetition Algorithm', () => {
  const baseDate = new Date('2026-11-30T12:00:00.000Z');

  it('schedules 1d then 6d then ease-scaled intervals for consecutive Good reviews', () => {
    const first = calculateSM2(DEFAULT_SM2_STATE, 4, baseDate);
    expect(first.repetitions).toBe(1);
    expect(first.interval).toBe(1);
    expect(first.easeFactor).toBe(2.5);

    const second = calculateSM2(first, 4, baseDate);
    expect(second.repetitions).toBe(2);
    expect(second.interval).toBe(6);

    const third = calculateSM2(second, 4, baseDate);
    expect(third.repetitions).toBe(3);
    expect(third.interval).toBe(15);
  });

  it('resets repetition streak and interval to 1 day when rating Again (0)', () => {
    const progressed = {
      repetitions: 3,
      interval: 15,
      easeFactor: 2.5,
      nextReviewDate: baseDate.toISOString(),
    };

    const reset = calculateSM2(progressed, 0, baseDate);
    expect(reset.repetitions).toBe(0);
    expect(reset.interval).toBe(1);
    expect(reset.easeFactor).toBeLessThan(2.5);
    expect(reset.easeFactor).toBeGreaterThanOrEqual(1.3);
  });

  it('never drops ease factor below 1.3 floor after repeated failures', () => {
    let state = { ...DEFAULT_SM2_STATE, easeFactor: 1.4 };
    for (let i = 0; i < 6; i += 1) {
      state = calculateSM2(state, 0, baseDate);
    }
    expect(state.easeFactor).toBe(1.3);
  });

  it('increases ease factor on Easy (5) rating and detects due dates cleanly', () => {
    const easy = calculateSM2(DEFAULT_SM2_STATE, 5, baseDate);
    expect(easy.easeFactor).toBe(2.6);
    expect(isCardDue(easy, baseDate)).toBe(false);

    const twoDaysLater = new Date(baseDate.getTime() + 2 * 24 * 60 * 60 * 1000);
    expect(isCardDue(easy, twoDaysLater)).toBe(true);
    expect(isCardDue(undefined, baseDate)).toBe(true);
    expect(formatInterval(0)).toBe('Due now');
    expect(formatInterval(1)).toBe('1d');
    expect(formatInterval(6)).toBe('6d');
  });
});
