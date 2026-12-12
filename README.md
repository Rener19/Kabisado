# Kabisado Copilot

> **Live Deployment (Vercel):** [https://kabisado.vercel.app/](https://kabisado.vercel.app/) *(Deployed from `web/` on `main`)*  
> **Repository:** [https://github.com/Rener19/Kabisado](https://github.com/Rener19/Kabisado)

---

## Project Brief

Students spend hours passively re-reading dense lecture PDFs without knowing which subtopics they have actually mastered or where gaps remain before an exam. **Kabisado Copilot** is an AI-powered active-recall workspace built for college students and self-learners that transforms uploaded PDF materials and course questions into page-cited explanations, 3D flippable flashcard decks scheduled with the SM-2 spaced-repetition algorithm, mixed-format quizzes, and empirical exam-readiness audits. I chose this problem to move beyond a generic chat wrapper: instead of returning plain walls of text, the AI orchestrates structured interactive tools directly inside a resilient, keyboard-accessible streaming UI.

---

## Quick Start (< 5 Minutes Local Setup)

### Prerequisites
- **Node.js 22+** and **npm**
- A free **Google Gemini API key** from [Google AI Studio](https://aistudio.google.com/)

### Run Locally
```bash
# 1. Clone and enter the Next.js application directory
git clone https://github.com/Rener19/Kabisado.git
cd Kabisado/web

# 2. Configure your Gemini API key
echo "GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key_here" > .env.local

# 3. Install dependencies and start the development server
npm install --legacy-peer-deps
npm run dev
```

Open **`http://localhost:3000`** in your browser.  
*(Even without an API key, the `/chat` Flashcards/Quizzes side panel, `/buttons`, offline PWA review mode, and the automated Vitest/Playwright test suites run 100% locally with a built-in sample flashcard deck and mocked AI routes.)*

---

## Architecture Overview

Kabisado Copilot runs as a unified **Next.js 16 (App Router) + TypeScript** application deployed on Vercel (`$0` free tier):

| Layer | File(s) | Responsibility |
| :--- | :--- | :--- |
| **App Shell & Theme** | `web/src/app/layout.tsx`, `globals.css`, `ThemeToggle.tsx` | Loads `Space Grotesk`, `DM Sans`, and `JetBrains Mono`; manages light/dark theme tokens (`color-scheme`, accessible contrast, `focus-visible`, `prefers-reduced-motion`). |
| **Landing Page** | `web/src/components/landing/*` | Semantic `<section>` landing page with a live interactive UI preview frame in the hero and direct links to all workspaces. |
| **PDF RAG Pipeline** | `web/src/app/api/parse-pdf/route.ts`, `web/src/lib/pdf-rag.ts`, `web/src/lib/doc-storage.ts`, `PdfUploader.tsx` | Parses uploaded `.pdf` files (`unpdf`), extracts body chapter outlines, chunks up to 1,500 blocks with exact `pageNumber`, stores large PDFs in IndexedDB, and retrieves the top-16 BM25/chapter-targeted `[Page X]` excerpts per turn. |
| **Split Study Workspace** | `web/src/components/chat/ChatInterface.tsx`, `StudySidePanel.tsx`, `ChatMessage.tsx`, `ChatInputForm.tsx`, `ChatErrorBanner.tsx` | Full-viewport 2-column workspace: left chat pane streams Markdown SSE responses (`@ai-sdk/react`), validates input, and handles mid-stream aborts/429s; right toggleable `Flashcards \| Quizzes` panel renders generated and saved SM-2 decks and quizzes side-by-side. |
| **Structured Tool UIs** | `web/src/components/chat/tools/*` | Mounts interactive React components dynamically (`InteractiveStudyDeck`, `InteractiveQuiz`, `StudyReadinessScorecard`, `ToolPartRenderer`). |
| **SM-2 & Telemetry** | `web/src/lib/sm2.ts`, `web/src/lib/study-store.ts` | Implements the SuperMemo SM-2 algorithm (`Mark as Kabisado` intervals and ease factor floor `1.3`) and persists decks, quiz attempts, and weak topics to feed real scores into readiness audits. |
| **Offline PWA** | `web/public/manifest.json`, `web/public/sw.js`, `OfflineBanner.tsx` | Pre-caches `/`, `/chat`, and static assets in production so saved SM-2 decks and past quizzes remain reviewable offline with an accessible status banner. |
| **Diagnostics & Motion Lab** | `web/src/app/buttons/page.tsx`, `web/src/app/health/page.tsx` | `StatefulButton` motion lab showcasing compositor-friendly state choreography, plus server-side health diagnostics. |

---

## AI Integration & Prompt Design

- **Model Choice:** `google('gemini-flash-lite-latest')` via `@ai-sdk/google` and Vercel AI SDK `streamText` (`web/src/lib/ai-config.ts`) for fast streaming and generous free-tier rate limits.
- **Prompt & Provenance:** The system prompt enforces academic scope boundaries, Markdown formatting, and strict `[Page X]` inline citations whenever `<UPLOADED_PDF_CONTEXT>` chunks are retrieved for the user's query.
- **3 Structured Zod Tools (`web/src/lib/study-tools.ts`):**
  1. **`generateStudyDeck`**: Outputs typed concept cards (front question hidden from answer until flipped, mnemonic hook, difficulty, optional `pageReference`), auto-saved for SM-2 review.
  2. **`generateQuiz`**: Outputs mixed Multiple-Choice and Fill-in-the-Blank questions with answer keys, explanations, and tested subtopic tags.
  3. **`evaluateStudyReadiness`**: Computes readiness score, grade tier, subtopic breakdown, and prioritized study hours—**anchored directly to the student's real quiz scores, SM-2 mastery rate, and missed quiz topics** sent from `study-store.ts` when history exists.

---

## Testing & Coverage Evidence

All tests query strictly by **accessible role and label** (zero test IDs, zero CSS class selectors) and mock external AI routes.

### Commands
```bash
cd web
npx tsc --noEmit       # Strict TypeScript check
npm run lint           # ESLint (React 19 + Next.js rules)
npm run test:coverage  # Vitest + React Testing Library + V8 coverage
npm run test:e2e       # Playwright Chromium end-to-end test
```

### Verified Results
- **TypeScript (`tsc --noEmit`):** 0 errors
- **ESLint (`npm run lint`):** 0 errors, 0 warnings
- **Vitest + RTL (`npm run test:coverage`):** **13 test files / 42 tests passing**
  - **Overall Coverage:** **55.89% Statements / 57.33% Lines / 53.84% Functions** (exceeds ≥50% bar)
  - Key module coverage: `InteractiveQuiz.tsx` (96.0%), `ChatMessage.tsx` (90.47%), `sm2.ts` (90.32%), `pdf-rag.ts` (89.95%), `OfflineBanner.tsx` (86.66%), `ChatInputForm.tsx` (83.33%), `ChatErrorBanner.tsx` (82.35%), `StudyReadinessScorecard.tsx` (82.14%), `PdfUploader.tsx` (80.55%), `InteractiveStudyDeck.tsx` (80.24%), `StudySidePanel.tsx` (75.8%), `StatefulButton.tsx` (75.47%)

```text
Test Files  13 passed (13)
     Tests  42 passed (42)

File               | % Stmts | % Branch | % Funcs | % Lines
-------------------|---------|----------|---------|--------
All files          |   55.89 |    49.85 |   53.84 |   57.33
```

- **Playwright E2E (`npm run test:e2e`):** 2 specs passed on Desktop Chromium (chat flow with mocked SSE stream, split-panel tab switching, and `"Practice Weak Topics in Chat"` dispatch).
- **CI Pipeline (`.github/workflows/ci.yml`):** Automatically runs `tsc --noEmit`, `eslint`, Vitest, Next.js build, and Playwright Chromium on every push and pull request to `main`, blocking merges on failure.

---

## Performance & Accessibility Audit (WCAG 2.1 AA)

### Lighthouse Audit Scores (Production Build)
| Route & Device | Performance | Accessibility | Best Practices | SEO |
| :--- | :---: | :---: | :---: | :---: |
| **`/` (Mobile)** | **100** | **100** | **100** | **100** |
| **`/` (Desktop)** | **100** | **100** | **100** | **100** |
| **`/chat` (Desktop)** | **100** | **100** | **100** | **100** |
| **`/chat` (Mobile)** | **83** | **100** | **100** | **100** |

### axe-core WCAG 2.1 AA Audit (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`)
- **`/` (Light & Dark):** 22 rules passed, **0 violations**
- **`/chat` (Light & Dark):** 26 rules passed, **0 violations**
- **`/buttons` (Light & Dark):** 27 rules passed, **0 violations**
- **`/health` (Light & Dark):** 22 rules passed, **0 violations**

### Concrete Improvements Made From Audit Findings
1. **Concrete Audit Fix #1 — Eliminated Nested Interactive Elements & Restored Contrast Tokens:** Defined missing `--primary-foreground`, `--secondary-foreground`, and `--muted-foreground` CSS variables in `globals.css` (fixing invisible skeletons and low-contrast buttons in light mode), removed a global `* { transition: all }` rule causing layout thrash, and refactored `InteractiveStudyDeck.tsx` so the card-flip `<button>` and `Mark as Kabisado` `<button>` are siblings rather than nested interactive controls.
2. **Concrete Audit Fix #2 — Light & Dark WCAG AA Color-Contrast Hardening:** Initial live `axe-core` and Lighthouse runs flagged `--primary: #16A34A` in light mode (`3.29:1` on white buttons and `2.95:1` on tinted badges) and `#22C55E` in dark mode (`4.26:1` on `#064E3B` cards), capping Lighthouse Accessibility at `96`. Updating `--primary` to `#166534` (light, `7.13:1` on `#FFFFFF`) and `#4ADE80` (dark, `>5.0:1` on `#064E3B`), replacing `text-amber-600` with `text-amber-800`, and removing `opacity-80` from pill counters eliminated every `axe-core` violation across all 4 routes in both themes and raised Lighthouse Accessibility to **100**.
3. **Mobile & Keyboard Hardening:** Fixed an invisible mobile hamburger icon in `Header.tsx`, upgraded interactive buttons to ≥44px touch targets, added `focus-visible` outlines with `scroll-padding-top`, wrapped decorative SVGs with `aria-hidden="true"`, added `tabular-nums` to scores/counters, and guarded `prefers-reduced-motion` across all Framer Motion transitions.

---

## Deployment, Fail-Safes & Operations (FE-11)

### Deployment Checklist
- [x] Production Next.js build succeeds (`npm run build`, 0 errors)
- [x] All TypeScript, ESLint, Vitest (≥50% coverage), and Playwright checks pass
- [x] Dev sabotage routes (`?sabotage=`, `FORCE_ERROR`) gated behind `NODE_ENV !== 'production'`
- [x] `GOOGLE_GENERATIVE_AI_API_KEY` configured in Vercel Project Environment Variables (Root Directory: `web`)
- [x] `/health` service diagnostics route deployed (`force-dynamic` with 4s timeout fallback)
- [x] Route error boundaries (`app/error.tsx`, `app/chat/error.tsx`) and chat retry banner verified

**Sign-off:** Verified live production deployment (`https://kabisado.vercel.app/`) and `/health` (`System Health: Normal`, `AI Provider Config: Configured`) on **2026-12-12**.

### Fail-Safe Error Handling
- **Chat Stream Failure / 429 / Abort:** `ChatErrorBanner` announces errors via `role="alert"`, parses structured JSON errors, and offers a debounced one-click retry (`regenerate()`) scoped to the failed turn.
- **Malformed Input / Oversized Requests:** `/api/chat` validates requests with Zod (max 50 messages) returning HTTP `400`; `/api/parse-pdf` validates `.pdf` MIME/extension, 10 MB limit, and scanned/empty PDFs (HTTP `422`).
- **Offline Review & Validation States:** `OfflineBanner` announces connectivity loss via `role="status"` while keeping locally saved SM-2 flashcards and quizzes usable, and `PdfUploader` rejects invalid non-PDF files cleanly inline via `role="alert"`.
- **Route Crashes & Safari Storage:** `app/error.tsx` and `app/chat/error.tsx` allow session recovery; all `localStorage` and IndexedDB operations sit inside defensive `try/catch` guards.

![Fail-safe offline status banner and invalid PDF validation alert in Kabisado Chat](docs/evidence/error-states-offline-pdf.png)

### Monitoring & Rollback Plan
- **Health Monitoring:** Poll `/health` (returns live API probe status and degraded indicator without crashing).
- **CI Regression Gate:** `.github/workflows/ci.yml` prevents broken code from merging into `main`.
- **Rollback Plan:** In Vercel Deployments, click **Promote to Production** on the previous healthy deployment (instant <10s rollback), or run `git revert <bad-commit> && git push origin main` to trigger a clean rebuild.

---

## Known Limitations & Future Improvements

1. **Browser-Local Storage (`IndexedDB` + `localStorage`):** Uploaded PDF chunks (up to 1,500 chunks in IndexedDB), SM-2 decks, and quiz history live in the user's browser rather than per-user Postgres/Supabase tables, so data does not sync across devices yet.
2. **Scanned Image PDFs:** `/api/parse-pdf` extracts embedded selectable text cleanly via `unpdf`, but image-only scanned PDFs return a helpful `422` message because OCR is not enabled on the serverless free tier.
3. **Lexical BM25 + Chapter Retrieval:** Current RAG uses fast, zero-cost BM25 keyword weighting, chapter/page targeting, and outline extraction rather than dense vector embeddings (`pgvector`), which excels on exact terminology and chapter/page prompts but can miss pure synonyms.
4. **Future Roadmap:** Connect Supabase Auth + `pgvector` + the existing `frontend/` Expo mobile client to sync PDFs, SM-2 schedules, and readiness telemetry across web and iOS/Android.

---

## Capstone Reflection

- **What was hardest and why:** Keeping streaming AI tool calls, React 19 strict hook rules, and accessible UI states aligned. Early on, tool invocations crashed multi-turn conversations when `convertToModelMessages` lacked tool schemas, flashcards rendered answers on top of questions, and Framer Motion `AnimatePresence mode="wait"` stalled headless jsdom tests because exit animations never resolved without a real browser frame loop. Resolving those required treating AI streams and animations as explicit state machines rather than happy-path UI sugar.
- **What I would do differently next time:** Define the strict TypeScript contracts and persistence boundary (`study-store.ts` and Zod tool schemas) on Day 1 instead of starting with mock heuristics (`evaluateStudyReadiness`) and retrofitting real quiz/SM-2 history later. I would also keep a single web/mobile package boundary until the core AI and data flow is proven end-to-end.
- **One surprising lesson:** Running a strict design and accessibility audit (`web-design-guidelines` + React 19 ESLint) exposed silent failures that looked "fine" visually on desktop dark mode—like undefined `--muted-foreground` CSS tokens making chat skeletons invisible, a dark hamburger icon blending into a dark header in light mode, and a global `transition: all` rule fighting Framer Motion springs. Writing RTL tests strictly with role and label queries caught accessibility bugs automatically and made refactoring components fearless.
