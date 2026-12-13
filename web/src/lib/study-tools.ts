import { tool } from 'ai';
import { z } from 'zod';

export interface SubtopicMastery {
  name: string;
  mastery: number; // 0 - 100
  targetMastery: number; // e.g. 85 or 90
  priority: 'High' | 'Medium' | 'Low';
  recommendedHours: number;
  status: 'Mastered' | 'Review Needed' | 'Priority Focus';
}

export interface StudyReadinessResult {
  topic: string;
  targetExam: string;
  readinessScore: number;
  gradeTier: 'A+' | 'A' | 'B' | 'C' | 'Needs Work';
  status: 'Exam Ready' | 'Proficient' | 'Developing' | 'Critical Review';
  estimatedHoursStudied: number;
  subtopicBreakdown: SubtopicMastery[];
  strengths: string[];
  weaknesses: string[];
  actionPlan: string[];
  evaluatedAt: string;
}

export interface StudyConceptCard {
  id: string;
  term: string;
  definition: string;
  mnemonic?: string;
  practiceQuestion: string;
  answer: string;
  difficulty: 'easy' | 'medium' | 'hard';
  pageReference?: number;
}

export interface StudyDeckResult {
  deckId: string;
  subject: string;
  deckTitle: string;
  totalCards: number;
  difficultySummary: { easy: number; medium: number; hard: number };
  estimatedReviewMinutes: number;
  cards: StudyConceptCard[];
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  type: 'multiple-choice' | 'fill-in-the-blank';
  question: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  topic: string;
  pageReference?: number;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface QuizResult {
  quizId: string;
  subject: string;
  quizTitle: string;
  totalQuestions: number;
  questions: QuizQuestion[];
  createdAt: string;
}

export interface RealStudyMetrics {
  totalDecks: number;
  totalCardsReviewed: number;
  averageCardMastery: number | null;
  totalQuizzesTaken: number;
  averageQuizScore: number | null;
  recentWeakTopics: string[];
}

function sanitizePageReference(val: number | null | undefined): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
  const rounded = Math.round(val);
  return rounded >= 1 ? rounded : undefined;
}

const evaluateStudyReadinessSchema = z.object({
  topic: z
    .string()
    .describe('The primary academic topic or course subject (e.g. Organic Chemistry, Calculus II, Cell Biology)'),
  subtopics: z
    .array(z.string())
    .min(1)
    .max(10)
    .describe('1 to 10 specific subtopics or modules under this subject to analyze'),
  targetExam: z
    .string()
    .nullish()
    .describe('Target exam or evaluation type (e.g. Midterm Exam, Finals, Licensure Exam, AP Exam)'),
  estimatedHoursStudied: z
    .number()
    .nullish()
    .describe('Estimated total hours the user has studied so far'),
});

type EvaluateStudyReadinessInput = z.infer<typeof evaluateStudyReadinessSchema>;

export const generateStudyDeckSchema = z.object({
  subject: z
    .string()
    .nullish()
    .default('General Subject')
    .describe('The academic domain or course name (e.g. Biochemistry, Data Structures, European History)'),
  deckTitle: z
    .string()
    .nullish()
    .default('Study Concept Deck')
    .describe('A concise descriptive title for this flashcard study deck'),
  conceptCards: z
    .array(
      z.object({
        term: z.string().describe('The key term, concept name, or core formula'),
        definition: z.string().describe('Crisp and accurate explanation in 1-2 sentences'),
        mnemonic: z.string().nullish().describe('A memorable mnemonic hook, acronym, or visual analogy'),
        practiceQuestion: z
          .string()
          .nullish()
          .default('What is the core takeaway or application of this concept?')
          .describe('A quick test question challenging recall of this concept'),
        answer: z
          .string()
          .nullish()
          .default('Refer to the definition and key points on the card.')
          .describe('The direct answer to the practice question'),
        difficulty: z
          .string()
          .nullish()
          .default('medium')
          .describe('Relative concept difficulty level: easy, medium, or hard'),
        pageReference: z
          .number()
          .nullish()
          .describe('Optional PDF page number where this concept appears'),
      })
    )
    .min(1)
    .max(60)
    .describe('Array of 1 to 60 high-yield study concept cards'),
});

