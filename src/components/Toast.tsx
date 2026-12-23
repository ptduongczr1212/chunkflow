import { CheckCircle2, RotateCcw, X } from 'lucide-react';

export interface ToastState {
  id: number;
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

interface ToastProps {
  toast: ToastState | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-20 left-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 shadow-lg animate-reveal sm:bottom-6 sm:left-auto"
    >
      <div className="flex items-center gap-2.5 text-sm font-medium text-[var(--text-primary)]">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-fluent)]" aria-hidden="true" />
        <span>{toast.message}</span>
      </div>

      <div className="flex items-center gap-1.5">
        {toast.onUndo && (
          <button
            type="button"
            onClick={() => {
              toast.onUndo?.();
              onDismiss();
            }}
            className="flex min-h-[36px] items-center gap-1 rounded-lg bg-[var(--color-primary-soft)] px-2.5 text-xs font-semibold text-[var(--color-primary)] transition-colors hover:opacity-90 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{toast.undoLabel ?? 'Hoàn tác'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Đóng thông báo"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
