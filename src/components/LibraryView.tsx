import { useEffect, useMemo, useState } from 'react';
import {
  BookmarkCheck,
  BookmarkPlus,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import type { ChunkItem } from '../types/chunk';
import { formatNextReview, getChunkStatus, isDue } from '../lib/srs';
import { splitSentenceByChunk } from '../lib/highlight';
import { isSpeechSupported, speakEnglish } from '../lib/speech';

export type StatusFilter = 'all' | 'studying' | 'backlog' | 'mastered';

interface LibraryViewProps {
  chunks: ChunkItem[];
  topics: string[];
  initialStatusFilter?: StatusFilter;
  onEdit: (chunk: ChunkItem) => void;
  onDelete: (chunk: ChunkItem) => void;
  onToggleStudying: (chunk: ChunkItem) => void;
  onOpenAdd: () => void;
}

const REGISTER_LABEL: Record<ChunkItem['register'], string> = {
  casual: 'Thân mật',
  neutral: 'Thông dụng',
  formal: 'Trang trọng',
};

export function LibraryView({
  chunks,
  topics,
  initialStatusFilter,
  onEdit,
  onDelete,
  onToggleStudying,
  onOpenAdd,
}: LibraryViewProps) {
  const [query, setQuery] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(initialStatusFilter ?? 'all');
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => {
    if (initialStatusFilter) {
      setStatusFilter(initialStatusFilter);
    }
  }, [initialStatusFilter]);

  const speechAvailable = useMemo(() => isSpeechSupported(), []);

  const filteredChunks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return chunks
      .filter((item) => {
        if (selectedTopic !== 'all' && item.topic !== selectedTopic) return false;
        if (statusFilter === 'studying' && !item.studying) return false;
        if (statusFilter === 'backlog' && item.studying) return false;
        if (statusFilter === 'mastered' && getChunkStatus(item) !== 'mastered') return false;
        if (!q) return true;
        return (
          item.chunk.toLowerCase().includes(q) ||
          item.viPrompt.toLowerCase().includes(q) ||
          item.enExample.toLowerCase().includes(q) ||
          (item.viMeaning?.toLowerCase().includes(q) ?? false) ||
          (item.note?.toLowerCase().includes(q) ?? false) ||
          item.topic.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.studying !== b.studying) return a.studying ? -1 : 1;
        return b.createdAt - a.createdAt;
      });
  }, [chunks, query, selectedTopic, statusFilter]);

  const stats = useMemo(() => {
    const studying = chunks.filter((c) => c.studying).length;
    const backlog = chunks.length - studying;
    const mastered = chunks.filter((c) => getChunkStatus(c) === 'mastered').length;
    return { total: chunks.length, studying, backlog, mastered };
  }, [chunks]);

  const handlePlay = (item: ChunkItem) => {
    if (!speechAvailable) return;
    setSpeakingId(item.id);
    speakEnglish(item.enExample, 1.0, () => setSpeakingId(null));
  };

  return (
    <section className="space-y-6">
      {/* Header & Search */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Kho Chunk & Collocation
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            <span className="tabular-nums font-semibold text-[var(--color-primary)]">
              {stats.studying}
            </span>{' '}
            đang học ·{' '}
            <span className="tabular-nums font-semibold text-[var(--text-primary)]">
              {stats.backlog}
            </span>{' '}
            chưa học ·{' '}
            <span className="tabular-nums font-semibold text-[var(--color-fluent)]">
              {stats.mastered}
            </span>{' '}
            trôi chảy
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <label htmlFor="library-search" className="sr-only">
            Tìm kiếm chunk hoặc ví dụ tiếng Việt
          </label>
          <input
            id="library-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm chunk, nghĩa, tình huống..."
            className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pr-9 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors focus:border-[var(--color-primary)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Filters Row */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Topic Pills */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Lọc theo chủ đề">
            <button
              type="button"
              onClick={() => setSelectedTopic('all')}
              className={`min-h-[36px] rounded-xl px-3 text-xs font-semibold transition-colors cursor-pointer ${
                selectedTopic === 'all'
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              Tất cả
            </button>
            {topics.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => setSelectedTopic(topic)}
                className={`min-h-[36px] rounded-xl px-3 text-xs font-medium transition-colors cursor-pointer ${
                  selectedTopic === topic
                    ? 'bg-[var(--color-primary)] text-white font-semibold'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {topic}
              </button>
            ))}
          </div>

          {/* Status Filter */}
          <div className="inline-flex flex-wrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
            {(
              [
                ['all', `Tất cả (${stats.total})`],
                ['studying', `Đang học (${stats.studying})`],
                ['backlog', `Chưa học (${stats.backlog})`],
                ['mastered', `Trôi chảy (${stats.mastered})`],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStatusFilter(val)}
                className={`min-h-[32px] rounded-lg px-2.5 text-xs font-medium transition-colors cursor-pointer ${
                  statusFilter === val
                    ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {filteredChunks.length === 0 ? (
        <div className="card-surface rounded-3xl p-10 text-center">
          <p className="font-heading text-lg font-semibold text-[var(--text-primary)]">
            Không tìm thấy chunk nào khớp bộ lọc
          </p>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Thử xóa bộ lọc hiện tại hoặc thêm một cụm giao tiếp mới vào kho của bạn.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {(query || selectedTopic !== 'all' || statusFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSelectedTopic('all');
                  setStatusFilter('all');
                }}
                className="h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAdd}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-primary-hover)] cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Thêm chunk mới</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredChunks.map((item) => {
            const status = getChunkStatus(item);
            const dueNow = isDue(item);
            return (
              <article
                key={item.id}
                className="card-surface-interactive flex flex-col justify-between rounded-2xl p-5"
              >
                <div className="space-y-3">
                  {/* Top Row: Chunk + Quick Actions */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-heading text-lg font-bold tracking-tight text-[var(--text-primary)] break-words">
                        {item.chunk}
                      </h2>
                      {item.viMeaning && (
                        <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
                          {item.viMeaning}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {speechAvailable && (
                        <button
                          type="button"
                          onClick={() => handlePlay(item)}
                          aria-label={`Nghe câu mẫu cho ${item.chunk}`}
                          title="Nghe phát âm"
                          className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                            speakingId === item.id
                              ? 'bg-[var(--color-primary)] text-white'
                              : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--color-primary)]'
                          }`}
                        >
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        aria-label={`Chỉnh sửa ${item.chunk}`}
                        title="Chỉnh sửa"
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item)}
                        aria-label={`Xóa ${item.chunk}`}
                        title="Xóa"
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-rose-500/10 hover:text-[var(--color-hard)] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Vietnamese Prompt */}
                  <div className="rounded-xl bg-[var(--bg-subtle)]/75 px-3.5 py-2.5">
                    <p className="text-[11px] font-semibold tracking-wide text-[var(--text-muted)] uppercase">
                      Tình huống gợi mở
                    </p>
                    <p className="mt-0.5 text-sm leading-relaxed font-medium text-[var(--text-primary)]">
                      “{item.viPrompt}”
                    </p>
                  </div>

                  {/* Highlighted English Example */}
                  <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                    {splitSentenceByChunk(item.enExample, item.chunk).map((part, idx) =>
                      part.highlight ? (
                        <mark key={idx} className="chunk-highlight">
                          {part.text}
                        </mark>
                      ) : (
                        <span key={idx}>{part.text}</span>
                      )
                    )}
                  </p>

                  {item.note && (
                    <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                      Ghi chú: {item.note}
                    </p>
                  )}
                </div>

                {/* Card Footer Meta */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-[var(--color-primary-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-primary)]">
                      {item.topic}
                    </span>
                    <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                      {REGISTER_LABEL[item.register]}
                    </span>
                    {item.studying && (
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                          status === 'mastered'
                            ? 'text-[var(--color-fluent)]'
                            : dueNow
                              ? 'text-[var(--color-primary)]'
                              : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {status === 'mastered' ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Trôi chảy</span>
                          </>
                        ) : status === 'new' ? (
                          <>
                            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Cần ôn</span>
                          </>
                        ) : (
                          <>
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{formatNextReview(item.nextReviewAt)}</span>
                          </>
                        )}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleStudying(item)}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                      item.studying
                        ? 'bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)]'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]'
                    }`}
                  >
                    {item.studying ? (
                      <>
                        <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Đang học</span>
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Học từ này</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
