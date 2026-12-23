export interface SentencePart {
  text: string;
  highlight: boolean;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function splitSentenceByChunk(sentence: string, chunk: string): SentencePart[] {
  const trimmedChunk = chunk.trim();
  if (!trimmedChunk) {
    return [{ text: sentence, highlight: false }];
  }

  const regex = new RegExp(`(${escapeRegExp(trimmedChunk)})`, 'gi');
  const rawParts = sentence.split(regex);

  if (rawParts.length <= 1) {
    return [{ text: sentence, highlight: false }];
  }

  return rawParts
    .filter((part) => part.length > 0)
    .map((part) => ({
      text: part,
      highlight: part.toLowerCase() === trimmedChunk.toLowerCase(),
    }));
}

export function buildFirstLetterHint(chunk: string): string {
  return chunk
    .trim()
    .split(/\s+/)
    .map((word) => {
      if (word.length <= 1) return word;
      let revealed = false;
      return [...word]
        .map((ch) => {
          if (!/[a-zA-Z]/.test(ch)) return ch;
          if (!revealed) {
            revealed = true;
            return ch;
          }
          return '_';
        })
        .join('');
    })
    .join(' ');
}
