import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Eye,
  Gauge,
  HelpCircle,
  Layers,
  Mic,
  Plus,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { ChunkItem, FluencyRating } from '../types/chunk';
import { isDue, sortPracticeQueue } from '../lib/srs';
import { buildFirstLetterHint, splitSentenceByChunk } from '../lib/highlight';
import { isSpeechSupported, speakEnglish, stopSpeech } from '../lib/speech';

type PracticeScope = 'studying-due' | 'studying-all' | 'vault';

interface PracticeViewProps {
  chunks: ChunkItem[];
  topics: string[];
  shortcutsDisabled: boolean;
  onRate: (id: string, rating: FluencyRating) => void;
  onPickNewBatch: (count?: number) => void;
  onOpenAdd: () => void;
  onGoLibrary: (filter?: 'all' | 'studying' | 'backlog' | 'mastered') => void;
}

const REGISTER_LABEL: Record<ChunkItem['register'], string> = {
  casual: 'Thân mật',
  neutral: 'Thông dụng',
  formal: 'Trang trọng',
};

export function PracticeView({
  chunks,
  topics,
  shortcutsDisabled,
  onRate,
  onPickNewBatch,
  onOpenAdd,
  onGoLibrary,
}: PracticeViewProps) {
  const [scope, setScope] = useState<PracticeScope>('studying-due');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [initialQueueSize, setInitialQueueSize] = useState<number>(0);
  const [completedCount, setCompletedCount] = useState<number>(0);
  const [fluentCount, setFluentCount] = useState<number>(0);
  const [revealed, setRevealed] = useState<boolean>(false);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [speakingMode, setSpeakingMode] = useState<'none' | 'normal' | 'slow' | 'chunk'>('none');

  const speechAvailable = useMemo(() => isSpeechSupported(), []);

  const chunkMap = useMemo(() => {
    const map = new Map<string, ChunkItem>();
    for (const c of chunks) map.set(c.id, c);
    return map;
  }, [chunks]);

  const studyingCount = useMemo(() => chunks.filter((c) => c.studying).length, [chunks]);
  const dueStudyingCount = useMemo(
    () => chunks.filter((c) => c.studying && isDue(c)).length,
    [chunks]
  );
  const backlogCount = chunks.length - studyingCount;

  const buildQueue = useCallback(
    (nextScope: PracticeScope, nextTopic: string, shuffle = false) => {
      stopSpeech();
      setSpeakingMode('none');
      const now = Date.now();
      let filtered = chunks.filter((c) =>
        nextTopic === 'all' ? true : c.topic === nextTopic
      );
      if (nextScope === 'studying-due') {
        filtered = filtered.filter((c) => c.studying && isDue(c, now));
      } else if (nextScope === 'studying-all') {
        filtered = filtered.filter((c) => c.studying);
      }
      const ordered = shuffle
        ? [...filtered].sort(() => Math.random() - 0.5)
        : sortPracticeQueue(filtered, now);

      setQueueIds(ordered.map((c) => c.id));
      setInitialQueueSize(ordered.length);
      setCompletedCount(0);
      setFluentCount(0);
      setRevealed(false);
      setShowHint(false);
    },
    [chunks]
  );

  // Build initial queue when scope or topic changes
  useEffect(() => {
    buildQueue(scope, selectedTopic, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, selectedTopic]);

  // Auto-populate queue if user just added/activated studying chunks while queue was empty
  useEffect(() => {
    if (queueIds.length === 0 && dueStudyingCount > 0 && scope === 'studying-due') {
      buildQueue(scope, selectedTopic, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studyingCount]);

  // Clean up any deleted IDs from the active queue
  const activeQueue = useMemo(
    () => queueIds.filter((id) => chunkMap.has(id)),
    [queueIds, chunkMap]
  );

  const currentChunk = activeQueue.length > 0 ? chunkMap.get(activeQueue[0]) ?? null : null;

  const handleSpeak = useCallback(
    (text: string, rate: number, mode: 'normal' | 'slow' | 'chunk') => {
      if (!speechAvailable) return;
      setSpeakingMode(mode);
      speakEnglish(text, rate, () => setSpeakingMode('none'));
    },
    [speechAvailable]
  );

  const handleRate = useCallback(
    (rating: FluencyRating) => {
      if (!currentChunk) return;
      stopSpeech();
      setSpeakingMode('none');

      onRate(currentChunk.id, rating);

      setQueueIds((prev) => {
        const rest = prev.slice(1);
        if (rating === 'again') {
          // Re-queue near the end so user speaks it again before finishing
          return [...rest, currentChunk.id];
        }
        return rest;
      });

      if (rating !== 'again') {
        setCompletedCount((c) => c + 1);
      }
      if (rating === 'fluent') {
        setFluentCount((c) => c + 1);
      }

      setRevealed(false);
      setShowHint(false);
    },
    [currentChunk, onRate]
  );

  // Keyboard shortcuts for hands-free speaking flow
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (shortcutsDisabled || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!currentChunk) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (!revealed) {
          setRevealed(true);
        }
        return;
      }

      if (!revealed && (e.key === 'h' || e.key === 'H')) {
        e.preventDefault();
        setShowHint((v) => !v);
        return;
      }

      if (revealed) {
        if (e.key === '1') {
          e.preventDefault();
          handleRate('again');
        } else if (e.key === '2') {
          e.preventDefault();
          handleRate('hesitant');
        } else if (e.key === '3') {
          e.preventDefault();
          handleRate('fluent');
        } else if (e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          handleSpeak(currentChunk.enExample, 1.0, 'normal');
        } else if (e.key === 's' || e.key === 'S') {
          e.preventDefault();
          handleSpeak(currentChunk.enExample, 0.75, 'slow');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentChunk, handleRate, handleSpeak, revealed, shortcutsDisabled]);

  useEffect(() => {
    return () => stopSpeech();
  }, []);

  const progressPercent =
    initialQueueSize > 0
      ? Math.min(100, Math.round((completedCount / initialQueueSize) * 100))
      : 0;

  return (
    <section className="mx-auto w-full max-w-2xl space-y-6">
      {/* Top Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
          <button
            type="button"
            onClick={() => setScope('studying-due')}
            className={`min-h-[38px] rounded-lg px-3 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              scope === 'studying-due'
                ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Cần ôn ({dueStudyingCount})
          </button>
          <button
            type="button"
            onClick={() => setScope('studying-all')}
            className={`min-h-[38px] rounded-lg px-3 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              scope === 'studying-all'
                ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Đang học ({studyingCount})
          </button>
          <button
            type="button"
            onClick={() => setScope('vault')}
            className={`min-h-[38px] rounded-lg px-3 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              scope === 'vault'
                ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Cả kho ({chunks.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="practice-topic" className="sr-only">
            Lọc theo chủ đề
          </label>
          <select
            id="practice-topic"
            value={selectedTopic}
            onChange={(e) => setSelectedTopic(e.target.value)}
            className="h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] cursor-pointer"
          >
            <option value="all">Mọi chủ đề</option>
            {topics.map((topic) => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => buildQueue(scope, selectedTopic, true)}
            aria-label="Xáo trộn thứ tự thẻ"
            title="Xáo trộn thẻ"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Shuffle className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Empty Library */}
      {chunks.length === 0 ? (
        <div className="card-surface rounded-3xl p-8 text-center sm:p-12">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
            <Layers className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="font-heading text-xl font-bold text-[var(--text-primary)]">
            Chưa có chunk nào để luyện nói
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
            Thêm cụm từ giao tiếp đầu tiên kèm một ví dụ tiếng Việt để bắt đầu luyện bật phản xạ nói hàng ngày.
          </p>
          <button
            type="button"
            onClick={onOpenAdd}
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)] cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Thêm chunk đầu tiên</span>
          </button>
        </div>
      ) : !currentChunk ? (
        /* Session Complete or Nothing Due */
        <div className="card-surface rounded-3xl p-8 text-center animate-reveal sm:p-12">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/12 text-[var(--color-fluent)]">
            <Sparkles className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-[var(--text-primary)]">
            {completedCount > 0
              ? 'Hoàn thành phiên luyện nói!'
              : studyingCount === 0
                ? 'Chưa có chunk nào trong danh sách Đang học'
                : 'Hôm nay bạn đã ôn hết bộ Đang học'}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
            {completedCount > 0
              ? `Bạn vừa luyện nói xong ${completedCount} chunk (${fluentCount} cụm bật ra trôi chảy). Bạn có thể lấy thêm cụm mới từ kho hoặc nghỉ ngơi.`
              : studyingCount === 0
                ? 'Hãy chọn 5–10 cụm từ trong Kho Chunk đưa vào Đang học để tập trung luyện nói thật chắc từng đợt.'
                : `Bộ Đang học (${studyingCount} cụm) đã ôn xong hôm nay. Bạn có thể lấy thêm 5 cụm mới từ kho hoặc ôn lại bộ đang học.`}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {backlogCount > 0 && (
              <button
                type="button"
                onClick={() => onPickNewBatch(5)}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)] cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Lấy nhanh {Math.min(5, backlogCount)} chunk mới</span>
              </button>
            )}
            {studyingCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (scope === 'studying-due') {
                    setScope('studying-all');
                  } else {
                    buildQueue(scope, selectedTopic, true);
                  }
                }}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Ôn lại bộ Đang học</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onGoLibrary('backlog')}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <span>Chọn từ Kho ({backlogCount} chưa học)</span>
            </button>
          </div>
        </div>
      ) : (
        /* Active Speaking Card */
        <div className="space-y-4">
          {/* Progress Bar */}
          <div className="flex items-center justify-between gap-4 px-1">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <div
                className="h-full rounded-full bg-[var(--color-primary)] transition-all duration-300 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="tabular-nums text-xs font-semibold text-[var(--text-muted)]">
              {Math.min(completedCount + 1, Math.max(initialQueueSize, 1))} / {Math.max(initialQueueSize, 1)}
            </span>
          </div>

          <article className="card-surface overflow-hidden rounded-3xl">
            {/* Card Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-6 py-4 sm:px-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-[var(--color-primary-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--color-primary)]">
                  {currentChunk.topic}
                </span>
                <span className="rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
                  {REGISTER_LABEL[currentChunk.register]}
                </span>
              </div>

              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                <Mic className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
                <span>Tự nói thành tiếng</span>
              </span>
            </div>

            {/* Card Body */}
            <div className="p-6 sm:p-8">
              {/* Vietnamese Situational Prompt */}
              <div className={revealed ? 'opacity-80 transition-opacity' : ''}>
                <p className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                  Tình huống tiếng Việt
                </p>
                <p
                  className={`font-heading mt-2.5 leading-relaxed text-[var(--text-primary)] ${
                    revealed ? 'text-lg font-semibold' : 'text-2xl font-bold sm:text-[1.7rem]'
                  }`}
                >
                  “{currentChunk.viPrompt}”
                </p>
              </div>

              {/* Front state controls */}
              {!revealed ? (
                <div className="mt-8 space-y-5">
                  {showHint && (
                    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3 animate-reveal">
                      <span className="text-xs font-medium text-[var(--text-muted)]">
                        Gợi ý chunk:
                      </span>
                      <p className="mt-1 font-mono text-base font-semibold tracking-wider text-[var(--text-primary)]">
                        {buildFirstLetterHint(currentChunk.chunk)}
                      </p>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowHint((v) => !v)}
                      className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <HelpCircle className="h-4 w-4" aria-hidden="true" />
                      <span>{showHint ? 'Ẩn gợi ý' : 'Gợi ý chữ đầu'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRevealed(true)}
                      className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--color-primary-hover)] active:scale-[0.99] cursor-pointer sm:flex-none"
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      <span>Xem đáp án</span>
                      <kbd className="ml-1 hidden rounded-md bg-white/20 px-1.5 py-0.5 font-sans text-[11px] font-medium text-white sm:inline">
                        Space
                      </kbd>
                    </button>
                  </div>
                </div>
              ) : (
                /* Back state: English sentence + chunk highlight + audio + SRS rating */
                <div className="mt-6 space-y-6 border-t border-[var(--border-subtle)] pt-6 animate-reveal">
                  <div>
                    <p className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                      Câu giao tiếp tự nhiên
                    </p>
                    <p className="mt-2.5 text-xl leading-relaxed font-medium text-[var(--text-primary)] sm:text-2xl">
                      {splitSentenceByChunk(currentChunk.enExample, currentChunk.chunk).map(
                        (part, idx) =>
                          part.highlight ? (
                            <mark key={idx} className="chunk-highlight">
                              {part.text}
                            </mark>
                          ) : (
                            <span key={idx}>{part.text}</span>
                          )
                      )}
                    </p>
                  </div>

                  {/* Chunk details */}
                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-heading text-base font-bold text-[var(--text-primary)]">
                          {currentChunk.chunk}
                        </span>
                        {currentChunk.viMeaning && (
                          <span className="text-sm text-[var(--text-secondary)]">
                            — {currentChunk.viMeaning}
                          </span>
                        )}
                      </div>

                      {speechAvailable && (
                        <button
                          type="button"
                          onClick={() => handleSpeak(currentChunk.chunk, 0.95, 'chunk')}
                          className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                            speakingMode === 'chunk'
                              ? 'bg-[var(--color-primary)] text-white'
                              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Nghe cụm</span>
                        </button>
                      )}
                    </div>

                    {currentChunk.note && (
                      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                        {currentChunk.note}
                      </p>
                    )}
                  </div>

                  {/* Audio playback bar */}
                  {speechAvailable && (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => handleSpeak(currentChunk.enExample, 1.0, 'normal')}
                        className={`inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors cursor-pointer ${
                          speakingMode === 'normal'
                            ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                        <span>Nghe cả câu</span>
                        <kbd className="hidden rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] text-[var(--text-muted)] sm:inline">
                          R
                        </kbd>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSpeak(currentChunk.enExample, 0.75, 'slow')}
                        className={`inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors cursor-pointer ${
                          speakingMode === 'slow'
                            ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Gauge className="h-4 w-4" aria-hidden="true" />
                        <span>Đọc chậm 0.75x</span>
                        <kbd className="hidden rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] text-[var(--text-muted)] sm:inline">
                          S
                        </kbd>
                      </button>
                    </div>
                  )}

                  {/* Fluency Rating */}
                  <div className="pt-2">
                    <p className="mb-3 text-xs font-medium text-[var(--text-muted)]">
                      Vừa rồi bạn nói câu này trôi chảy ở mức nào?
                    </p>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <button
                        type="button"
                        onClick={() => handleRate('again')}
                        className="flex min-h-[52px] items-center justify-between rounded-xl border border-rose-500/25 bg-rose-500/8 px-4 py-2.5 text-left transition-colors hover:bg-rose-500/15 active:scale-[0.99] cursor-pointer sm:flex-col sm:items-center sm:justify-center sm:text-center"
                      >
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-[var(--color-hard)]">
                          <RotateCcw className="h-4 w-4" aria-hidden="true" />
                          <span>Chưa bật ra</span>
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">
                          Lặp lại lượt này · <kbd className="font-semibold">1</kbd>
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRate('hesitant')}
                        className="flex min-h-[52px] items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-left transition-colors hover:bg-amber-500/18 active:scale-[0.99] cursor-pointer sm:flex-col sm:items-center sm:justify-center sm:text-center"
                      >
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-[var(--color-hesitant)]">
                          <RefreshCw className="h-4 w-4" aria-hidden="true" />
                          <span>Hơi khựng</span>
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">
                          2–3 ngày sau · <kbd className="font-semibold">2</kbd>
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRate('fluent')}
                        className="flex min-h-[52px] items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-left transition-colors hover:bg-emerald-500/18 active:scale-[0.99] cursor-pointer sm:flex-col sm:items-center sm:justify-center sm:text-center"
                      >
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-[var(--color-fluent)]">
                          <Check className="h-4 w-4" aria-hidden="true" />
                          <span>Trôi chảy</span>
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">
                          Giãn lịch ôn · <kbd className="font-semibold">3</kbd>
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </article>

          {/* Subtle keyboard hint footer on desktop */}
          <p className="hidden text-center text-xs text-[var(--text-muted)] sm:block">
            Phím tắt: <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-sans">Space</kbd> xem đáp án ·{' '}
            <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-sans">H</kbd> gợi ý ·{' '}
            <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-sans">R</kbd> nghe ·{' '}
            <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-sans">1</kbd>
            <kbd className="ml-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-sans">2</kbd>
            <kbd className="ml-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-sans">3</kbd> chấm mức độ
          </p>
        </div>
      )}
    </section>
  );
}
