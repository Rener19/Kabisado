/**
 * Page-Tracked PDF Chunking, Outline Extraction & BM25 Retrieval (RAG)
 */

export interface PdfPage {
  pageNumber: number;
  text: string;
}

export interface DocumentChunk {
  id: string;
  pageNumber: number;
  content: string;
}

export interface DocumentOutlineItem {
  pageNumber: number;
  heading: string;
}

export interface StoredStudyDocument {
  id: string;
  filename: string;
  pageCount: number;
  chunks: DocumentChunk[];
  outline?: DocumentOutlineItem[];
  truncated?: boolean;
  uploadedAt: string;
}

const STOP_WORDS = new Set([
  'the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'but', 'in', 'with',
  'to', 'for', 'of', 'as', 'by', 'from', 'that', 'this', 'these', 'those', 'it',
  'be', 'are', 'was', 'were', 'been', 'being', 'have', 'has', 'had', 'do', 'does',
  'did', 'will', 'would', 'should', 'could', 'can', 'may', 'might', 'what', 'how',
  'why', 'when', 'where', 'who', 'make', 'create', 'explain', 'me', 'my', 'about',
  'please', 'tell', 'give', 'summarize', 'summary',
]);

const OUTLINE_HEADING_REGEX =
  /\b(chapter|module|unit|lesson|part)\s+(\d+|[ivxlcdm]+)\b([^\n]{0,90})/gi;

/**
 * Extracts structural chapter/module/unit headings with body starting page numbers,
 * skipping Table of Contents pages that list 3+ distinct sections on a single page.
 */
export function extractDocumentOutline(pages: PdfPage[]): DocumentOutlineItem[] {
  if (!Array.isArray(pages) || pages.length === 0) return [];

  const outline: DocumentOutlineItem[] = [];
  const seenKeys = new Set<string>();

  for (const page of pages) {
    const rawText = page.text || '';
    if (!rawText.trim()) continue;

    const matches = Array.from(rawText.matchAll(OUTLINE_HEADING_REGEX));
    if (matches.length === 0) continue;

    // Count distinct (kind + number) occurrences on this page to detect TOC / syllabus overview pages
    const pageDistinctKeys = new Set(
      matches.map((m) => `${m[1].toLowerCase()} ${m[2].toLowerCase()}`)
    );
    if (pageDistinctKeys.size >= 3) {
      continue;
    }

    for (const match of matches) {
      const kind = match[1].toLowerCase();
      const num = match[2].toLowerCase();
      const normalizedKey = `${kind} ${num}`;
      if (seenKeys.has(normalizedKey)) continue;

      const trailing = (match[3] || '').replace(/\s+/g, ' ').trim();
      // Skip obvious TOC dotted leader lines like "Chapter 1 ..... 3"
      if (/\.{3,}\s*\d+$/.test(trailing)) continue;

      const heading = `${match[1]} ${match[2]}${trailing ? ` ${trailing}` : ''}`
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 120);

      seenKeys.add(normalizedKey);
      outline.push({
        pageNumber: page.pageNumber,
        heading,
      });
    }
  }

  return outline.sort((a, b) => a.pageNumber - b.pageNumber);
}

/**
 * Splits extracted PDF pages into overlapping chunks while strictly preserving `pageNumber`.
 */
