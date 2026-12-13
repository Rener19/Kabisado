import { describe, expect, it } from 'vitest';
import { generateQuizSchema, studyTools, type QuizResult } from '../study-tools';

describe('studyTools schema normalization', () => {
  it('accepts variant True/False type strings and aligns option casing', async () => {
    const rawInput = {
      subject: 'HCI',
      quizTitle: 'HCI Fundamentals',
      questions: [
        {
          type: 'multiple-choice(True/False)',
          question: 'True or False: Computers have free will.',
          options: ['True', 'False'],
          correctAnswer: 'false',
          explanation: 'Computers only execute programmed instructions.',
          topic: 'Computer Traits',
          pageReference: 4,
          difficulty: 'easy',
        },
      ],
    };

    const parsed = generateQuizSchema.safeParse(rawInput);
    expect(parsed.success).toBe(true);
    if (!parsed.success || !studyTools.generateQuiz.execute) return;

    const result = (await studyTools.generateQuiz.execute(parsed.data, {
      toolCallId: 'tc-1',
      messages: [],
      context: {},
    })) as QuizResult;

    expect(result.questions[0].type).toBe('multiple-choice');
    expect(result.questions[0].options).toEqual(['True', 'False']);
    expect(result.questions[0].correctAnswer).toBe('False');
    expect(result.questions[0].pageReference).toBe(4);
  });

  it('handles null options, non-positive pageReference, and missing optional fields cleanly', async () => {
    const rawInput = {
      subject: 'HCI',
      quizTitle: 'Chapter Review',
      questions: [
        {
          type: 'fill-in-the-blank',
          question: 'HCI stands for ___.',
          options: null,
          correctAnswer: 'Human Computer Interaction',
          explanation: null,
          topic: null,
          pageReference: 0,
          difficulty: null,
        },
        {
          type: 'multiple-choice',
          question: 'Which principle communicates how to use a control?',
          correctAnswer: 'Affordance',
          explanation: 'Affordance signals possible interactions.',
          topic: 'Design Principles',
          pageReference: 86.2,
        },
      ],
    };

    const parsed = generateQuizSchema.safeParse(rawInput);
    expect(parsed.success).toBe(true);
    if (!parsed.success || !studyTools.generateQuiz.execute) return;

    const result = (await studyTools.generateQuiz.execute(parsed.data, {
      toolCallId: 'tc-2',
      messages: [],
      context: {},
    })) as QuizResult;

    expect(result.questions[0].type).toBe('fill-in-the-blank');
    expect(result.questions[0].options).toBeUndefined();
    expect(result.questions[0].pageReference).toBeUndefined();
    expect(result.questions[0].topic).toBe('HCI');
    expect(result.questions[0].difficulty).toBe('medium');

    // MCQ without options safely degrades to fill-in-the-blank so the UI renders an answer input
    expect(result.questions[1].type).toBe('fill-in-the-blank');
    expect(result.questions[1].pageReference).toBe(86);
  });
});
