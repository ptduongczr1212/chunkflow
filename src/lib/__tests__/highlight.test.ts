import { describe, expect, it } from 'vitest';
import { buildFirstLetterHint, splitSentenceByChunk } from '../highlight';

describe('highlight helpers', () => {
  it('highlights chunk case-insensitively inside an English sentence', () => {
    const parts = splitSentenceByChunk(
      "To be honest, I've been SNOWED UNDER with work lately!",
      'snowed under'
    );
    expect(parts).toEqual([
      { text: "To be honest, I've been ", highlight: false },
      { text: 'SNOWED UNDER', highlight: true },
      { text: ' with work lately!', highlight: false },
    ]);
  });

  it('safely handles regex special characters inside a chunk', () => {
    const parts = splitSentenceByChunk(
      'Well, at the end of the day (anyway), we did our best.',
      'at the end of the day (anyway)'
    );
    expect(parts.some((p) => p.highlight && p.text === 'at the end of the day (anyway)')).toBe(true);
  });

  it('returns unhighlighted sentence when chunk does not appear verbatim', () => {
    const parts = splitSentenceByChunk('We should wrap up now.', 'call it a day');
    expect(parts).toEqual([{ text: 'We should wrap up now.', highlight: false }]);
  });

  it('builds a clean first-letter hint for speaking recall', () => {
    expect(buildFirstLetterHint('snowed under')).toBe('s_____ u____');
    expect(buildFirstLetterHint("I'm all ears")).toBe("I'_ a__ e___");
  });
});
