import { describe, expect, it } from 'vitest';
import {
  applyFluencyRating,
  getChunkStatus,
  isDue,
  sortPracticeQueue,
} from '../srs';
import type { ChunkItem } from '../../types/chunk';

const DAY_MS = 24 * 60 * 60 * 1000;
const BASE_NOW = new Date('2026-12-09T12:00:00Z').getTime();

function makeChunk(overrides: Partial<ChunkItem> = {}): ChunkItem {
  return {
    id: 'c1',
    chunk: 'snowed under',
    viPrompt: 'Nói thật là dạo này tôi hơi bị quá tải công việc.',
    enExample: "To be honest, I've been snowed under with work lately.",
    topic: 'Công việc',
    register: 'casual',
    studying: true,
    createdAt: BASE_NOW - 5 * DAY_MS,
    reviewCount: 0,
    streak: 0,
    intervalDays: 0,
    nextReviewAt: BASE_NOW - DAY_MS,
    ...overrides,
  };
}

describe('SRS scheduling', () => {
  it('resets streak and sets 1-day interval on "again"', () => {
    const item = makeChunk({ reviewCount: 3, streak: 2, intervalDays: 7 });
    const updated = applyFluencyRating(item, 'again', BASE_NOW);
    expect(updated.intervalDays).toBe(1);
    expect(updated.streak).toBe(0);
    expect(updated.reviewCount).toBe(4);
    expect(updated.nextReviewAt).toBe(BASE_NOW + DAY_MS);
  });

  it('sets 2-3 day interval on "hesitant"', () => {
    const fresh = applyFluencyRating(makeChunk(), 'hesitant', BASE_NOW);
    expect(fresh.intervalDays).toBe(2);
    expect(fresh.streak).toBe(1);
    expect(fresh.nextReviewAt).toBe(BASE_NOW + 2 * DAY_MS);

    const reviewed = applyFluencyRating(
      makeChunk({ intervalDays: 2, streak: 1, reviewCount: 1 }),
      'hesitant',
      BASE_NOW
    );
    expect(reviewed.intervalDays).toBe(3);
  });

  it('progresses interval 4 -> 7 -> 14 -> 30 on repeated "fluent" ratings', () => {
    let item = makeChunk();
    item = applyFluencyRating(item, 'fluent', BASE_NOW);
    expect(item.intervalDays).toBe(4);
    expect(getChunkStatus(item)).toBe('learning');

    item = applyFluencyRating(item, 'fluent', BASE_NOW);
    expect(item.intervalDays).toBe(7);

    item = applyFluencyRating(item, 'fluent', BASE_NOW);
    expect(item.intervalDays).toBe(14);
    expect(getChunkStatus(item)).toBe('mastered');

    item = applyFluencyRating(item, 'fluent', BASE_NOW);
    expect(item.intervalDays).toBe(30);
    expect(getChunkStatus(item)).toBe('mastered');
  });

  it('detects due chunks and sorts overdue before upcoming', () => {
    const overdue = makeChunk({ id: 'overdue', nextReviewAt: BASE_NOW - 2 * DAY_MS });
    const justDue = makeChunk({ id: 'due', nextReviewAt: BASE_NOW });
    const future = makeChunk({ id: 'future', nextReviewAt: BASE_NOW + 3 * DAY_MS });

    expect(isDue(overdue, BASE_NOW)).toBe(true);
    expect(isDue(justDue, BASE_NOW)).toBe(true);
    expect(isDue(future, BASE_NOW)).toBe(false);

    const sorted = sortPracticeQueue([future, justDue, overdue], BASE_NOW);
    expect(sorted.map((c) => c.id)).toEqual(['overdue', 'due', 'future']);
  });
});
