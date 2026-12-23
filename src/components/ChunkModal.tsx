import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { ChunkFormInput, ChunkItem, Register } from '../types/chunk';
import { splitSentenceByChunk } from '../lib/highlight';

interface ChunkModalProps {
  open: boolean;
  editingChunk: ChunkItem | null;
  topics: string[];
  onClose: () => void;
  onSave: (data: ChunkFormInput, editingId?: string) => void;
}

interface FormErrors {
  chunk?: string;
  viPrompt?: string;
  enExample?: string;
}

export function ChunkModal({
  open,
  editingChunk,
  topics,
  onClose,
  onSave,
}: ChunkModalProps) {
  const [chunk, setChunk] = useState('');
  const [viPrompt, setViPrompt] = useState('');
  const [enExample, setEnExample] = useState('');
  const [viMeaning, setViMeaning] = useState('');
  const [topic, setTopic] = useState(topics[0] ?? 'Small talk');
  const [customTopic, setCustomTopic] = useState('');
  const [register, setRegister] = useState<Register>('casual');
  const [note, setNote] = useState('');
  const [studying, setStudying] = useState(true);
  const [errors, setErrors] = useState<FormErrors>({});

  const firstInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (editingChunk) {
      setChunk(editingChunk.chunk);
      setViPrompt(editingChunk.viPrompt);
      setEnExample(editingChunk.enExample);
      setViMeaning(editingChunk.viMeaning ?? '');
      if (topics.includes(editingChunk.topic)) {
        setTopic(editingChunk.topic);
        setCustomTopic('');
      } else {
        setTopic('__custom__');
        setCustomTopic(editingChunk.topic);
      }
      setRegister(editingChunk.register);
      setNote(editingChunk.note ?? '');
      setStudying(editingChunk.studying);
    } else {
      setChunk('');
      setViPrompt('');
      setEnExample('');
      setViMeaning('');
      setTopic(topics[0] ?? 'Small talk');
      setCustomTopic('');
      setRegister('casual');
      setNote('');
      setStudying(true);
    }
    setErrors({});
    requestAnimationFrame(() => firstInputRef.current?.focus());
  }, [open, editingChunk, topics]);

  useEffect(() => {
    if (!open) return;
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

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!chunk.trim()) next.chunk = 'Vui lòng nhập cụm chunk hoặc collocation.';
    if (!viPrompt.trim()) next.viPrompt = 'Vui lòng nhập câu tình huống tiếng Việt để luyện nói.';
    if (!enExample.trim()) next.enExample = 'Vui lòng nhập câu mẫu tiếng Anh áp dụng cụm này.';
    return next;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const resolvedTopic =
      topic === '__custom__' ? customTopic.trim() || 'Đời sống' : topic;

    onSave(
      {
        chunk: chunk.trim(),
        viPrompt: viPrompt.trim(),
        enExample: enExample.trim(),
        viMeaning: viMeaning.trim() || undefined,
        topic: resolvedTopic,
        register,
        note: note.trim() || undefined,
        studying,
      },
      editingChunk?.id
    );
    onClose();
  };

  const showPreview = Boolean(chunk.trim() && enExample.trim());

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="chunk-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl animate-reveal sm:rounded-3xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-4">
          <h2
            id="chunk-modal-title"
            className="font-heading text-lg font-bold text-[var(--text-primary)]"
          >
            {editingChunk ? 'Chỉnh sửa chunk' : 'Thêm chunk giao tiếp mới'}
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

        <form onSubmit={handleSubmit} noValidate className="space-y-5 p-6">
          {/* Chunk */}
          <div>
            <label
              htmlFor="field-chunk"
              className="block text-sm font-semibold text-[var(--text-primary)]"
            >
              Chunk / Collocation (Tiếng Anh) <span className="text-[var(--color-hard)]">*</span>
            </label>
            <input
              ref={firstInputRef}
              id="field-chunk"
              type="text"
              value={chunk}
              onChange={(e) => {
                setChunk(e.target.value);
                if (errors.chunk && e.target.value.trim()) {
                  setErrors((prev) => ({ ...prev, chunk: undefined }));
                }
              }}
              placeholder="Ví dụ: snowed under, take a rain check"
              aria-invalid={Boolean(errors.chunk)}
              aria-describedby={errors.chunk ? 'err-chunk' : undefined}
              className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--color-primary)]"
            />
            {errors.chunk && (
              <p id="err-chunk" role="alert" className="mt-1.5 text-xs font-medium text-[var(--color-hard)]">
                {errors.chunk}
              </p>
            )}
          </div>

          {/* Vietnamese Prompt */}
          <div>
            <label
              htmlFor="field-vi-prompt"
              className="block text-sm font-semibold text-[var(--text-primary)]"
            >
              Ví dụ tình huống (Tiếng Việt) <span className="text-[var(--color-hard)]">*</span>
            </label>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Câu này sẽ hiện ở mặt trước thẻ để bạn đọc và tự nói tiếng Anh ra ngoài.
            </p>
            <textarea
              id="field-vi-prompt"
              rows={2}
              value={viPrompt}
              onChange={(e) => {
                setViPrompt(e.target.value);
                if (errors.viPrompt && e.target.value.trim()) {
                  setErrors((prev) => ({ ...prev, viPrompt: undefined }));
                }
              }}
              placeholder="Ví dụ: Nói thật là dạo này tôi hơi bị quá tải công việc."
              aria-invalid={Boolean(errors.viPrompt)}
              aria-describedby={errors.viPrompt ? 'err-vi-prompt' : undefined}
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--color-primary)]"
            />
            {errors.viPrompt && (
              <p id="err-vi-prompt" role="alert" className="mt-1.5 text-xs font-medium text-[var(--color-hard)]">
                {errors.viPrompt}
              </p>
            )}
          </div>

          {/* English Example */}
          <div>
            <label
              htmlFor="field-en-example"
              className="block text-sm font-semibold text-[var(--text-primary)]"
            >
              Câu mẫu áp dụng (Tiếng Anh) <span className="text-[var(--color-hard)]">*</span>
            </label>
            <textarea
              id="field-en-example"
              rows={2}
              value={enExample}
              onChange={(e) => {
                setEnExample(e.target.value);
                if (errors.enExample && e.target.value.trim()) {
                  setErrors((prev) => ({ ...prev, enExample: undefined }));
                }
              }}
              placeholder="Ví dụ: To be honest, I've been snowed under with work lately."
              aria-invalid={Boolean(errors.enExample)}
              aria-describedby={errors.enExample ? 'err-en-example' : undefined}
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--color-primary)]"
            />
            {errors.enExample && (
              <p id="err-en-example" role="alert" className="mt-1.5 text-xs font-medium text-[var(--color-hard)]">
                {errors.enExample}
              </p>
            )}

            {/* Live Highlight Preview */}
            {showPreview && (
              <div className="mt-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 px-3.5 py-2.5">
                <p className="text-[11px] font-semibold text-[var(--text-muted)] uppercase">
                  Xem trước hiển thị đáp án
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[var(--text-primary)]">
                  {splitSentenceByChunk(enExample, chunk).map((part, idx) =>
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
            )}
          </div>

          {/* Optional Metadata Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="field-meaning"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Nghĩa ngắn gọn (Tùy chọn)
              </label>
              <input
                id="field-meaning"
                type="text"
                value={viMeaning}
                onChange={(e) => setViMeaning(e.target.value)}
                placeholder="Ví dụ: bận ngập đầu"
                className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            <div>
              <label
                htmlFor="field-topic"
                className="block text-sm font-medium text-[var(--text-primary)]"
              >
                Chủ đề
              </label>
              <select
                id="field-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
              >
                {topics.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
                <option value="__custom__">+ Tạo chủ đề mới...</option>
              </select>
              {topic === '__custom__' && (
                <input
                  type="text"
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  placeholder="Nhập tên chủ đề mới"
                  aria-label="Tên chủ đề mới"
                  className="mt-2 h-10 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
                />
              )}
            </div>
          </div>

          {/* Register */}
          <div>
            <span className="block text-sm font-medium text-[var(--text-primary)]">
              Sắc thái giao tiếp
            </span>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {(
                [
                  ['casual', 'Thân mật'],
                  ['neutral', 'Thông dụng'],
                  ['formal', 'Trang trọng'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setRegister(val)}
                  className={`h-10 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    register === val
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Note */}
          <div>
            <label
              htmlFor="field-note"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Ghi chú cách dùng (Tùy chọn)
            </label>
            <input
              id="field-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ví dụ: Dùng tự nhiên với đồng nghiệp, không quá trang trọng"
              className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>

          {/* Studying Toggle */}
          <label className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-3 cursor-pointer">
            <input
              type="checkbox"
              checked={studying}
              onChange={(e) => setStudying(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--color-primary)] cursor-pointer"
            />
            <span className="text-sm font-medium text-[var(--text-primary)]">
              Đưa vào danh sách <span className="font-semibold text-[var(--color-primary)]">Đang học</span> để luyện nói ngay
            </span>
          </label>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="h-11 rounded-xl bg-[var(--color-primary)] px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--color-primary-hover)] cursor-pointer"
            >
              {editingChunk ? 'Lưu thay đổi' : 'Lưu chunk'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
