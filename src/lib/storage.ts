import type { ChunkItem, ExportPayload, Register } from '../types/chunk';

export const STORAGE_KEY = 'chunkflow:chunks:v1';
export const SEED_VERSION_KEY = 'chunkflow:seedVersion';
export const CURRENT_SEED_VERSION = 5;

const STARTER_STUDYING_IDS = new Set([
  'seed-21',
  'seed-22',
  'seed-23',
  'seed-24',
  'seed-25',
]);

const VALID_REGISTERS = new Set<Register>(['casual', 'neutral', 'formal']);

function sanitizeChunk(raw: unknown, fallbackTime: number): ChunkItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const chunk = typeof obj.chunk === 'string' ? obj.chunk.trim() : '';
  const viPrompt = typeof obj.viPrompt === 'string' ? obj.viPrompt.trim() : '';
  const enExample = typeof obj.enExample === 'string' ? obj.enExample.trim() : '';

  if (!chunk || !viPrompt || !enExample) return null;

  const register: Register =
    typeof obj.register === 'string' && VALID_REGISTERS.has(obj.register as Register)
      ? (obj.register as Register)
      : 'neutral';

  const topic =
    typeof obj.topic === 'string' && obj.topic.trim() ? obj.topic.trim() : 'Đời sống';

  const id =
    typeof obj.id === 'string' && obj.id.trim()
      ? obj.id.trim()
      : `chunk-${fallbackTime}-${Math.random().toString(36).slice(2, 8)}`;

  const createdAt =
    typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt)
      ? obj.createdAt
      : fallbackTime;

  const reviewCount =
    typeof obj.reviewCount === 'number' && Number.isFinite(obj.reviewCount) && obj.reviewCount >= 0
      ? Math.floor(obj.reviewCount)
      : 0;

  const streak =
    typeof obj.streak === 'number' && Number.isFinite(obj.streak) && obj.streak >= 0
      ? Math.floor(obj.streak)
      : 0;

  const intervalDays =
    typeof obj.intervalDays === 'number' &&
    Number.isFinite(obj.intervalDays) &&
    obj.intervalDays >= 0
      ? Math.floor(obj.intervalDays)
      : 0;

  const nextReviewAt =
    typeof obj.nextReviewAt === 'number' && Number.isFinite(obj.nextReviewAt)
      ? obj.nextReviewAt
      : fallbackTime;

  const viMeaning =
    typeof obj.viMeaning === 'string' && obj.viMeaning.trim()
      ? obj.viMeaning.trim()
      : undefined;

  const note =
    typeof obj.note === 'string' && obj.note.trim() ? obj.note.trim() : undefined;

  const studying =
    typeof obj.studying === 'boolean'
      ? obj.studying
      : reviewCount > 0 || !id.startsWith('seed-') || STARTER_STUDYING_IDS.has(id);

  return {
    id,
    chunk,
    viPrompt,
    enExample,
    viMeaning,
    topic,
    register,
    note,
    studying,
    createdAt,
    reviewCount,
    streak,
    intervalDays,
    nextReviewAt,
  };
}

export function mergeNewSeedChunks(existing: ChunkItem[], seed: ChunkItem[]): ChunkItem[] {
  const seedById = new Map(seed.map((s) => [s.id, s]));

  // Refresh all seed-* items with updated natural spoken phrasing while preserving user SRS progress & studying flag
  const refreshedExisting = existing.map((item) => {
    if (item.id.startsWith('seed-')) {
      const updated = seedById.get(item.id);
      if (updated) {
        return {
          ...updated,
          studying: item.studying,
          createdAt: item.createdAt,
          reviewCount: item.reviewCount,
          streak: item.streak,
          intervalDays: item.intervalDays,
          nextReviewAt: item.nextReviewAt,
        };
      }
    }
    return item;
  });

  const existingIds = new Set(refreshedExisting.map((c) => c.id));
  const existingChunks = new Set(refreshedExisting.map((c) => c.chunk.toLowerCase().trim()));
  const additions = seed.filter(
    (item) => !existingIds.has(item.id) && !existingChunks.has(item.chunk.toLowerCase().trim())
  );
  return additions.length > 0 ? [...additions, ...refreshedExisting] : refreshedExisting;
}

export function loadChunks(seed: ChunkItem[]): ChunkItem[] {
  if (typeof window === 'undefined') return seed;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(SEED_VERSION_KEY, String(CURRENT_SEED_VERSION));
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return seed;
    const now = Date.now();
    const valid = parsed
      .map((item) => sanitizeChunk(item, now))
      .filter((item): item is ChunkItem => item !== null);
    if (valid.length === 0) return seed;

    const savedSeedVersion = Number(window.localStorage.getItem(SEED_VERSION_KEY) ?? '1');
    if (savedSeedVersion < CURRENT_SEED_VERSION) {
      const merged = mergeNewSeedChunks(valid, seed);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      window.localStorage.setItem(SEED_VERSION_KEY, String(CURRENT_SEED_VERSION));
      return merged;
    }
    return valid;
  } catch {
    return seed;
  }
}

export function saveChunks(chunks: ChunkItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(chunks));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function exportChunksJson(chunks: ChunkItem[]): string {
  const payload: ExportPayload = {
    app: 'ChunkFlow',
    version: 1,
    exportedAt: new Date().toISOString(),
    chunks,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseImportedJson(
  raw: string
): { ok: true; chunks: ChunkItem[] } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'File JSON không đúng định dạng. Vui lòng kiểm tra lại file sao lưu.' };
  }

  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { chunks?: unknown }).chunks)
      ? (parsed as { chunks: unknown[] }).chunks
      : null;

  if (!list || list.length === 0) {
    return { ok: false, error: 'Không tìm thấy danh sách chunk hợp lệ trong file.' };
  }

  const now = Date.now();
  const valid = list
    .map((item) => sanitizeChunk(item, now))
    .filter((item): item is ChunkItem => item !== null);

  if (valid.length === 0) {
    return {
      ok: false,
      error: 'Các mục trong file thiếu thông tin bắt buộc (chunk, ví dụ tiếng Việt, hoặc câu mẫu tiếng Anh).',
    };
  }

  return { ok: true, chunks: valid };
}
