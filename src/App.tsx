import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChunkFormInput, ChunkItem, FluencyRating } from './types/chunk';
import { DEFAULT_TOPICS, SEED_CHUNKS } from './data/seedChunks';
import { applyFluencyRating, isDue } from './lib/srs';
import { loadChunks, saveChunks } from './lib/storage';
import { Header, type ActiveTab } from './components/Header';
import { PracticeView } from './components/PracticeView';
import { LibraryView, type StatusFilter } from './components/LibraryView';
import { ChunkModal } from './components/ChunkModal';
import { BackupModal } from './components/BackupModal';
import { Toast, type ToastState } from './components/Toast';

const THEME_KEY = 'chunkflow:theme';

function getInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  const saved = window.localStorage.getItem(THEME_KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

export function App() {
  const [chunks, setChunks] = useState<ChunkItem[]>(() => loadChunks(SEED_CHUNKS));
  const [activeTab, setActiveTab] = useState<ActiveTab>('practice');
  const [libraryFilter, setLibraryFilter] = useState<StatusFilter | undefined>(undefined);
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [chunkModalOpen, setChunkModalOpen] = useState(false);
  const [editingChunk, setEditingChunk] = useState<ChunkItem | null>(null);
  const [backupOpen, setBackupOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    saveChunks(chunks);
  }, [chunks]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage error
    }
  }, [theme]);

  const showToast = useCallback(
    (message: string, undo?: { label?: string; onUndo: () => void }) => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({
        id: Date.now(),
        message,
        undoLabel: undo?.label,
        onUndo: undo?.onUndo,
      });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 4500);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const topics = useMemo(() => {
    const set = new Set<string>(DEFAULT_TOPICS);
    for (const c of chunks) {
      if (c.topic.trim()) set.add(c.topic.trim());
    }
    return Array.from(set);
  }, [chunks]);

  const dueCount = useMemo(
    () => chunks.filter((c) => c.studying && isDue(c)).length,
    [chunks]
  );

  const handleRate = useCallback((id: string, rating: FluencyRating) => {
    setChunks((prev) =>
      prev.map((item) => (item.id === id ? applyFluencyRating(item, rating) : item))
    );
  }, []);

  const handleToggleStudying = useCallback(
    (target: ChunkItem) => {
      const nextStudying = !target.studying;
      const now = Date.now();
      setChunks((prev) =>
        prev.map((item) =>
          item.id === target.id
            ? {
                ...item,
                studying: nextStudying,
                nextReviewAt: nextStudying ? Math.min(item.nextReviewAt, now) : item.nextReviewAt,
              }
            : item
        )
      );
      showToast(
        nextStudying
          ? `Đã đưa “${target.chunk}” vào Đang học.`
          : `Đã chuyển “${target.chunk}” về lại Kho.`
      );
    },
    [showToast]
  );

  const handlePickNewBatch = useCallback(
    (count = 5) => {
      const now = Date.now();
      const candidates = chunks.filter((c) => !c.studying).slice(0, count);
      if (candidates.length === 0) return;
      const pickedIds = new Set(candidates.map((c) => c.id));
      setChunks((prev) =>
        prev.map((item) =>
          pickedIds.has(item.id)
            ? { ...item, studying: true, nextReviewAt: now }
            : item
        )
      );
      showToast(`Đã thêm ${candidates.length} chunk mới vào danh sách Đang học.`);
    },
    [chunks, showToast]
  );

  const handleSaveChunk = useCallback(
    (data: ChunkFormInput, editingId?: string) => {
      if (editingId) {
        setChunks((prev) =>
          prev.map((item) => (item.id === editingId ? { ...item, ...data } : item))
        );
        showToast(`Đã cập nhật “${data.chunk}”.`);
      } else {
        const now = Date.now();
        const created: ChunkItem = {
          id: `chunk-${now}-${Math.random().toString(36).slice(2, 7)}`,
          ...data,
          studying: data.studying ?? true,
          createdAt: now,
          reviewCount: 0,
          streak: 0,
          intervalDays: 0,
          nextReviewAt: now,
        };
        setChunks((prev) => [created, ...prev]);
        showToast(`Đã lưu “${data.chunk}” vào kho.`);
      }
    },
    [showToast]
  );

  const handleDeleteChunk = useCallback(
    (target: ChunkItem) => {
      setChunks((prev) => prev.filter((item) => item.id !== target.id));
      showToast(`Đã xóa “${target.chunk}”.`, {
        label: 'Hoàn tác',
        onUndo: () => {
          setChunks((prev) =>
            prev.some((c) => c.id === target.id) ? prev : [target, ...prev]
          );
        },
      });
    },
    [showToast]
  );

  const handleImport = useCallback(
    (imported: ChunkItem[], mode: 'merge' | 'replace') => {
      if (mode === 'replace') {
        setChunks(imported);
        return;
      }
      setChunks((prev) => {
        const existingByKey = new Set(
          prev.map((c) => `${c.chunk.toLowerCase()}::${c.viPrompt.toLowerCase()}`)
        );
        const fresh = imported.filter(
          (c) => !existingByKey.has(`${c.chunk.toLowerCase()}::${c.viPrompt.toLowerCase()}`)
        );
        return [...fresh, ...prev];
      });
    },
    []
  );

  const modalOpen = chunkModalOpen || backupOpen;

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[var(--color-primary)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Bỏ qua đến nội dung chính
      </a>

      <Header
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        dueCount={dueCount}
        totalCount={chunks.length}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenAdd={() => {
          setEditingChunk(null);
          setChunkModalOpen(true);
        }}
        onOpenBackup={() => setBackupOpen(true)}
      />

      <main
        id="main-content"
        className="mx-auto max-w-5xl px-4 pt-6 pb-28 sm:px-6 sm:pt-10 sm:pb-16"
      >
        {activeTab === 'practice' ? (
          <PracticeView
            chunks={chunks}
            topics={topics}
            shortcutsDisabled={modalOpen}
            onRate={handleRate}
            onPickNewBatch={handlePickNewBatch}
            onOpenAdd={() => {
              setEditingChunk(null);
              setChunkModalOpen(true);
            }}
            onGoLibrary={(filter) => {
              setLibraryFilter(filter);
              setActiveTab('library');
            }}
          />
        ) : (
          <LibraryView
            chunks={chunks}
            topics={topics}
            initialStatusFilter={libraryFilter}
            onEdit={(chunk) => {
              setEditingChunk(chunk);
              setChunkModalOpen(true);
            }}
            onDelete={handleDeleteChunk}
            onToggleStudying={handleToggleStudying}
            onOpenAdd={() => {
              setEditingChunk(null);
              setChunkModalOpen(true);
            }}
          />
        )}
      </main>

      <ChunkModal
        open={chunkModalOpen}
        editingChunk={editingChunk}
        topics={topics}
        onClose={() => setChunkModalOpen(false)}
        onSave={handleSaveChunk}
      />

      <BackupModal
        open={backupOpen}
        chunks={chunks}
        onClose={() => setBackupOpen(false)}
        onImport={handleImport}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default App;