export function chunkPdfPages(
  pages: PdfPage[],
  chunkSize: number = 1200,
  overlap: number = 150
): DocumentChunk[] {
  const chunks: DocumentChunk[] = [];
  const safeChunkSize = Math.max(100, chunkSize);
  const safeOverlap = Math.min(Math.max(0, overlap), Math.floor(safeChunkSize / 2));

  for (const page of pages) {
    const normalized = (page.text || '').replace(/\s+/g, ' ').trim();
    if (!normalized) continue;

    if (normalized.length <= safeChunkSize) {
      chunks.push({
        id: `p${page.pageNumber}-c1`,
        pageNumber: page.pageNumber,
        content: normalized,
      });
      continue;
    }

    let start = 0;
    let chunkIdx = 1;
    while (start < normalized.length) {
      let end = Math.min(normalized.length, start + safeChunkSize);

      if (end < normalized.length) {
        const lastSpace = normalized.lastIndexOf(' ', end);
        if (lastSpace > start + Math.floor(safeChunkSize * 0.5)) {
          end = lastSpace;
        }
      }

      const slice = normalized.slice(start, end).trim();
      if (slice) {
        chunks.push({
          id: `p${page.pageNumber}-c${chunkIdx}`,
          pageNumber: page.pageNumber,
          content: slice,
        });
        chunkIdx += 1;
      }

      if (end >= normalized.length) break;
      start = Math.max(start + 1, end - safeOverlap);
    }
  }

  return chunks;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

function extractTargetPages(query: string): Set<number> {
  const targets = new Set<number>();

  // Match ranges like "pages 47-53" or "page 47 to 53"
  const rangeRegex = /\bpages?\s+(\d{1,4})\s*(?:-|to|–|—)\s*(\d{1,4})\b/gi;
  for (const match of query.matchAll(rangeRegex)) {
    const start = Number(match[1]);
    const end = Number(match[2]);
    if (start > 0 && end >= start) {
      const cappedEnd = Math.min(end, start + 25);
      for (let p = start; p <= cappedEnd; p += 1) {
        targets.add(p);
      }
    }
  }

  // Match single page references like "page 62", "p. 62", "p 62"
  const singleRegex = /\b(?:pages?|p\.?)\s*(\d{1,4})\b/gi;
  for (const match of query.matchAll(singleRegex)) {
    const p = Number(match[1]);
    if (p > 0) targets.add(p);
  }

  return targets;
}

function extractChapterPageRanges(
  query: string,
  outline: DocumentOutlineItem[] | undefined,
  maxPage: number
): Array<{ startPage: number; endPage: number }> {
  if (!outline || outline.length === 0) return [];
  const sorted = [...outline].sort((a, b) => a.pageNumber - b.pageNumber);
  const ranges: Array<{ startPage: number; endPage: number }> = [];

  // Match "chapters 5-7" or "chapter 6" or "ch. 6" or "module 3"
  const chapterRangeRegex =
    /\b(?:chapters?|ch\.?|modules?|units?|lessons?)\s*(\d+)(?:\s*(?:-|to|–|—)\s*(\d+))?\b/gi;

  const targetNumbers: number[] = [];
  for (const match of query.matchAll(chapterRangeRegex)) {
    const startNum = Number(match[1]);
    const endNum = match[2] ? Number(match[2]) : startNum;
    if (startNum > 0 && endNum >= startNum && endNum - startNum <= 15) {
      for (let n = startNum; n <= endNum; n += 1) {
        targetNumbers.push(n);
      }
    }
  }

  if (targetNumbers.length === 0) return [];

  for (const num of targetNumbers) {
    const idx = sorted.findIndex((item) =>
      new RegExp(`\\b(?:chapter|module|unit|lesson|part)\\s+${num}\\b`, 'i').test(item.heading)
    );
    if (idx !== -1) {
      const startPage = sorted[idx].pageNumber;
      const nextPage = sorted[idx + 1]?.pageNumber;
      const endPage = nextPage && nextPage > startPage ? nextPage - 1 : maxPage;
      ranges.push({ startPage, endPage });
    }
  }

  return ranges;
}

function sampleEvenly(
  chunks: DocumentChunk[],
  limit: number,
  outline?: DocumentOutlineItem[]
): DocumentChunk[] {
  if (chunks.length <= limit) return chunks;

  const selectedIndices = new Set<number>();

  // Prioritize opening chunk of each detected chapter in outline
  if (outline && outline.length > 0) {
    for (const item of outline) {
      if (selectedIndices.size >= limit) break;
      const idx = chunks.findIndex((c) => c.pageNumber >= item.pageNumber);
      if (idx !== -1) selectedIndices.add(idx);
    }
  }

  // Fill remaining slots evenly across the entire document
  const remaining = limit - selectedIndices.size;
  if (remaining > 0) {
    const step = chunks.length / remaining;
    for (let i = 0; i < remaining; i += 1) {
      const idx = Math.min(chunks.length - 1, Math.floor(i * step));
      selectedIndices.add(idx);
    }
  }

  return Array.from(selectedIndices)
    .sort((a, b) => a - b)
    .slice(0, limit)
    .map((idx) => chunks[idx]);
}

/**
 * Retrieves topK relevant document chunks using explicit chapter/page targeting,
 * BM25 term weighting, neighbor expansion, and full-document summary fallback.
 */
export function retrieveRelevantChunks(
  query: string,
  chunks: DocumentChunk[],
  topK: number = 16,
  outline?: DocumentOutlineItem[]
): DocumentChunk[] {
  if (!Array.isArray(chunks) || chunks.length === 0) return [];
  const limit = Math.max(1, topK);
  if (chunks.length <= limit) return chunks;

  const maxPage = chunks.reduce((m, c) => Math.max(m, c.pageNumber), 1);
  const targetPages = extractTargetPages(query || '');
  const chapterRanges = extractChapterPageRanges(query || '', outline, maxPage);

  const isWholeDocOverview =
    /\b(all chapters|whole (pdf|book|document)|entire (pdf|book|document)|table of contents|summarize the (pdf|book|document|chapters))\b/i.test(
      query || ''
    );

  // Build BM25 statistics across the full chunk corpus
  const tokenizedDocs = chunks.map((c) => tokenize(c.content));
  const N = chunks.length;
  const avgDocLen =
    tokenizedDocs.reduce((sum, toks) => sum + toks.length, 0) / Math.max(1, N);

  const docFreq = new Map<string, number>();
  for (const toks of tokenizedDocs) {
    const unique = new Set(toks);
    for (const term of unique) {
      docFreq.set(term, (docFreq.get(term) || 0) + 1);
    }
  }

  const queryTerms = Array.from(new Set(tokenize(query || '')));
  const queryBigrams: string[] = [];
  for (let i = 0; i < queryTerms.length - 1; i += 1) {
    queryBigrams.push(`${queryTerms[i]} ${queryTerms[i + 1]}`);
  }

  const k1 = 1.5;
  const b = 0.75;

  const bm25Scores = chunks.map((chunk, idx) => {
    const docTokens = tokenizedDocs[idx];
    const docLen = docTokens.length;
    if (docLen === 0 || queryTerms.length === 0) return 0;

    const tfMap = new Map<string, number>();
    for (const t of docTokens) {
      tfMap.set(t, (tfMap.get(t) || 0) + 1);
    }

    let score = 0;
    for (const term of queryTerms) {
      const tf = tfMap.get(term) || 0;
      if (tf === 0) continue;
      const df = docFreq.get(term) || 0;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      const num = tf * (k1 + 1);
      const den = tf + k1 * (1 - b + (b * docLen) / Math.max(1, avgDocLen));
      score += idf * (num / den);
    }

    if (queryBigrams.length > 0) {
      const lower = chunk.content.toLowerCase();
      for (const bg of queryBigrams) {
        if (lower.includes(bg)) score += 1.5;
      }
    }

    return score;
  });

  const selected = new Set<number>();

  // 1. Explicit page matches take highest priority
  if (targetPages.size > 0) {
    for (let i = 0; i < chunks.length && selected.size < limit; i += 1) {
      if (targetPages.has(chunks[i].pageNumber)) {
        selected.add(i);
      }
    }
  }

  // 2. Explicit chapter/module/unit matches
  if (chapterRanges.length > 0 && selected.size < limit) {
    const inChapterIndices: number[] = [];
    for (let i = 0; i < chunks.length; i += 1) {
      const p = chunks[i].pageNumber;
      if (chapterRanges.some((r) => p >= r.startPage && p <= r.endPage)) {
        inChapterIndices.push(i);
      }
    }

    // Always include opening chunk(s) of requested chapters first
    for (const r of chapterRanges) {
      const firstIdx = inChapterIndices.find((idx) => chunks[idx].pageNumber >= r.startPage);
      if (firstIdx !== undefined && selected.size < limit) {
        selected.add(firstIdx);
      }
    }

    // Fill remaining capacity within the chapter range ranked by BM25 + even spread
    const rankedChapter = [...inChapterIndices].sort(
      (a, bIdx) => bm25Scores[bIdx] - bm25Scores[a] || a - bIdx
    );
    for (const idx of rankedChapter) {
      if (selected.size >= limit) break;
      selected.add(idx);
    }

    return Array.from(selected)
      .sort((a, bIdx) => a - bIdx)
      .map((idx) => chunks[idx]);
  }

  // 3. Whole-book overview query
  if (isWholeDocOverview && targetPages.size === 0) {
    return sampleEvenly(chunks, limit, outline);
  }

  // 4. Ranked BM25 + Neighbor expansion for top 2 hits
  const rankedIndices = chunks
    .map((_, idx) => ({ idx, score: bm25Scores[idx] }))
    .filter((entry) => entry.score > 0)
    .sort((a, bIdx) => bIdx.score - a.score || a.idx - bIdx.idx);

  if (rankedIndices.length === 0 && selected.size === 0) {
    return sampleEvenly(chunks, limit, outline);
  }

  for (const { idx } of rankedIndices) {
    if (selected.size >= limit) break;
    selected.add(idx);
  }

  // Expand top 2 BM25 hits with their immediate next chunk for paragraph continuity
  for (let i = 0; i < Math.min(2, rankedIndices.length); i += 1) {
    if (selected.size >= limit) break;
    const nextIdx = rankedIndices[i].idx + 1;
    if (nextIdx < chunks.length) {
      selected.add(nextIdx);
    }
  }

  // Chronological order so Gemini reads coherent page sequences
  return Array.from(selected)
    .sort((a, bIdx) => a - bIdx)
    .slice(0, limit)
    .map((idx) => chunks[idx]);
}

/**
 * Formats retrieved chunks with strict [Page X] provenance markers and optional chapter outline.
 */
export function formatRagContext(
  filename: string,
  chunks: DocumentChunk[],
  outline?: DocumentOutlineItem[]
): string {
  if ((!chunks || chunks.length === 0) && (!outline || outline.length === 0)) return '';

  const outlineBlock =
    outline && outline.length > 0
      ? `<DOCUMENT_OUTLINE>\n${outline
          .map((item) => `Page ${item.pageNumber}: ${item.heading}`)
          .join('\n')}\n</DOCUMENT_OUTLINE>\n\n`
      : '';

  const body = (chunks || [])
    .map((chunk) => `[Page ${chunk.pageNumber}]\n${chunk.content}`)
    .join('\n\n');

  return `<UPLOADED_PDF_CONTEXT filename="${filename}">\n${outlineBlock}${body}\n</UPLOADED_PDF_CONTEXT>`;
}
