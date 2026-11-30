'use client';

import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useChat } from '@ai-sdk/react';
import {
  ArrowDown,
  BarChart3,
  Layers,
  HelpCircle,
  BookOpen,
  GraduationCap,
} from 'lucide-react';
import { DefaultChatTransport, type UIMessage } from 'ai';
import { useSearchParams } from 'next/navigation';
import { ChatMessage } from './ChatMessage';
import { ChatSkeleton } from './ChatSkeleton';
import { ChatInputForm } from './ChatInputForm';
import { ChatErrorBanner } from './ChatErrorBanner';
import { PdfUploader } from './PdfUploader';
import { StudySidePanel } from './StudySidePanel';
import { useAutoScroll } from '@/hooks/use-auto-scroll';
import { motion, AnimatePresence } from 'framer-motion';
import { retrieveRelevantChunks, type StoredStudyDocument } from '@/lib/pdf-rag';
import {
  getCachedStoredDocument,
  loadStoredDocument,
  removeStoredDocument,
  saveStoredDocument,
} from '@/lib/doc-storage';
import { getRealStudyMetrics, getSavedDecks, saveDeck } from '@/lib/study-store';
import type { QuizResult, StudyDeckResult } from '@/lib/study-tools';

const STARTER_PROMPTS = [
  {
    icon: <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />,
    label: 'Exam Evaluation',
    prompt: 'Evaluate my exam readiness for Calculus II (Integration by parts, Taylor series, Partial fractions) for my upcoming Midterm',
  },
  {
    icon: <Layers className="w-3.5 h-3.5" aria-hidden="true" />,
    label: 'Flashcard Deck',
    prompt: 'Make a 5-card flashcard deck for Computer Networking',
  },
  {
    icon: <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />,
    label: 'Practice Quiz',
    prompt: 'Create a practice quiz on Cellular Respiration with 5 questions',
  },
  {
    icon: <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />,
    label: 'Concept Mastery',
    prompt: 'Explain the difference between TCP and UDP with real-world examples',
  },
];

function extractLatestUserQuery(messages: UIMessage[]): string {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  if (!lastUser) return '';
  const raw = lastUser as { parts?: Array<{ type?: string; text?: string }>; content?: unknown };
  if (Array.isArray(raw.parts)) {
    const textPart = raw.parts.find((p) => p.type === 'text' && typeof p.text === 'string');
    if (textPart?.text) return textPart.text;
  }
  return typeof raw.content === 'string' ? raw.content : '';
}

