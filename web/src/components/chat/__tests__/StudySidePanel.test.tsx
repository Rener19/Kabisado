import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StudySidePanel } from '../StudySidePanel';
import { saveQuizAttempt } from '@/lib/study-store';
import type { QuizResult } from '@/lib/study-tools';

const sampleStoredQuiz: QuizResult = {
  quizId: 'quiz-stored-1',
  subject: 'Human-Computer Interaction',
  quizTitle: 'Chapter 9 Usability Quiz',
  totalQuestions: 1,
  createdAt: 'Just now',
  questions: [
    {
      id: 'q1',
      type: 'multiple-choice',
      question: 'Which principle communicates how a control works?',
      options: ['Affordance', 'Latency', 'Caching', 'Fragmentation'],
      correctAnswer: 'Affordance',
      explanation: 'Affordance shows how an object can be used.',
      topic: 'Design Principles',
      difficulty: 'easy',
    },
  ],
};

describe('StudySidePanel Component', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('handles Flashcards empty state, loading the sample deck, and deleting saved decks', async () => {
    const user = userEvent.setup();
    const onTabChange = vi.fn();
    const onSelectDeck = vi.fn();
    const onSelectQuiz = vi.fn();
    const onPracticeWeakTopics = vi.fn();
    const onRequestGenerate = vi.fn();

    render(
      <StudySidePanel
        activeTab="flashcards"
        onTabChange={onTabChange}
        activeDeck={null}
        onSelectDeck={onSelectDeck}
        activeQuiz={null}
        onSelectQuiz={onSelectQuiz}
        onPracticeWeakTopics={onPracticeWeakTopics}
        onRequestGenerate={onRequestGenerate}
      />
    );

    expect(screen.getByText('Flashcards Appear Here')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /generate in chat/i }));
    expect(onRequestGenerate).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /load sample deck/i }));
    expect(onSelectDeck).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Saved Decks (1)')).toBeInTheDocument();
    expect(screen.getByText('Data Structures Quick Review')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /delete data structures quick review/i })
    );
    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(screen.getByText('Data Structures Quick Review')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /delete data structures quick review/i })
    );
    await user.click(screen.getByRole('button', { name: /^delete$/i }));
    expect(screen.queryByText('Data Structures Quick Review')).not.toBeInTheDocument();
  });

  it('handles Quizzes empty state, saved attempts retake, and deleting past attempts', async () => {
    const user = userEvent.setup();
    saveQuizAttempt({
      attemptId: 'attempt-test-1',
      quiz: sampleStoredQuiz,
      correctCount: 0,
      totalQuestions: 1,
      scorePercent: 0,
      missedTopics: ['Design Principles'],
      completedAt: new Date().toISOString(),
    });

    const onTabChange = vi.fn();
    const onSelectDeck = vi.fn();
    const onSelectQuiz = vi.fn();
    const onPracticeWeakTopics = vi.fn();
    const onRequestGenerate = vi.fn();

    render(
      <StudySidePanel
        activeTab="quizzes"
        onTabChange={onTabChange}
        activeDeck={null}
        onSelectDeck={onSelectDeck}
        activeQuiz={null}
        onSelectQuiz={onSelectQuiz}
        onPracticeWeakTopics={onPracticeWeakTopics}
        onRequestGenerate={onRequestGenerate}
      />
    );

    expect(screen.getByText('Quizzes Appear Here')).toBeInTheDocument();
    expect(screen.getByText('Recent Quiz Attempts (1)')).toBeInTheDocument();
    expect(screen.getByText('Chapter 9 Usability Quiz')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /generate quiz in chat/i }));
    expect(onRequestGenerate).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /retake/i }));
    expect(onSelectQuiz).toHaveBeenCalledWith(sampleStoredQuiz);

    await user.click(
      screen.getByRole('button', { name: /delete chapter 9 usability quiz/i })
    );
    await user.click(screen.getByRole('button', { name: /^delete$/i }));
    expect(screen.queryByText('Chapter 9 Usability Quiz')).not.toBeInTheDocument();
  });
});
