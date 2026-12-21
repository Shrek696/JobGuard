import { eastAsian } from './east-asian';
import { european } from './european';
import { southAsian } from './south-asian';
import { english, swedish, type Cue } from './vocabulary';

export type Span = { start: number; end: number };
type PatternMatch = Span & { value: string };
export type Matches = Map<Cue, PatternMatch[]>;

const vocabulary = { en: english, sv: swedish, ...european, ...southAsian, ...eastAsian };
const wordCharacter = '[\\p{L}\\p{M}\\p{N}]';
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function normalize(source: string): { value: string; starts: number[]; ends: number[] } {
  const parts: string[] = [];
  const starts: number[] = [];
  const ends: number[] = [];
  // Keep the original boundaries even when compatibility characters expand or accents fold.
  for (const match of source.matchAll(/\r\n|\P{M}\p{M}*|\p{M}+/gu)) {
    const start = match.index;
    const end = start + match[0].length;
    const value = match[0].normalize('NFKC').toLowerCase()
      .replace(/\p{Script=Latin}\p{M}*/gu, (letter) => letter.normalize('NFD').replace(/\p{M}/gu, ''))
      .replace(/ı/g, 'i')
      .replace(/[’‘]/g, "'")
      .replace(/[\u064A\u0649]/g, 'ی')
      .replace(/\u0643/g, 'ک')
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[\u200B\u200D\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
      .replace(/[\u0660-\u0669\u06F0-\u06F9\u0966-\u096F]/g, (digit) =>
        String((digit.charCodeAt(0) & 0x0f) - (/[\u0966-\u096F]/.test(digit) ? 6 : 0)))
      .replace(/\r\n?|[\u2028\u2029]/g, '\n')
      .replace(/[^\S\n]|\u200C/g, ' ');
    if (!value) {
      if (ends.length) ends[ends.length - 1] = end;
      continue;
    }
    if (value === ' ' && parts.at(-1) === ' ') {
      ends[ends.length - 1] = end;
      continue;
    }
    parts.push(value);
    for (let index = 0; index < value.length; index += 1) {
      starts.push(start);
      ends.push(end);
    }
  }
  return { value: parts.join(''), starts, ends };
}

const patterns = new Map<Cue, RegExp>();
for (const cue of Object.keys(english) as Cue[]) {
  const words = new Set<string>();
  const unspaced = new Set<string>();
  const codes = new Set<string>();
  for (const [locale, terms] of Object.entries(vocabulary)) {
    for (const term of terms[cue].split('|')) {
      const { value } = normalize(term);
      const cjk = ['zh', 'ja', 'ko'].includes(locale) && /[^\x00-\x7f]/u.test(value);
      if ((cue === 'crypto' || cue === 'messenger') && /^[a-z0-9]+$/u.test(value)) {
        codes.add(value);
      } else {
        (cjk ? unspaced : words).add(value);
      }
    }
  }
  const alternatives = (values: Set<string>) =>
    [...values].sort((a, b) => b.length - a.length).map(escapeRegex).join('|');
  const groups = [`(?<!${wordCharacter})(?:${alternatives(words)})(?!${wordCharacter})`];
  if (unspaced.size) groups.push(`(?:${alternatives(unspaced)})`);
  if (codes.size) groups.push(`(?<![a-z0-9])(?:${alternatives(codes)})(?![a-z0-9])`);
  patterns.set(cue, new RegExp(groups.join('|'), 'gu'));
}

export function find(pattern: RegExp, value: string): PatternMatch[] {
  return Array.from(value.matchAll(pattern), (match) => ({
    start: match.index,
    end: match.index + match[0].length,
    value: match[0],
  }));
}

export function scan(value: string, cues?: readonly Cue[]): Matches {
  const found: Matches = new Map();
  for (const [cue, pattern] of patterns) {
    if (cues && !cues.includes(cue)) continue;
    const matches = find(pattern, value);
    if (matches.length) found.set(cue, matches);
  }
  return found;
}

export function distance(first: Span, second: Span): number {
  return Math.max(0, first.start - second.end, second.start - first.end);
}

export function cover(first: Span, second: Span): Span {
  return { start: Math.min(first.start, second.start), end: Math.max(first.end, second.end) };
}

export function near<T extends Span>(matches: T[], anchor: Span, maxDistance: number): T | undefined {
  let closest: T | undefined;
  let closestDistance = maxDistance + 1;
  for (const candidate of matches) {
    if (candidate.start > anchor.end + maxDistance) break;
    const gap = distance(candidate, anchor);
    if (gap < closestDistance) {
      closest = candidate;
      closestDistance = gap;
    }
  }
  return closest;
}

export function overlaps(first: Span, second: Span): boolean {
  return first.start < second.end && second.start < first.end;
}