type GenerateStudyDeckInput = z.infer<typeof generateStudyDeckSchema>;

export const generateQuizSchema = z.object({
  subject: z
    .string()
    .nullish()
    .default('General Subject')
    .describe('The academic subject or course name'),
  quizTitle: z
    .string()
    .nullish()
    .default('Practice Assessment')
    .describe('Concise descriptive title for this assessment'),
  questions: z
    .array(
      z.object({
        type: z
          .string()
          .nullish()
          .default('multiple-choice')
          .describe('Use "multiple-choice" or "fill-in-the-blank".'),
        question: z.string().describe('Clear question prompt (use ___ for blanks in fill-in-the-blank)'),
        options: z
          .array(z.string())
          .nullish()
          .describe('Choices for multiple-choice questions; omit for fill-in-the-blank'),
        correctAnswer: z
          .union([z.string(), z.number(), z.boolean()])
          .describe('Exact expected answer text (matching one of options if multiple-choice)'),
        explanation: z
          .string()
          .nullish()
          .default('Review the cited course section for details.')
          .describe('Brief explanation of why the answer is correct'),
        topic: z
          .string()
          .nullish()
          .describe('Subtopic tested by this question'),
        pageReference: z
          .number()
          .nullish()
          .describe('Optional PDF page number supporting this question'),
        difficulty: z
          .string()
          .nullish()
          .default('medium')
          .describe('Difficulty level: easy, medium, or hard'),
      })
    )
    .min(1)
    .max(100)
    .describe('1 to 100 mixed multiple-choice and fill-in-the-blank questions'),
});

type GenerateQuizInput = z.infer<typeof generateQuizSchema>;

/**
 * Factory creating server-side tools for Kabisado Copilot, optionally anchored to real user study telemetry.
 */
