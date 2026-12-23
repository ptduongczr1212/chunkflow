import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, Upload, X } from 'lucide-react';
import type { ChunkItem } from '../types/chunk';
import { exportChunksJson, parseImportedJson } from '../lib/storage';

interface BackupModalProps {
  open: boolean;
  chunks: ChunkItem[];
  onClose: () => void;
  onImport: (imported: ChunkItem[], mode: 'merge' | 'replace') => void;
}

export function BackupModal({ open, chunks, onClose, onImport }: BackupModalProps) {
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSuccess(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleExport = () => {
    const json = exportChunksJson(chunks);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const dateTag = new Date().toISOString().slice(0, 10);
    const link = document.createElement('a');
    link.href = url;
    link.download = `chunkflow-backup-${dateTag}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setError(null);
    setSuccess(`Đã tải xuống file sao lưu gồm ${chunks.length} chunk.`);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const result = parseImportedJson(text);
      if (!result.ok) {
        setSuccess(null);
        setError(result.error);
        return;
      }
      onImport(result.chunks, importMode);
      setError(null);
      setSuccess(
        importMode === 'merge'
          ? `Đã gộp thành công ${result.chunks.length} chunk từ file sao lưu.`
          : `Đã khôi phục toàn bộ kho với ${result.chunks.length} chunk.`
      );
    } catch {
      setSuccess(null);
      setError('Không thể đọc file vừa chọn. Vui lòng thử lại.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-t-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl animate-reveal sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
          <h2
            id="backup-modal-title"
            className="font-heading text-lg font-bold text-[var(--text-primary)]"
          >
            Sao lưu & Khôi phục dữ liệu
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            Toàn bộ kho chunk được lưu trực tiếp trên trình duyệt của bạn (riêng tư 100%, dùng được cả khi offline). Bạn nên xuất file JSON định kỳ hoặc khi muốn chuyển dữ liệu sang thiết bị khác.
          </p>

          {/* Export */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-heading text-sm font-bold text-[var(--text-primary)]">
                  Xuất file sao lưu (.json)
                </h3>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  Hiện có {chunks.length} chunk kèm tiến độ ôn tập.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)] cursor-pointer"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Tải xuống</span>
              </button>
            </div>
          </div>

          {/* Import */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
            <div>
              <h3 className="font-heading text-sm font-bold text-[var(--text-primary)]">
                Nhập từ file sao lưu (.json)
              </h3>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Chọn chế độ gộp thêm hoặc thay thế toàn bộ kho hiện tại.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setImportMode('merge')}
                className={`h-10 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  importMode === 'merge'
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                Gộp thêm (Giữ cũ)
              </button>
              <button
                type="button"
                onClick={() => setImportMode('replace')}
                className={`h-10 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  importMode === 'replace'
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                Thay thế toàn bộ
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>Chọn file .json để nhập</span>
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs font-medium text-[var(--color-hard)]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-medium text-[var(--color-fluent)]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{success}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
