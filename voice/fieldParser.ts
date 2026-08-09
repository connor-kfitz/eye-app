import type { VoiceFormUpdate } from './types';

const FUZZY_THRESHOLD = 85;

type FieldDefinition = {
  key: string;
  normalized: string;
  words: string[];
};

type FieldMatch = {
  field: FieldDefinition;
  length: number;
  score: number;
};

const trimValueToken = (token: string) =>
  token
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}@.+#/-]+$/gu, '')
    .replace(/[.,;:!?]+$/gu, '');

export const normalizeForMatch = (value: string) =>
  value
    .toLocaleLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');

const levenshteinDistance = (left: string, right: string) => {
  if (left === right) return 0;
  if (!left) return right.length;
  if (!right) return left.length;

  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);

  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    const current = [leftIndex];

    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      const substitution = previous[rightIndex - 1] +
        (left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1);
      const insertion = current[rightIndex - 1] + 1;
      const deletion = previous[rightIndex] + 1;
      current.push(Math.min(substitution, insertion, deletion));
    }

    previous = current;
  }

  return previous[right.length];
};

/** Equivalent to the token-set similarity used by the desktop script for short field labels. */
export const fuzzyRatio = (left: string, right: string) => {
  const normalizedLeft = normalizeForMatch(left);
  const normalizedRight = normalizeForMatch(right);
  const totalLength = normalizedLeft.length + normalizedRight.length;

  if (!totalLength) return 0;

  const distance = levenshteinDistance(normalizedLeft, normalizedRight);
  return Math.round(((totalLength - distance) / totalLength) * 100);
};

/**
 * Stateful parser for utterances in the form "field name value next field value".
 * Values are intentionally preserved until another field label is heard, including
 * across VAD-separated transcript slices.
 */
export class VoiceFieldParser {
  private readonly fields: FieldDefinition[];

  private readonly maxFieldWords: number;

  private openField: FieldDefinition | null = null;

  private valueTokens: string[] = [];

  constructor(fieldNames: readonly string[]) {
    this.fields = fieldNames
      .map((key) => {
        const normalized = normalizeForMatch(key);
        return { key, normalized, words: normalized.split(' ').filter(Boolean) };
      })
      .filter((field) => field.words.length > 0);

    this.maxFieldWords = Math.max(1, ...this.fields.map((field) => field.words.length));
  }

  consume(transcript: string): VoiceFormUpdate {
    const words = transcript
      .split(/\s+/)
      .map(trimValueToken)
      .filter(Boolean);
    const updates: VoiceFormUpdate = {};

    let index = 0;
    while (index < words.length) {
      const match = this.findField(words, index);

      if (match) {
        this.commitOpenField(updates);
        this.openField = match.field;
        this.valueTokens = [];
        index += match.length;
        continue;
      }

      if (this.openField) {
        this.valueTokens.push(words[index]);
      }
      index += 1;
    }

    // Keep the field open for a later transcript slice, while making the current
    // partial value immediately visible in the form.
    this.commitOpenField(updates);
    return updates;
  }

  flush(): VoiceFormUpdate {
    const updates: VoiceFormUpdate = {};
    this.commitOpenField(updates);
    this.openField = null;
    this.valueTokens = [];
    return updates;
  }

  private findField(words: readonly string[], startIndex: number): FieldMatch | null {
    let best: FieldMatch | null = null;
    const availableLength = Math.min(this.maxFieldWords, words.length - startIndex);

    for (let length = availableLength; length >= 1; length -= 1) {
      const candidate = normalizeForMatch(words.slice(startIndex, startIndex + length).join(' '));
      if (!candidate) continue;
      const candidateWords = candidate.split(' ');

      for (const field of this.fields) {
        // A label's word count is stable even when one word is transcribed
        // imperfectly. Restricting comparisons prevents a value followed by a
        // label (for example, "Smith address") from matching another label.
        if (field.words.length !== length) continue;
        if (fuzzyRatio(candidateWords[0], field.words[0]) < FUZZY_THRESHOLD) continue;
        const score = candidate === field.normalized ? 100 : fuzzyRatio(candidate, field.normalized);
        if (score < FUZZY_THRESHOLD) continue;

        if (!best || score > best.score || (score === best.score && length > best.length)) {
          best = { field, length, score };
        }
      }

      // A full exact match cannot be improved by trying shorter candidates.
      if (best?.score === 100) return best;
    }

    return best;
  }

  private commitOpenField(updates: VoiceFormUpdate) {
    if (!this.openField || this.valueTokens.length === 0) return;
    updates[this.openField.key] = this.valueTokens.join(' ');
  }
}
