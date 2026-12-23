# ChunkFlow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build ChunkFlow, a clean local-first React + Vite + Tailwind web app to save everyday English speaking chunks/collocations and practice Active Speaking Recall via Vietnamese situational prompts.

**Architecture:** Pure client-side React 19 + TypeScript SPA backed by `localStorage` with JSON Export/Import backup. Core domain logic (SRS scheduling, inline chunk highlighting/hint generation, and storage validation) lives in pure TypeScript modules under `src/lib/` covered by Vitest unit tests, cleanly separated from the `ui-ux-pro-max` React UI components. Vite builds both a standard static deploy bundle (`dist/` for Vercel/Netlify/GitHub Pages + PWA) and a single-file offline HTML bundle (`dist-single/`).

**Tech Stack:** React 19, TypeScript, Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`, `vite-plugin-singlefile`, Vitest, Web Speech API (`speechSynthesis`).

**Spec:** [chunkflow-design.md](file:///C:/Users/PC/.gemini/antigravity/brain/0222b624-4108-415a-a64f-a1aea016c860/chunkflow-design.md)

## Global Constraints

- Project root: `C:\Users\PC\.gemini\antigravity\scratch\chunkflow`
- Visual system (`ui-ux-pro-max`): Light default (`#FAF9F6` canvas, `#FFFFFF` card, `#E7E5E4` border, `#18181B` ink, `#52525B` muted, `#4F46E5` primary indigo, `#FEF3C7`/`#92400E` amber chunk highlight, `#16A34A` emerald fluent); Dark mode (`#0F172A` canvas, `#1E293B` card, `#334155` border, `#F8FAFC`/`#94A3B8` text, `#818CF8` primary, `#451A03`/`#FCD34D` chunk highlight).
- Fonts: `Plus Jakarta Sans` (headings/UI) + `Inter` (body) with `display=swap` and `tabular-nums` on counters.
- Icons: `lucide-react` SVG icons only — zero emojis anywhere in UI chrome.
- Accessibility & UX: 4.5:1+ contrast, 44x44px minimum touch targets, visible focus rings, `prefers-reduced-motion` support, IME-safe `Enter` handling (`e.nativeEvent.isComposing`), keyboard shortcuts disabled while typing in inputs/modals.
- Zero-cmd access: Static `dist/` build + PWA `manifest.json` + `npm run build:single` single-file HTML build.

## Review Focus

- **Case-insensitive & punctuation-adjacent chunk highlighting:** If a user saves chunk `snowed under` and writes `"I'm SNOWED UNDER!"` or a chunk with regex metacharacters like `at the end of the day (anyway)`, highlighting must not crash or miss the match.
- **Corrupted or partial JSON import / `localStorage`:** Invalid JSON, missing required fields, or malformed dates must return a clear Vietnamese error message without wiping existing saved chunks.
- **Keyboard shortcuts colliding with form typing or Vietnamese IME:** Pressing `Space`, `1`, `2`, `3`, `R`, `S` while focused in Search, Add/Edit modal, or Backup modal must NOT trigger practice card actions.
- **Re-queuing `"again"` (`Chưa bật ra`) in Practice session:** Rating a card `again` must keep it in the current session queue (not drop it immediately) while setting its next review interval to 1 day.
- **Web Speech API unavailable or rapid replay:** If `window.speechSynthesis` is missing or the user clicks `Nghe`/`Chậm` repeatedly, it must cancel prior utterance cleanly without throwing.

---

### Task 1: Project Scaffold, Design Tokens & Core Domain Logic (TDD)

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `public/manifest.json`, `public/icon.svg`, `src/index.css`, `src/main.tsx`
- Create: `src/types/chunk.ts`, `src/lib/srs.ts`, `src/lib/highlight.ts`, `src/lib/storage.ts`, `src/lib/speech.ts`
- Test: `src/lib/__tests__/srs.test.ts`, `src/lib/__tests__/highlight.test.ts`, `src/lib/__tests__/storage.test.ts`

