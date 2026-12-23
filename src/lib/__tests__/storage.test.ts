import { describe, expect, it } from 'vitest';
import { exportChunksJson, mergeNewSeedChunks, parseImportedJson } from '../storage';
import type { ChunkItem } from '../../types/chunk';

const SAMPLE: ChunkItem[] = [
  {
    id: 'chunk-1',
    chunk: 'ring a bell',
    viPrompt: 'Tên người đó nghe quen quen nhưng tôi không nhớ rõ.',
    enExample: "That name rings a bell, but I can't quite place it.",
    viMeaning: 'nghe quen quen',
    topic: 'Small talk',
    register: 'casual',
    note: 'Dùng khi nhớ mang máng',
    studying: true,
    createdAt: 1700000000000,
    reviewCount: 1,
    streak: 1,
    intervalDays: 4,
    nextReviewAt: 1700345600000,
  },
];

describe('storage JSON export/import', () => {
  it('round-trips valid ChunkFlow JSON export', () => {
    const raw = exportChunksJson(SAMPLE);
    const parsed = parseImportedJson(raw);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.chunks).toHaveLength(1);
      expect(parsed.chunks[0].chunk).toBe('ring a bell');
      expect(parsed.chunks[0].viPrompt).toBe(SAMPLE[0].viPrompt);
    }
  });

  it('returns an error on malformed JSON without throwing', () => {
    const parsed = parseImportedJson('{ not valid json');
    expect(parsed.ok).toBe(false);
  });

  it('rejects payload missing required fields (chunk, viPrompt, enExample)', () => {
    const parsed = parseImportedJson(
      JSON.stringify({ chunks: [{ id: 'x', chunk: 'only chunk' }] })
    );
    expect(parsed.ok).toBe(false);
  });

  it('merges new seed chunks without overwriting existing user progress', () => {
    const existing = [{ ...SAMPLE[0], reviewCount: 5, streak: 3 }];
    const newSeed: ChunkItem[] = [
      { ...SAMPLE[0], reviewCount: 0, streak: 0 },
      { ...SAMPLE[0], id: 'seed-21', chunk: 'the thing is' },
    ];
    const merged = mergeNewSeedChunks(existing, newSeed);
    expect(merged).toHaveLength(2);
    expect(merged.find((c) => c.id === 'chunk-1')?.reviewCount).toBe(5);
    expect(merged.some((c) => c.id === 'seed-21')).toBe(true);
  });

  it('defaults studying=true for custom/reviewed chunks and false for untouched non-starter seeds on import', () => {
    const raw = JSON.stringify([
      {
        id: 'seed-1',
        chunk: 'snowed under',
        viPrompt: 'Quá tải việc',
        enExample: "I'm snowed under.",
        reviewCount: 0,
      },
      {
        id: 'chunk-custom',
        chunk: 'touch base',
        viPrompt: 'Liên lạc lại sau',
        enExample: "Let's touch base.",
        reviewCount: 0,
      },
    ]);
    const parsed = parseImportedJson(raw);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.chunks.find((c) => c.id === 'seed-1')?.studying).toBe(false);
      expect(parsed.chunks.find((c) => c.id === 'chunk-custom')?.studying).toBe(true);
    }
  });
});
