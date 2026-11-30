import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { InteractiveQuiz } from '../InteractiveQuiz';
import type { QuizResult } from '@/lib/study-tools';

const mockQuiz: QuizResult = {
  quizId: 'quiz-test-1',
  subject: 'Computer Networks',
  quizTitle: 'Transport Layer Assessment',
  totalQuestions: 2,
  createdAt: '2026-11-30T12:00:00.000Z',
  questions: [
    {
      id: 'q1',
      type: 'multiple-choice',
      question: 'Which protocol provides reliable, ordered delivery over IP?',
      options: ['UDP', 'TCP', 'ICMP', 'ARP'],
      correctAnswer: 'TCP',
      explanation: 'TCP establishes connections and retransmits lost packets.',
      topic: 'TCP Reliability',
      pageReference: 12,
      difficulty: 'easy',
    },
    {
      id: 'q2',
      type: 'fill-in-the-blank',
      question: 'A TCP connection starts with a ___-way handshake.',
      correctAnswer: 'three',
      explanation: 'SYN, SYN-ACK, and ACK form the three-way handshake.',
      topic: 'TCP Handshake',
      difficulty: 'medium',
    },
  ],
};

describe('InteractiveQuiz Component (Dynamic Quiz Engine)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders MCQ and fill-in-the-blank questions, grades submission, and reports weak topics', async () => {
    const user = userEvent.setup();
    const handleComplete = vi.fn();

    render(<InteractiveQuiz data={mockQuiz} onComplete={handleComplete} />);

    // Accessible quiz heading & disabled submit until answered
    expect(screen.getByText('Transport Layer Assessment')).toBeInTheDocument();
    const submitButton = screen.getByRole('button', { name: 'Submit Quiz' });
    expect(submitButton).toBeDisabled();

    // Answer Q1 correctly via accessible radio option
    await user.click(screen.getByRole('radio', { name: 'TCP' }));
    // Answer Q2 incorrectly to verify knowledge gap summary
    const blankInput = screen.getByRole('textbox', {
      name: /A TCP connection starts with a ___-way handshake\./i,
    });
    await user.type(blankInput, 'two');

    expect(submitButton).toBeEnabled();
    await user.click(submitButton);

    expect(handleComplete).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Score: 1\/2 \(50%\)/i)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/TCP Handshake/i);
    expect(screen.getByRole('link', { name: /practice weak topics in chat/i })).toBeInTheDocument();

    // Retake resets quiz state
    await user.click(screen.getByRole('button', { name: /retake quiz/i }));
    expect(screen.getByRole('button', { name: 'Submit Quiz' })).toBeDisabled();
  });

  it('calls onPracticeWeakTopics with weak topic prompt when inside split workspace', async () => {
    const user = userEvent.setup();
    const onPractice = vi.fn();

    render(<InteractiveQuiz data={mockQuiz} onPracticeWeakTopics={onPractice} />);

    await user.click(screen.getByRole('radio', { name: 'UDP' }));
    await user.click(screen.getByRole('button', { name: 'Submit Quiz' }));

    await user.click(screen.getByRole('link', { name: /practice weak topics in chat/i }));
    expect(onPractice).toHaveBeenCalledTimes(1);
    expect(onPractice.mock.calls[0][0]).toContain('TCP Reliability');
  });
});
