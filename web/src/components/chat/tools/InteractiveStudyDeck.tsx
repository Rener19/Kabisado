'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Layers,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  CheckCircle,
  HelpCircle,
  Lightbulb,
  Sparkles,
  FileText,
} from 'lucide-react';
import type { StudyDeckResult } from '@/lib/study-tools';
import { formatInterval, type RecallQuality, type SM2State } from '@/lib/sm2';
import { getSavedDecks, recordCardReview, saveDeck } from '@/lib/study-store';

interface InteractiveStudyDeckProps {
  data: StudyDeckResult;
}

export function InteractiveStudyDeck({ data }: InteractiveStudyDeckProps) {
  const { deckId, subject, deckTitle, cards = [], estimatedReviewMinutes } = data;
  const safeCards = Array.isArray(cards) ? cards : [];
  const totalCards = safeCards.length;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [direction, setDirection] = useState(0);
  const [sm2Map, setSm2Map] = useState<Record<string, SM2State>>(() => {
    if (!deckId) return {};
    return getSavedDecks().find((d) => d.deckId === deckId)?.sm2ByCardId || {};
  });
  const [masteredCards, setMasteredCards] = useState<Record<string, boolean>>(() => {
    if (!deckId) return {};
    const saved = getSavedDecks().find((d) => d.deckId === deckId)?.sm2ByCardId;
    if (!saved) return {};
    const initial: Record<string, boolean> = {};
    for (const [id, st] of Object.entries(saved)) {
      if ((st.lastQuality ?? 0) >= 3) {
        initial[id] = true;
      }
    }
    return initial;
  });

  // Auto-save deck to localStorage on mount/update
  useEffect(() => {
    if (!deckId || safeCards.length === 0) return;
    saveDeck(data);
  }, [deckId, safeCards.length, data]);

  if (totalCards === 0) {
    return (
      <div className="w-full my-3 p-6 rounded-2xl border border-border bg-card text-card-foreground shadow-sm text-center space-y-2">
        <Layers className="w-6 h-6 text-muted-foreground mx-auto" aria-hidden="true" />
        <h3 className="text-base font-bold text-foreground">{deckTitle || 'Study Deck'}</h3>
        <p className="text-xs text-muted-foreground">
          No flashcards were generated for this deck yet. Ask Kabisado to add concept cards.
        </p>
      </div>
    );
  }

  const safeIndex = Math.min(currentIndex, totalCards - 1);
  const currentCard = safeCards[safeIndex] || safeCards[0];
  const isMastered = !!masteredCards[currentCard?.id];
  const currentSm2 = sm2Map[currentCard?.id];
  const masteredCount = Object.values(masteredCards).filter(Boolean).length;
  const progressPercent = Math.round((masteredCount / totalCards) * 100);

  const handleSm2Review = (quality: RecallQuality) => {
    if (!currentCard?.id) return;
    setMasteredCards((prev) => ({
      ...prev,
      [currentCard.id]: quality >= 3,
    }));
    if (deckId) {
      const updated = recordCardReview(deckId, currentCard.id, quality);
      if (updated?.sm2ByCardId) {
        setSm2Map(updated.sm2ByCardId);
      }
    }
  };

  const toggleMastery = () => {
    if (!currentCard?.id) return;
    const nextMastered = !masteredCards[currentCard.id];
    handleSm2Review(nextMastered ? 4 : 0);
  };

  const handleNext = () => {
    setDirection(1);
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % totalCards);
  };

  const handlePrev = () => {
    setDirection(-1);
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev - 1 + totalCards) % totalCards);
  };

  const handleSelectCard = (idx: number) => {
    if (idx === safeIndex) return;
    setDirection(idx > safeIndex ? 1 : -1);
    setIsFlipped(false);
    setCurrentIndex(idx);
  };

  const slideVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? 80 : dir < 0 ? -80 : 0,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (dir: number) => ({
      x: dir > 0 ? -80 : dir < 0 ? 80 : 0,
      opacity: 0,
    }),
  };

  const getDifficultyBadge = (diff: string) => {
    if (diff === 'easy') {
      return {
        text: 'text-emerald-700 dark:text-emerald-400',
        bg: 'bg-emerald-500/10',
        border: 'border-emerald-500/25',
      };
    }
    if (diff === 'hard') {
      return {
        text: 'text-rose-700 dark:text-rose-400',
        bg: 'bg-rose-500/10',
        border: 'border-rose-500/25',
      };
    }
    return {
      text: 'text-amber-700 dark:text-amber-400',
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/25',
    };
  };

  const diffBadge = getDifficultyBadge(currentCard?.difficulty || 'medium');

  return (
    <div className="w-full my-3 rounded-2xl border border-border bg-card/95 text-card-foreground shadow-lg overflow-hidden backdrop-blur-sm">
      {/* Deck Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 md:p-5 border-b border-border bg-muted/40">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
            <Layers className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                Interactive Study Deck
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                ~{estimatedReviewMinutes} min
              </span>
            </div>
            <h3 className="text-base md:text-lg font-bold text-foreground mt-0.5">{deckTitle}</h3>
            <p className="text-xs text-muted-foreground">{subject}</p>
          </div>
        </div>

        {/* Progress Tracker */}
        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-xs font-bold text-foreground tabular-nums">
              {masteredCount}/{totalCards} Kabisado
            </span>
            <div className="w-24 h-1.5 bg-muted rounded-full overflow-hidden mt-1">
              <motion.div
                className="h-full bg-primary"
                initial={{ width: 0 }}
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.4 }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Flashcard Body */}
      <div className="p-4 md:p-6 space-y-4">
        <div className="relative w-full overflow-hidden min-h-[250px]">
          <AnimatePresence mode="wait" custom={direction} initial={false}>
            <motion.div
              key={safeIndex}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="w-full"
            >
              {/* Card Container with Ultra-Fast 3D Flip */}
              <div className="relative min-h-[250px] w-full rounded-xl select-none perspective-1000">
                <AnimatePresence mode="wait" initial={false}>
                  {!isFlipped ? (
                    /* FRONT OF CARD: Question / Challenge only */
                    <motion.button
                      type="button"
                      key="front"
                      initial={{ rotateY: 90, opacity: 0 }}
                      animate={{ rotateY: 0, opacity: 1 }}
                      exit={{ rotateY: -90, opacity: 0 }}
                      transition={{ duration: 0.12, ease: 'easeOut' }}
                      onClick={() => setIsFlipped(true)}
                      aria-label={`Flashcard ${safeIndex + 1} of ${totalCards}: click to flip and reveal answer`}
                      className="w-full min-h-[250px] p-6 md:p-7 rounded-xl bg-card border-2 border-border hover:border-primary/50 flex flex-col justify-between shadow-sm relative group transition-colors cursor-pointer text-left focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-[0.99]"
                    >
                      <div className="w-full flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${diffBadge.bg} ${diffBadge.text} ${diffBadge.border}`}
                          >
                            {currentCard?.difficulty || 'medium'}
                          </span>
                          {currentCard?.pageReference && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-muted-foreground bg-muted px-2 py-0.5 rounded-full tabular-nums">
                              <FileText className="w-3 h-3" aria-hidden="true" /> Page {currentCard.pageReference}
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 group-hover:text-primary transition-colors">
                          <RotateCw className="w-3.5 h-3.5 text-primary" aria-hidden="true" /> Click card to flip &amp; reveal answer
                        </span>
                      </div>

                      <div className="w-full my-6 text-center space-y-3">
                        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-3 py-1 rounded-full">
                          <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" /> Question / Challenge
                        </div>
                        <h4 className="text-lg md:text-xl font-bold text-foreground leading-relaxed max-w-xl mx-auto">
                          {currentCard?.practiceQuestion ||
                            `What is the definition and application of "${currentCard?.term}"?`}
                        </h4>
                      </div>

                      <div className="w-full flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border/40">
                        <span className="font-medium tabular-nums">
                          Card {safeIndex + 1} of {totalCards}
                        </span>
                        <div className="flex items-center gap-2">
                          {currentSm2 && currentSm2.interval > 0 && (
                            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                              SM-2: {formatInterval(currentSm2.interval)}
                            </span>
                          )}
                          {isMastered && (
                            <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                              <CheckCircle className="w-3.5 h-3.5" aria-hidden="true" /> Kabisado
                            </span>
                          )}
                        </div>
                      </div>
                    </motion.button>
                  ) : (
                    /* BACK OF CARD: Fixed solid forest green (#064E3B), ultra-high contrast */
                    <motion.div
                      key="back"
                      initial={{ rotateY: -90, opacity: 0 }}
                      animate={{ rotateY: 0, opacity: 1 }}
                      exit={{ rotateY: 90, opacity: 0 }}
                      transition={{ duration: 0.12, ease: 'easeOut' }}
                      className="w-full min-h-[250px] p-6 md:p-7 rounded-xl bg-[#064E3B] border-2 border-emerald-500/50 text-white flex flex-col justify-between shadow-md"
                    >
                      <button
                        type="button"
                        onClick={() => setIsFlipped(false)}
                        aria-label={`Flashcard ${safeIndex + 1} of ${totalCards}: click to flip back`}
                        className="w-full text-left cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-lg"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" /> Answer &amp; Key Concept
                          </span>
                          <span className="text-xs text-emerald-200/90 flex items-center gap-1.5">
                            <RotateCw className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" /> Click to flip back
                          </span>
                        </div>

                        <div className="my-4 space-y-3">
                          <div className="border-b border-emerald-600/40 pb-2">
                            <span className="text-[11px] font-semibold text-emerald-300 uppercase tracking-wider block">
                              Core Concept:
                            </span>
                            <h4 className="text-lg md:text-xl font-bold text-white tracking-tight">
                              {currentCard?.term}
                            </h4>
                          </div>

                          <div className="p-3 rounded-xl bg-[#022C22] border border-emerald-500/40 text-sm text-white">
                            <div className="flex items-start gap-2">
                              <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                              <div className="leading-relaxed">
                                <strong className="font-bold text-emerald-300 mr-1.5">Answer:</strong>
                                <span className="text-white font-medium">{currentCard?.answer}</span>
                              </div>
                            </div>
                          </div>

                          {currentCard?.definition && currentCard.definition !== currentCard.answer && (
                            <div className="text-xs md:text-sm text-emerald-100/90 leading-relaxed pt-1">
                              <strong className="font-semibold text-emerald-200">Explanation: </strong>
                              {currentCard.definition}
                            </div>
                          )}

                          {currentCard?.mnemonic && (
                            <div className="p-2.5 rounded-lg bg-[#022C22]/80 border border-emerald-600/40 text-xs text-emerald-100 flex items-start gap-2">
                              <Lightbulb className="w-4 h-4 text-amber-300 flex-shrink-0 mt-0.5" aria-hidden="true" />
                              <div>
                                <strong className="font-semibold text-amber-200">Memory Hook: </strong>
                                {currentCard.mnemonic}
                              </div>
                            </div>
                          )}
                        </div>
                      </button>

                      {/* Footer with Mastered Toggle */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-emerald-600/50">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={toggleMastery}
                            className={`min-h-[36px] text-xs px-3.5 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer ${
                              isMastered
                                ? 'bg-emerald-500 hover:bg-emerald-400 text-[#022C22]'
                                : 'bg-[#022C22] hover:bg-[#022C22]/80 text-emerald-200 border border-emerald-600/60'
                            }`}
                          >
                            <CheckCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            {isMastered ? 'Kabisado!' : 'Mark as Kabisado'}
                          </button>
                        </div>

                        <div className="flex items-center gap-2 text-xs text-emerald-200/80 font-medium tabular-nums">
                          {currentSm2 && currentSm2.interval > 0 && (
                            <span className="font-mono text-[11px] text-emerald-300">
                              Next: {formatInterval(currentSm2.interval)}
                            </span>
                          )}
                          <span>
                            Card {safeIndex + 1} of {totalCards}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Carousel Footer Controls */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={handlePrev}
            className="min-h-[40px] flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground px-3 py-2 rounded-lg bg-muted/40 hover:bg-muted transition-colors border border-border/50 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" /> Previous
          </button>

          <div className="flex items-center gap-0.5" role="tablist" aria-label="Card selector">
            {safeCards.map((card, idx) => (
              <button
                type="button"
                key={card.id || idx}
                onClick={() => handleSelectCard(idx)}
                aria-label={`Go to card ${idx + 1}`}
                aria-current={safeIndex === idx ? 'true' : undefined}
                className="min-w-[32px] min-h-[36px] flex items-center justify-center p-1 cursor-pointer group"
              >
                <span
                  className={`block h-2.5 rounded-full transition-colors transition-transform ${
                    safeIndex === idx
                      ? 'w-6 bg-primary'
                      : masteredCards[card.id]
                      ? 'w-2.5 bg-emerald-500'
                      : 'w-2.5 bg-muted-foreground/30 group-hover:bg-muted-foreground/60'
                  }`}
                />
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="min-h-[40px] flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground px-3 py-2 rounded-lg bg-muted/40 hover:bg-muted transition-colors border border-border/50 cursor-pointer"
          >
            Next <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
