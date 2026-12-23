export type Register = 'casual' | 'neutral' | 'formal';

export type FluencyRating = 'again' | 'hesitant' | 'fluent';

export type ChunkStatus = 'new' | 'learning' | 'mastered';

export interface ChunkItem {
  id: string;
  chunk: string;
  viPrompt: string;
  enExample: string;
  viMeaning?: string;
  topic: string;
  register: Register;
  note?: string;
  studying: boolean;
  createdAt: number;
  reviewCount: number;
  streak: number;
  intervalDays: number;
  nextReviewAt: number;
}

export interface ChunkFormInput {
  chunk: string;
  viPrompt: string;
  enExample: string;
  viMeaning?: string;
  topic: string;
  register: Register;
  note?: string;
  studying?: boolean;
}

export interface ExportPayload {
  app: 'ChunkFlow';
  version: 1;
  exportedAt: string;
  chunks: ChunkItem[];
}