**Interfaces:**
- Produces:
  - `ChunkItem`, `Register` (`'casual' | 'neutral' | 'formal'`), `FluencyRating` (`'again' | 'hesitant' | 'fluent'`), `ChunkStatus` (`'new' | 'learning' | 'mastered'`) in `src/types/chunk.ts`
  - `applyFluencyRating(item: ChunkItem, rating: FluencyRating, now?: number): ChunkItem`, `isDue(item: ChunkItem, now?: number): boolean`, `getChunkStatus(item: ChunkItem): ChunkStatus`, `sortPracticeQueue(items: ChunkItem[], now?: number): ChunkItem[]` in `src/lib/srs.ts`
  - `splitSentenceByChunk(sentence: string, chunk: string): Array<{ text: string; highlight: boolean }>`, `buildFirstLetterHint(chunk: string): string` in `src/lib/highlight.ts`
  - `loadChunks(seed: ChunkItem[]): ChunkItem[]`, `saveChunks(chunks: ChunkItem[]): void`, `exportChunksJson(chunks: ChunkItem[]): string`, `parseImportedJson(raw: string): { ok: true; chunks: ChunkItem[] } | { ok: false; error: string }` in `src/lib/storage.ts`
  - `speakEnglish(text: string, rate?: number, onEnd?: () => void): boolean`, `stopSpeech(): void`, `isSpeechSupported(): boolean` in `src/lib/speech.ts`

