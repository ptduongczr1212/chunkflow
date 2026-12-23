import type { ChunkItem, ChunkStatus, FluencyRating } from '../types/chunk';

const DAY_MS = 24 * 60 * 60 * 1000;
const FLUENT_LADDER = [4, 7, 14, 30];

export function isDue(item: ChunkItem, now = Date.now()): boolean {
  return item.nextReviewAt <= now;
}

export function getChunkStatus(item: ChunkItem): ChunkStatus {
  if (item.reviewCount === 0) return 'new';
  if (item.streak >= 3 || item.intervalDays >= 14) return 'mastered';
  return 'learning';
}

export function applyFluencyRating(
  item: ChunkItem,
  rating: FluencyRating,
  now = Date.now()
): ChunkItem {
  const reviewCount = item.reviewCount + 1;

  if (rating === 'again') {
    return {
      ...item,
      reviewCount,
      streak: 0,
      intervalDays: 1,
      nextReviewAt: now + DAY_MS,
    };
  }

  if (rating === 'hesitant') {
    const intervalDays = item.intervalDays >= 2 ? 3 : 2;
    return {
      ...item,
      reviewCount,
      streak: Math.max(1, item.streak),
      intervalDays,
      nextReviewAt: now + intervalDays * DAY_MS,
    };
  }

  const nextStreak = item.streak + 1;
  const ladderIndex = Math.min(nextStreak - 1, FLUENT_LADDER.length - 1);
  const intervalDays = FLUENT_LADDER[ladderIndex];

  return {
    ...item,
    reviewCount,
    streak: nextStreak,
    intervalDays,
    nextReviewAt: now + intervalDays * DAY_MS,
  };
}

export function sortPracticeQueue(items: ChunkItem[], now = Date.now()): ChunkItem[] {
  return [...items].sort((a, b) => {
    const aDue = isDue(a, now) ? 0 : 1;
    const bDue = isDue(b, now) ? 0 : 1;
    if (aDue !== bDue) return aDue - bDue;
    return a.nextReviewAt - b.nextReviewAt;
  });
}

export function formatNextReview(nextReviewAt: number, now = Date.now()): string {
  const diffMs = nextReviewAt - now;
  if (diffMs <= 0) return 'Cần ôn ngay';
  const days = Math.ceil(diffMs / DAY_MS);
  if (days === 1) return 'Ôn lại ngày mai';
  return `Ôn lại sau ${days} ngày`;
}