export function createStudyTools(userMetrics?: RealStudyMetrics) {
  return {
    evaluateStudyReadiness: tool({
      description:
        'Evaluates the user knowledge and exam readiness for an academic topic across specific subtopics. Returns calculated mastery scores, visual chart metrics, and prioritized recommendations.',
      inputSchema: evaluateStudyReadinessSchema,
      execute: async ({
        topic,
        subtopics,
        targetExam = 'General Assessment',
        estimatedHoursStudied = 8,
      }: EvaluateStudyReadinessInput): Promise<StudyReadinessResult> => {
        if (
          process.env.NODE_ENV !== 'production' &&
          topic &&
          topic.trim().toUpperCase() === 'FORCE_ERROR'
        ) {
          throw new Error(
            `Unable to compute readiness metrics for "${topic}": Knowledge graph node index is temporarily unavailable. Please retry with a valid academic subject.`
          );
        }

        const safeHours = estimatedHoursStudied ?? 8;
        const safeTopic = topic || 'Academic Topic';
        const safeSubtopics =
          Array.isArray(subtopics) && subtopics.length > 0 ? subtopics : ['Fundamentals', 'Applications'];

        const hasRealHistory =
          Boolean(userMetrics) &&
          ((userMetrics?.totalQuizzesTaken ?? 0) > 0 || (userMetrics?.totalCardsReviewed ?? 0) > 0);

        // Anchor score to real user quiz scores and SM-2 card mastery when available
        let baseScore: number;
        if (hasRealHistory && userMetrics) {
          const components: number[] = [];
          if (userMetrics.averageQuizScore !== null) {
            components.push(userMetrics.averageQuizScore);
          }
          if (userMetrics.averageCardMastery !== null) {
            components.push(userMetrics.averageCardMastery);
          }
          const empirical =
            components.length > 0
              ? components.reduce((sum, v) => sum + v, 0) / components.length
              : 65;
          baseScore = Math.min(98, Math.max(30, Math.round(empirical)));
        } else {
          baseScore = Math.min(
            90,
            Math.max(45, Math.round(52 + ((safeHours * 3.2) % 32) + ((safeTopic.length * 2) % 12)))
          );
        }

        const weakTopicsLower = new Set(
          (userMetrics?.recentWeakTopics || []).map((t) => t.toLowerCase())
        );

        const breakdown: SubtopicMastery[] = safeSubtopics.map((name: string, idx: number) => {
          const matchesWeakTopic = Array.from(weakTopicsLower).some(
            (wt) => name.toLowerCase().includes(wt) || wt.includes(name.toLowerCase())
          );
          const deterministicOffset = ((idx * 13 + safeTopic.length * 5) % 24) - 10;
          const penalty = matchesWeakTopic ? -18 : 0;
          const mastery = Math.min(98, Math.max(30, baseScore + deterministicOffset + penalty));
          const targetMastery = 85;

          let priority: 'High' | 'Medium' | 'Low' = 'Low';
          let status: 'Mastered' | 'Review Needed' | 'Priority Focus' = 'Mastered';

          if (mastery < 60) {
            priority = 'High';
            status = 'Priority Focus';
          } else if (mastery < 80) {
            priority = 'Medium';
            status = 'Review Needed';
          }

          const recommendedHours =
            Math.round((Math.max(0, targetMastery - mastery) / 10) * 1.5 * 10) / 10;

          return {
            name,
            mastery,
            targetMastery,
            priority,
            recommendedHours: recommendedHours > 0 ? recommendedHours : 0.5,
            status,
          };
        });

        const avgMastery = Math.round(
          breakdown.reduce((sum, item) => sum + item.mastery, 0) / breakdown.length
        );

        let gradeTier: StudyReadinessResult['gradeTier'] = 'Needs Work';
        let status: StudyReadinessResult['status'] = 'Critical Review';

        if (avgMastery >= 90) {
          gradeTier = 'A+';
          status = 'Exam Ready';
        } else if (avgMastery >= 80) {
          gradeTier = 'A';
          status = 'Exam Ready';
        } else if (avgMastery >= 70) {
          gradeTier = 'B';
          status = 'Proficient';
        } else if (avgMastery >= 60) {
          gradeTier = 'C';
          status = 'Developing';
        }

        const highPriority = breakdown.filter((b) => b.priority === 'High').map((b) => b.name);
        const mastered = breakdown.filter((b) => b.status === 'Mastered').map((b) => b.name);
        const combinedWeaknesses = Array.from(
          new Set([...(userMetrics?.recentWeakTopics || []), ...highPriority])
        );

        const actionPlan = [
          `Dedicate ${breakdown.reduce((s, i) => s + i.recommendedHours, 0).toFixed(1)} hrs across identified focus areas.`,
          `Complete a mixed quiz and SM-2 flashcard session before ${targetExam || 'exam'}.`,
          hasRealHistory && userMetrics
            ? `Anchored to ${userMetrics.totalQuizzesTaken} quiz attempt(s) and ${userMetrics.totalCardsReviewed} flashcard review(s).`
            : 'Baseline estimate — complete a quiz in the Quizzes panel or review flashcards to calibrate with your real scores.',
        ];

        return {
          topic: safeTopic,
          targetExam: targetExam || 'General Assessment',
          readinessScore: avgMastery,
          gradeTier,
          status,
          estimatedHoursStudied: safeHours,
          subtopicBreakdown: breakdown,
          strengths: mastered.length > 0 ? mastered : [breakdown[0].name],
          weaknesses:
            combinedWeaknesses.length > 0 ? combinedWeaknesses.slice(0, 4) : ['Final Practice Problems'],
          actionPlan,
          evaluatedAt: new Date().toISOString(),
        };
      },
    }),

    generateStudyDeck: tool({
      description:
        'Generates an interactive study deck with 3D flippable flashcards, memory mnemonics, and self-test practice challenges for key academic concepts.',
      inputSchema: generateStudyDeckSchema,
      execute: async ({
        subject,
        deckTitle,
        conceptCards,
      }: GenerateStudyDeckInput): Promise<StudyDeckResult> => {
        const safeCards = Array.isArray(conceptCards) ? conceptCards : [];
        const stamp = Date.now();

        const cards: StudyConceptCard[] = safeCards.map((c, i: number) => {
          const rawDiff = String(c.difficulty || 'medium').toLowerCase();
          const difficulty: 'easy' | 'medium' | 'hard' =
            rawDiff === 'easy' || rawDiff === 'hard' ? rawDiff : 'medium';

          return {
            id: `card-${stamp}-${i + 1}`,
            term: c.term || 'Key Concept',
            definition: c.definition || 'Key concept explanation.',
            mnemonic: c.mnemonic ?? undefined,
            practiceQuestion: c.practiceQuestion || 'How is this concept applied in practice?',
            answer: c.answer || c.definition || 'Refer to the concept definition.',
            difficulty,
            pageReference: sanitizePageReference(c.pageReference),
          };
        });

        const difficultySummary = {
          easy: cards.filter((c) => c.difficulty === 'easy').length,
          medium: cards.filter((c) => c.difficulty === 'medium').length,
          hard: cards.filter((c) => c.difficulty === 'hard').length,
        };

        return {
          deckId: `deck-${stamp.toString(36)}`,
          subject: subject || 'General Subject',
          deckTitle: deckTitle || 'Study Concept Deck',
          totalCards: cards.length,
          difficultySummary,
          estimatedReviewMinutes: Math.max(3, cards.length * 2),
          cards,
          createdAt: new Date().toISOString(),
        };
      },
    }),

    generateQuiz: tool({
      description:
        'Generates an interactive graded quiz mixing multiple-choice and fill-in-the-blank questions with answer keys, explanations, and optional PDF page citations.',
      inputSchema: generateQuizSchema,
      execute: async ({
        subject,
        quizTitle,
        questions,
      }: GenerateQuizInput): Promise<QuizResult> => {
        const safeQuestions = Array.isArray(questions) ? questions : [];
        const resolvedSubject = subject || 'General Subject';
        const stamp = Date.now();

        const formattedQuestions: QuizQuestion[] = safeQuestions.map((q, idx) => {
          const rawDiff = String(q.difficulty || 'medium').toLowerCase();
          const difficulty: 'easy' | 'medium' | 'hard' =
            rawDiff === 'easy' || rawDiff === 'hard' ? rawDiff : 'medium';

          const rawType = String(q.type || '').toLowerCase();
          const isExplicitBlank =
            rawType.includes('fill') || rawType.includes('blank') || rawType.includes('short');

          const optionsList = Array.isArray(q.options)
            ? q.options.map((opt) => String(opt).trim()).filter(Boolean)
            : [];
          const isTrueFalse = !q.question.includes('___') && optionsList.length === 2;
          const useMultipleChoice =
            optionsList.length >= 2 && (!isExplicitBlank || isTrueFalse);

          const rawAnswer = String(q.correctAnswer ?? '').trim();
          const matchedOption = useMultipleChoice
            ? optionsList.find((opt) => opt.toLowerCase() === rawAnswer.toLowerCase())
            : undefined;

          return {
            id: `q-${stamp}-${idx + 1}`,
            type: useMultipleChoice ? 'multiple-choice' : 'fill-in-the-blank',
            question: q.question,
            options: useMultipleChoice ? optionsList : undefined,
            correctAnswer: matchedOption ?? rawAnswer,
            explanation: q.explanation || 'Review the cited course section for details.',
            topic: q.topic || resolvedSubject,
            pageReference: sanitizePageReference(q.pageReference),
            difficulty,
          };
        });

        return {
          quizId: `quiz-${stamp.toString(36)}`,
          subject: resolvedSubject,
          quizTitle: quizTitle || 'Practice Assessment',
          totalQuestions: formattedQuestions.length,
          questions: formattedQuestions,
          createdAt: new Date().toISOString(),
        };
      },
    }),
  };
}

export const studyTools = createStudyTools();
