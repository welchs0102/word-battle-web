import type { Dictionary } from './dictionary';
import { decompose, CHOSUNG_LIST } from './rules';

export function extractChosung(char: string): string | null {
  const jamo = decompose(char);
  if (!jamo) return null;
  return CHOSUNG_LIST[jamo.cho];
}

export function matchesChosungPattern(word: string, cho1: string, cho2: string): boolean {
  if (word.length !== 2) return false;
  return extractChosung(word[0]) === cho1 && extractChosung(word[1]) === cho2;
}

export function isValidChosung(ch: string): boolean {
  return CHOSUNG_LIST.includes(ch as (typeof CHOSUNG_LIST)[number]);
}

export type ValidateChosungMoveArgs = {
  word: string;
  cho1: string;
  cho2: string;
  usedWords: Set<string>;
  dict: Dictionary;
};

export type ValidateChosungMoveResult = { ok: true } | { ok: false; reason: string };

export function validateChosungMove(args: ValidateChosungMoveArgs): ValidateChosungMoveResult {
  const { word, cho1, cho2, usedWords, dict } = args;

  if (!dict.isWord(word)) {
    return { ok: false, reason: '사전에 없는 단어입니다' };
  }
  if (word.length !== 2) {
    return { ok: false, reason: '2글자 단어만 가능합니다' };
  }
  if (!matchesChosungPattern(word, cho1, cho2)) {
    return { ok: false, reason: `초성 "${cho1}${cho2}"에 맞지 않는 단어입니다` };
  }
  if (usedWords.has(word)) {
    return { ok: false, reason: '이미 사용된 단어입니다' };
  }
  return { ok: true };
}
