import { describe, it, expect } from 'vitest';
import {
  chunkPdfPages,
  extractDocumentOutline,
  formatRagContext,
  retrieveRelevantChunks,
  type DocumentChunk,
  type DocumentOutlineItem,
} from '../pdf-rag';

describe('PDF RAG Chunking, Outline Extraction & BM25 Retrieval', () => {
  it('chunks multi-page PDF text while preserving exact page numbers', () => {
    const pages = [
      { pageNumber: 1, text: 'Introduction to operating systems and process scheduling.' },
      { pageNumber: 2, text: 'Virtual memory maps logical addresses to physical frames using page tables. '.repeat(25) },
    ];

    const chunks = chunkPdfPages(pages, 200, 40);
    expect(chunks.length).toBeGreaterThan(2);
    expect(chunks[0].pageNumber).toBe(1);
    expect(chunks.slice(1).every((c) => c.pageNumber === 2)).toBe(true);
  });

  it('extracts body chapter outline while skipping Table of Contents pages', () => {
    const pages = [
      {
        pageNumber: 1,
        text: 'TABLE OF CONTENTS\nCHAPTER 1. INTRO\nCHAPTER 2. GOALS\nCHAPTER 3. DISCIPLINES\nCHAPTER 4. COGNITION',
      },
      { pageNumber: 3, text: 'CHAPTER 1. INTRODUCTION TO HUMAN-COMPUTER INTERACTION\nWelcome to HCI.' },
      { pageNumber: 17, text: 'CHAPTER 2. GOALS & EVOLUTION OF HCI\nGoals of HCI.' },
      { pageNumber: 18, text: 'CHAPTER 2. GOALS & EVOLUTION OF HCI\nRunning header on next page.' },
      { pageNumber: 95, text: 'CHAPTER 10. UNIVERSAL ACCESS AND DESIGN FOR ALL\nAccessibility.' },
    ];

    const outline = extractDocumentOutline(pages);
    expect(outline).toHaveLength(3);
    expect(outline[0]).toMatchObject({ pageNumber: 3 });
    expect(outline[0].heading).toContain('CHAPTER 1');
    expect(outline[1]).toMatchObject({ pageNumber: 17 });
    expect(outline[2]).toMatchObject({ pageNumber: 95 });
  });

  it('targets specific chapter page ranges when user mentions a chapter', () => {
    const outline: DocumentOutlineItem[] = [
      { pageNumber: 3, heading: 'CHAPTER 1. INTRODUCTION' },
      { pageNumber: 47, heading: 'CHAPTER 5. INPUT-OUTPUT CHANNELS' },
      { pageNumber: 80, heading: 'CHAPTER 9. DESIGN PRINCIPLES' },
      { pageNumber: 95, heading: 'CHAPTER 10. UNIVERSAL ACCESS' },
    ];

    const chunks: DocumentChunk[] = Array.from({ length: 24 }, (_, idx) => {
      const page = idx * 4 + 3;
      return {
        id: `p${page}-c1`,
        pageNumber: page,
        content: `General HCI content on page ${page} covering user interface concepts.`,
      };
    });

    const retrieved = retrieveRelevantChunks('Explain Chapter 9 design principles', chunks, 6, outline);
    expect(retrieved.some((c) => c.pageNumber >= 80 && c.pageNumber < 95)).toBe(true);
    expect(retrieved.every((c) => c.pageNumber >= 80 && c.pageNumber < 95)).toBe(true);
  });

  it('prioritizes explicit page numbers and ranks rare BM25 terms highest', () => {
    const chunks: DocumentChunk[] = Array.from({ length: 20 }, (_, i) => ({
      id: `p${i + 1}-c1`,
      pageNumber: i + 1,
      content:
        i === 11
          ? 'Fitts law models pointing movement time based on distance and target width.'
          : 'Human computer interaction general overview and interactive systems design.',
    }));

    const pageHit = retrieveRelevantChunks('What does page 12 say?', chunks, 4);
    expect(pageHit[0].pageNumber).toBe(12);

    const bm25Hit = retrieveRelevantChunks('How does human interaction use Fitts law?', chunks, 3);
    expect(bm25Hit.some((c) => c.pageNumber === 12)).toBe(true);

    const contextBlock = formatRagContext('hci.pdf', bm25Hit, [
      { pageNumber: 1, heading: 'CHAPTER 1. INTRO' },
    ]);
    expect(contextBlock).toContain('<DOCUMENT_OUTLINE>');
    expect(contextBlock).toContain('filename="hci.pdf"');
  });

  it('samples across all chapters for whole-document summary queries', () => {
    const outline: DocumentOutlineItem[] = [
      { pageNumber: 1, heading: 'CHAPTER 1. INTRO' },
      { pageNumber: 20, heading: 'CHAPTER 5. CHANNELS' },
      { pageNumber: 40, heading: 'CHAPTER 10. UNIVERSAL ACCESS' },
    ];

    const chunks: DocumentChunk[] = Array.from({ length: 50 }, (_, i) => ({
      id: `p${i + 1}-c1`,
      pageNumber: i + 1,
      content: `Section text on page ${i + 1}`,
    }));

    const summaryChunks = retrieveRelevantChunks('Summarize all chapters in the whole PDF', chunks, 8, outline);
    const pages = summaryChunks.map((c) => c.pageNumber);
    expect(pages).toContain(1);
    expect(pages).toContain(20);
    expect(pages).toContain(40);
  });
});
