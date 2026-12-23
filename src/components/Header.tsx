import {
  BookOpen,
  Download,
  MessageSquareQuote,
  Mic,
  Moon,
  Plus,
  Sun,
} from 'lucide-react';

export type ActiveTab = 'practice' | 'library';

interface HeaderProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  dueCount: number;
  totalCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenAdd: () => void;
  onOpenBackup: () => void;
}

export function Header({
  activeTab,
  onChangeTab,
  dueCount,
  totalCount,
  theme,
  onToggleTheme,
  onOpenAdd,
  onOpenBackup,
}: HeaderProps) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onChangeTab('practice')}
            className="flex items-center gap-2.5 rounded-xl py-1 pr-2 text-left transition-opacity hover:opacity-90 cursor-pointer"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-primary)] text-white shadow-sm">
              <MessageSquareQuote className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <span className="font-heading block text-base font-bold tracking-tight text-[var(--text-primary)]">
                ChunkFlow
              </span>
              <span className="hidden text-xs text-[var(--text-muted)] sm:block">
                Luyện nói giao tiếp mỗi ngày
              </span>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 sm:flex"
          >
            <button
              type="button"
              onClick={() => onChangeTab('practice')}
              aria-current={activeTab === 'practice' ? 'page' : undefined}
              className={`flex min-h-[38px] items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors cursor-pointer ${
                activeTab === 'practice'
                  ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              <span>Luyện nói</span>
              {dueCount > 0 && (
                <span className="tabular-nums rounded-full bg-[var(--color-primary)] px-2 py-0.5 text-[11px] font-semibold text-white">
                  {dueCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onChangeTab('library')}
              aria-current={activeTab === 'library' ? 'page' : undefined}
              className={`flex min-h-[38px] items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors cursor-pointer ${
                activeTab === 'library'
                  ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Kho Chunk</span>
              <span className="tabular-nums rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                {totalCount}
              </span>
            </button>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onOpenBackup}
              aria-label="Sao lưu và khôi phục dữ liệu"
              title="Sao lưu / Nhập JSON"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-transparent text-[var(--text-secondary)] transition-colors hover:border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Download className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              title={theme === 'dark' ? 'Chế độ sáng' : 'Chế độ tối'}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-transparent text-[var(--text-secondary)] transition-colors hover:border-[var(--border-subtle)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenAdd}
              className="flex h-11 items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--color-primary-hover)] active:scale-[0.98] cursor-pointer sm:px-4"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Thêm chunk</span>
              <span className="sm:hidden">Thêm</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Điều hướng di động"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden"
      >
        <div className="grid grid-cols-2">
          <button
            type="button"
            onClick={() => onChangeTab('practice')}
            aria-current={activeTab === 'practice' ? 'page' : undefined}
            className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'practice'
                ? 'text-[var(--color-primary)] font-semibold'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <div className="relative flex items-center">
              <Mic className="h-5 w-5" aria-hidden="true" />
              {dueCount > 0 && (
                <span className="tabular-nums -top-1.5 -right-4 absolute rounded-full bg-[var(--color-primary)] px-1.5 py-0.2 text-[10px] font-bold text-white">
                  {dueCount}
                </span>
              )}
            </div>
            <span>Luyện nói</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab('library')}
            aria-current={activeTab === 'library' ? 'page' : undefined}
            className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'library'
                ? 'text-[var(--color-primary)] font-semibold'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <BookOpen className="h-5 w-5" aria-hidden="true" />
            <span>Kho Chunk ({totalCount})</span>
          </button>
        </div>
      </nav>
    </>
  );
}