export function ChatInterface() {
  const isMounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const searchParams = useSearchParams();
  const initialPromptParam = searchParams?.get('prompt') || '';
  const initialTabParam = searchParams?.get('tab') === 'quizzes' ? 'quizzes' : 'flashcards';

  const [input, setInput] = useState(initialPromptParam);
  const [isRetrying, setIsRetrying] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [activeTab, setActiveTab] = useState<'flashcards' | 'quizzes'>(initialTabParam);
  const [selectedDeck, setSelectedDeck] = useState<StudyDeckResult | null>(
    () => getSavedDecks()[0] ?? null
  );
  const [selectedQuiz, setSelectedQuiz] = useState<QuizResult | null>(null);
  const [activeDocument, setActiveDocument] = useState<StoredStudyDocument | null>(() =>
    getCachedStoredDocument()
  );

  const inputRef = useRef<HTMLInputElement>(null);
  const hasLoadedHistory = useRef(false);

  const sabotage = searchParams?.get('sabotage');
  const api = sabotage ? `/api/chat?sabotage=${encodeURIComponent(sabotage)}` : '/api/chat';

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api,
        prepareSendMessagesRequest: async ({
          id,
          messages: outgoingMessages,
          body,
          trigger,
          messageId,
        }) => {
          const doc = getCachedStoredDocument() ?? (await loadStoredDocument());
          const latestQuery = extractLatestUserQuery(outgoingMessages);
          const relevantChunks =
            doc && doc.chunks.length > 0
              ? retrieveRelevantChunks(latestQuery, doc.chunks, 16, doc.outline)
              : [];

          return {
            body: {
              ...body,
              id,
              messages: outgoingMessages,
              trigger,
              messageId,
              documentContext: doc
                ? {
                    filename: doc.filename,
                    outline: doc.outline,
                    chunks: relevantChunks,
                  }
                : undefined,
              studyMetrics: getRealStudyMetrics(),
            },
          };
        },
      }),
    [api]
  );

  const { messages, status, error, clearError, regenerate, sendMessage, stop, setMessages } = useChat({
    transport,
    throttle: 50,
    onFinish: ({ message }) => {
      const parts = (message as { parts?: Array<{ type?: string; toolName?: string; state?: string; output?: unknown }> }).parts || [];
      for (const part of parts) {
        const tName =
          part.toolName ||
          (typeof part.type === 'string' && part.type.startsWith('tool-')
            ? part.type.replace('tool-', '')
            : '');
        if (part.state === 'output-available' && part.output) {
          if (tName === 'generateStudyDeck') {
            const deck = part.output as StudyDeckResult;
            saveDeck(deck);
            setSelectedDeck(deck);
            setActiveTab('flashcards');
          } else if (tName === 'generateQuiz') {
            const quiz = part.output as QuizResult;
            setSelectedQuiz(quiz);
            setActiveTab('quizzes');
          }
        }
      }
    },
  });

  const isLoading = status === 'streaming' || status === 'submitted';
  const { containerRef, isAtBottom, handleScroll, scrollToBottom } = useAutoScroll<HTMLDivElement>();

  // Extract the last user message for retry contextualization
  const lastUserMessage = [...messages].reverse().find((m) => m.role === 'user');
  const lastPromptSnippet = (() => {
    if (!lastUserMessage) return 'last request';
    const msgData = lastUserMessage as { parts?: Array<{ type?: string; text?: string }>; content?: string };
    const textPart = msgData.parts?.find((p) => p.type === 'text');
    const raw = textPart?.text || msgData.content || 'last request';
    return raw.length > 30 ? `${raw.slice(0, 30)}…` : raw;
  })();

  // Restore chat history & IndexedDB document on initial mount
  useEffect(() => {
    if (!hasLoadedHistory.current) {
      hasLoadedHistory.current = true;
      try {
        const saved = localStorage.getItem('kabisado_chat_history');
        if (saved) {
          setMessages(JSON.parse(saved));
        }
      } catch {
        // Ignore unavailable or corrupted localStorage
      }
    }

    let cancelled = false;
    loadStoredDocument().then((doc) => {
      if (!cancelled && doc) {
        setActiveDocument(doc);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [setMessages]);

  useEffect(() => {
    if (!isMounted || messages.length === 0) return;
    try {
      localStorage.setItem('kabisado_chat_history', JSON.stringify(messages));
    } catch {
      // Ignore quota exceeded or Safari private mode errors
    }
  }, [messages, isMounted]);

  // Auto-reset Clear Chat confirmation prompt after 4s
  useEffect(() => {
    if (!confirmClear) return;
    const timer = setTimeout(() => setConfirmClear(false), 4000);
    return () => clearTimeout(timer);
  }, [confirmClear]);

  // Handle Retry Micro-Interaction with Debounce
  const handleRetry = async () => {
    if (isLoading || isRetrying) return;
    setIsRetrying(true);
    clearError();

    try {
      if (typeof regenerate === 'function') {
        await regenerate();
      } else if (lastPromptSnippet && lastPromptSnippet !== 'last request') {
        await sendMessage({ text: lastPromptSnippet });
      }
    } catch (e) {
      console.error('Retry failed:', e);
    } finally {
      setIsRetrying(false);
    }
  };

  const handleStarterClick = (promptText: string) => {
    setInput(promptText);
    inputRef.current?.focus();
  };

  const handlePracticeWeakTopics = (promptText: string) => {
    if (error) clearError();
    if (isLoading) {
      setInput(promptText);
      inputRef.current?.focus();
      return;
    }
    sendMessage({ text: promptText });
  };

  const handleOpenInPanel = (tab: 'flashcards' | 'quizzes', data: StudyDeckResult | QuizResult) => {
    if (tab === 'flashcards') {
      const deck = data as StudyDeckResult;
      saveDeck(deck);
      setSelectedDeck(deck);
    } else {
      setSelectedQuiz(data as QuizResult);
    }
    setActiveTab(tab);
  };

  const handleConfirmClear = () => {
    setMessages([]);
    clearError();
    setConfirmClear(false);
    try {
      localStorage.removeItem('kabisado_chat_history');
    } catch {
      // Ignore storage errors
    }
  };

  if (!isMounted) {
    return (
      <div className="h-[calc(100dvh-100px)] w-full border border-border rounded-2xl bg-card animate-pulse" />
    );
  }

  const isPendingFirstToken =
    isLoading && messages.length > 0 && messages[messages.length - 1].role === 'user';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full lg:h-[calc(100dvh-100px)] min-h-[600px]">
      {/* Left Column (7/12 width, full height): Primary Chat Workspace */}
      <div className="lg:col-span-7 flex flex-col h-[75dvh] lg:h-full border border-border rounded-2xl overflow-hidden bg-background shadow-sm">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-card flex-shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
            <h1 className="text-base md:text-lg font-bold" translate="no">Kabisado Copilot</h1>
          </div>
          {messages.length > 0 && (
            confirmClear ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleConfirmClear}
                  className="min-h-[36px] text-xs font-semibold bg-destructive text-destructive-foreground px-3 py-1.5 rounded-md hover:bg-destructive/90 transition-colors cursor-pointer"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[36px] text-xs text-muted-foreground hover:text-foreground px-2.5 py-1.5 rounded-md hover:bg-muted transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="min-h-[36px] text-xs text-muted-foreground hover:text-foreground px-3 py-1.5 rounded-md hover:bg-muted transition-colors cursor-pointer"
              >
                Clear Chat
              </button>
            )
          )}
        </div>

        {/* PDF RAG Uploader Toolbar */}
        <PdfUploader
          activeDocument={activeDocument}
          onDocumentLoaded={(doc) => {
            setActiveDocument(doc);
            void saveStoredDocument(doc);
          }}
          onDocumentRemoved={() => {
            setActiveDocument(null);
            void removeStoredDocument();
          }}
        />

        {/* Messages Area (with Safari rubber-band prevention) */}
        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto p-4 md:p-6 scroll-smooth relative overscroll-y-contain"
        >
          {messages.length === 0 ? (
            /* Designed Onboarding Empty State */
            <div className="h-full min-h-[340px] flex flex-col items-center justify-center text-center p-4 md:p-8 space-y-6 my-auto">
              <div className="space-y-2">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shadow-xs">
                  <GraduationCap className="w-7 h-7" aria-hidden="true" />
                </div>
                <h2 className="text-xl md:text-2xl font-extrabold text-foreground tracking-tight text-balance">
                  Welcome to Kabisado Copilot
                </h2>
                <p className="text-xs md:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
                  Upload a study PDF above for page-cited answers across any chapter, or click a starter below. Generated flashcards and quizzes open automatically on the right.
                </p>
              </div>

              <div className="w-full max-w-xl grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                {STARTER_PROMPTS.map((starter) => (
                  <button
                    type="button"
                    key={starter.label}
                    onClick={() => handleStarterClick(starter.prompt)}
                    className="p-3.5 rounded-xl border border-border bg-card/80 hover:bg-card hover:border-primary/50 text-card-foreground transition-colors transition-shadow shadow-xs hover:shadow-sm text-left group cursor-pointer"
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="p-1 rounded-md bg-primary/10 text-primary">
                        {starter.icon}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground group-hover:text-primary transition-colors">
                        {starter.label}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-foreground line-clamp-2 leading-snug">
                      {starter.prompt}
                    </p>
                  </button>
                ))}
              </div>

              <p className="text-[11px] text-muted-foreground">
                Click any starter card above to prefill your prompt.
              </p>
            </div>
          ) : (
            <>
              {messages.map((m, idx) => (
                <ChatMessage
                  key={m.id}
                  message={m}
                  isLatest={idx === messages.length - 1}
                  onOpenInPanel={handleOpenInPanel}
                />
              ))}

              {isPendingFirstToken && <ChatSkeleton />}
            </>
          )}
        </div>

        {/* Designed Error & Smart Retry Micro-Interaction Banner */}
        <ChatErrorBanner
          error={error ?? null}
          lastPromptSnippet={lastPromptSnippet}
          isLoading={isLoading}
          isRetrying={isRetrying}
          onRetry={handleRetry}
          onDismiss={clearError}
        />

        {/* Input Area (Mobile Safari Hardened with Safe Area Insets) */}
        <div className="p-3 md:p-4 bg-card border-t border-border relative flex-shrink-0 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
          <AnimatePresence>
            {!isAtBottom && (
              <motion.button
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                onClick={() => scrollToBottom()}
                className="absolute -top-12 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground rounded-full py-2 px-4 shadow-md hover:bg-primary/90 transition-colors z-10 flex items-center gap-2 text-sm font-medium cursor-pointer"
              >
                <ArrowDown size={14} aria-hidden="true" /> Jump to latest
              </motion.button>
            )}
          </AnimatePresence>

          <ChatInputForm
            input={input}
            setInput={setInput}
            inputRef={inputRef}
            isLoading={isLoading}
            onStop={stop}
            onSubmit={(text) => {
              if (error) clearError();
              sendMessage({ text });
            }}
          />
        </div>
      </div>

      {/* Right Column (5/12 width, matching height): Toggleable Flashcards / Quizzes Studio */}
      <div className="lg:col-span-5 lg:h-full min-h-[520px]">
        <StudySidePanel
          activeTab={activeTab}
          onTabChange={setActiveTab}
          activeDeck={selectedDeck}
          onSelectDeck={setSelectedDeck}
          activeQuiz={selectedQuiz}
          onSelectQuiz={setSelectedQuiz}
          onPracticeWeakTopics={handlePracticeWeakTopics}
          onRequestGenerate={handleStarterClick}
        />
      </div>
    </div>
  );
}