- [ ] **Step 1: Initialize project config (`package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, PWA files, `src/index.css`) and install dependencies**
  - Run `npm install` in `C:\Users\PC\.gemini\antigravity\scratch\chunkflow`.
  - Verify `npx vitest --version` succeeds.

- [ ] **Step 2: Write failing unit tests for `srs.ts`, `highlight.ts`, and `storage.ts`**
  - `srs.test.ts`:
    - `applyFluencyRating` with `'again'` resets `intervalDays = 1`, `streak = 0`, increments `reviewCount`.
    - `applyFluencyRating` with `'hesitant'` sets `intervalDays = 2` (or `3` if previously >= 2).
    - `applyFluencyRating` with `'fluent'` progresses `4 -> 7 -> 14 -> 30` days and sets `getChunkStatus` to `'mastered'` once `streak >= 3` or `intervalDays >= 14`.
    - `isDue` returns `true` when `nextReviewAt <= now`.
  - `highlight.test.ts`:
    - `splitSentenceByChunk("To be honest, I'm SNOWED UNDER!", "snowed under")` splits into 3 segments with middle `highlight: true`.
    - Handles regex special chars in chunk (`"at the end of the day (anyway)"`) without throwing.
    - `buildFirstLetterHint("snowed under")` returns `"s_____ u____"`.
  - `storage.test.ts`:
    - `exportChunksJson` + `parseImportedJson` round-trips valid chunks.
    - `parseImportedJson` returns `{ ok: false, error: ... }` on invalid JSON or missing required fields (`chunk`, `viPrompt`, `enExample`).

- [ ] **Step 3: Run tests to verify they fail**
  - Run: `npx vitest run`
  - Expected: FAIL (modules not implemented yet).

- [ ] **Step 4: Implement `src/types/chunk.ts`, `src/lib/srs.ts`, `src/lib/highlight.ts`, `src/lib/storage.ts`, `src/lib/speech.ts`**

- [ ] **Step 5: Run tests to verify all pass**
  - Run: `npx vitest run`
  - Expected: All tests PASS.

---

### Task 2: Curated Daily Speaking Seed Data & Layout Shell

**Files:**
- Create: `src/data/seedChunks.ts`
- Create: `src/components/Header.tsx`
- Create: `src/components/Toast.tsx`

**Interfaces:**
- Consumes: `ChunkItem` from `src/types/chunk.ts`
- Produces:
  - `DEFAULT_TOPICS: string[]` (`Small talk`, `Công việc`, `Cảm xúc`, `Từ chối & Lịch sự`, `Ý kiến`, `Đời sống`) and `SEED_CHUNKS: ChunkItem[]` (20 natural daily speaking chunks with rich Vietnamese situational prompts)
  - `Header` component (desktop top bar + mobile bottom navigation bar, due badge, `+ Thêm chunk`, theme toggle, backup button)
  - `Toast` component (`aria-live="polite"`, optional Undo button, 4s auto-dismiss)

- [ ] **Step 1: Author `src/data/seedChunks.ts` with 20 high-frequency conversational chunks**
  - Cover all 6 default topics (`snowed under`, `on the same page`, `ring a bell`, `take a rain check`, `no hard feelings`, `catch up with`, `sleep on it`, `call it a day`, `hit the spot`, `keep someone posted`, etc.) with natural Vietnamese speaking prompts.

- [ ] **Step 2: Build `src/components/Header.tsx` and `src/components/Toast.tsx`**
  - Strictly Lucide SVG icons, 44x44px minimum touch targets, semantic labels, responsive desktop header + mobile bottom nav.

---

### Task 3: Active Speaking Recall Practice View

**Files:**
- Create: `src/components/PracticeView.tsx`

**Interfaces:**
- Consumes: `ChunkItem`, `FluencyRating` (`src/types/chunk.ts`), `isDue`, `sortPracticeQueue` (`src/lib/srs.ts`), `splitSentenceByChunk`, `buildFirstLetterHint` (`src/lib/highlight.ts`), `speakEnglish`, `stopSpeech`, `isSpeechSupported` (`src/lib/speech.ts`)
- Produces: `PracticeView` component taking `{ chunks, onRate, onOpenAdd }`

- [ ] **Step 1: Implement `PracticeView.tsx`**
  - Filter bar: `Cần ôn hôm nay` (default) / `Tất cả` + topic selector.
  - Front card: topic + register pill, tabular progress counter, large Vietnamese situational prompt, optional `Gợi ý chữ cái đầu` toggle, `Xem đáp án (Space)` primary CTA.
  - Back card: English example with amber-highlighted target chunk, chunk badge + concise Vietnamese meaning + usage note, `Nghe (R)` (`1.0x`) and `Chậm (S)` (`0.75x`) audio buttons with active speaking state, 3 fluency rating buttons (`1 · Chưa bật ra`, `2 · Hơi khựng`, `3 · Trôi chảy`).
  - Re-queue `'again'` cards at the end of the active session queue while calling `onRate(id, rating)` to persist SRS state.
  - Global keyboard listener (`Space`, `1`, `2`, `3`, `R`, `S`) that ignores events when `modalOpen` or when focus is inside `INPUT`/`TEXTAREA`/`SELECT` or `isComposing`.
  - Calm Session Complete screen and empty-due state with quick switch to `Ôn tất cả`.

---

### Task 4: Chunk Library, Add/Edit Modal, Backup Modal & App Integration

**Files:**
- Create: `src/components/LibraryView.tsx`
- Create: `src/components/ChunkModal.tsx`
- Create: `src/components/BackupModal.tsx`
- Create: `src/App.tsx`

**Interfaces:**
- Consumes: `ChunkItem`, `Register` (`src/types/chunk.ts`), `getChunkStatus`, `isDue` (`src/lib/srs.ts`), `splitSentenceByChunk` (`src/lib/highlight.ts`), `loadChunks`, `saveChunks`, `exportChunksJson`, `parseImportedJson` (`src/lib/storage.ts`), `speakEnglish` (`src/lib/speech.ts`), `SEED_CHUNKS`, `DEFAULT_TOPICS` (`src/data/seedChunks.ts`), `Header`, `Toast`, `PracticeView`
- Produces: Complete integrated `App.tsx`

- [ ] **Step 1: Build `src/components/LibraryView.tsx`**
  - Instant search input (matches chunk, Vietnamese prompt, meaning, notes), topic filter chips, status filter (`Tất cả`, `Cần ôn`, `Đã thuộc`).
  - Responsive 1–2 column card grid with highlighted English example, Vietnamese prompt preview, inline audio playback button, status badge, Edit & Delete actions.

- [ ] **Step 2: Build `src/components/ChunkModal.tsx`**
  - Accessible dialog with Escape close, focus management, visible labels, required markers, validation on submit & blur (keeping user input intact on error), live preview of how the chunk highlights inside `enExample`, topic presets + custom topic input, register selector (`Casual` / `Neutral` / `Formal`).

- [ ] **Step 3: Build `src/components/BackupModal.tsx`**
  - 1-click Export `.json` download, Import `.json` file picker with Merge vs Replace mode and inline error/success feedback, plus concise Vietnamese instructions on deploying via Netlify Drop or bookmarking the single-file HTML.

- [ ] **Step 4: Wire `src/App.tsx` & `src/main.tsx`**
  - Persist chunks to `localStorage`, theme (`light`/`dark`) to `localStorage` + `document.documentElement.classList`, undoable delete with 4s Undo toast, modal state locking Practice keyboard shortcuts.

---

### Task 5: Verification, Dual Builds (Static + Single-File HTML) & Browser QA

**Files:**
- Verify all files in `C:\Users\PC\.gemini\antigravity\scratch\chunkflow`

- [ ] **Step 1: Run full unit test suite & TypeScript check**
  - Run: `npx vitest run && npx tsc --noEmit`
  - Expected: All tests PASS, zero TypeScript errors.

- [ ] **Step 2: Run both production builds**
  - Run: `npm run build && npm run build:single`
  - Expected: `dist/` (ready for Vercel/Netlify/GitHub Pages) and `dist-single/index.html` (standalone bookmarked HTML) both succeed with zero errors.

- [ ] **Step 3: Live browser verification**
  - Start local Vite preview server and inspect via browser subagent: verify light & dark mode contrast, speaking practice card flip + rating + audio controls, library search/filter, add/edit modal, and responsive layout with zero console errors.
