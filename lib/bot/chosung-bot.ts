import type { Dictionary } from '../engine/dictionary';
import { CHOSUNG_LIST } from '../engine/rules';

export type ChosungBotInput = {
  cho1: string;
  cho2: string;
  usedWords: Set<string>;
  dict: Dictionary;
};

export type ChosungBotDecision = {
  word: string | null;
  thinkMs: number;
};

export type Difficulty = 'easy' | 'hard';

function listCandidates(input: ChosungBotInput): string[] {
  const pool = input.dict.getChosungPairWords(input.cho1, input.cho2);
  return pool.filter((w) => !input.usedWords.has(w));
}

function randRange(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom<T>(arr: T[]): T | null {
  if (arr.length === 0) return null;
  return arr[Math.floor(Math.random() * arr.length)];
}

function decideEasy(input: ChosungBotInput): ChosungBotDecision {
  const thinkMs = randRange(1000, 3000);
  const candidates = listCandidates(input);
  return { word: pickRandom(candidates), thinkMs };
}

function decideHard(input: ChosungBotInput): ChosungBotDecision {
  const thinkMs = randRange(800, 1800);
  const candidates = listCandidates(input);
  if (candidates.length === 0) return { word: null, thinkMs };
  return { word: pickRandom(candidates), thinkMs };
}

export function decideChosung(difficulty: Difficulty, input: ChosungBotInput): ChosungBotDecision {
  return difficulty === 'easy' ? decideEasy(input) : decideHard(input);
}

export function pickBotChosung(difficulty: Difficulty, dict: Dictionary): string {
  const validChosung = CHOSUNG_LIST.filter((cho) => {
    let total = 0;
    for (const cho2 of CHOSUNG_LIST) {
      total += dict.countChosungPairWords(cho, cho2);
      total += dict.countChosungPairWords(cho2, cho);
    }
    return total > 0;
  });

  if (validChosung.length === 0) return 'ㄱ';

  if (difficulty === 'easy') {
    const scored = validChosung.map((cho) => {
      let total = 0;
      for (const cho2 of CHOSUNG_LIST) {
        total += dict.countChosungPairWords(cho, cho2);
        total += dict.countChosungPairWords(cho2, cho);
      }
      return { cho, score: total };
    });
    scored.sort((a, b) => b.score - a.score);
    const top = scored.slice(0, 5);
    return top[Math.floor(Math.random() * top.length)].cho;
  }

  const scored = validChosung.map((cho) => {
    let total = 0;
    for (const cho2 of CHOSUNG_LIST) {
      total += dict.countChosungPairWords(cho, cho2);
      total += dict.countChosungPairWords(cho2, cho);
    }
    return { cho, score: total };
  });
  scored.sort((a, b) => a.score - b.score);
  const bottom = scored.slice(0, 5);
  return bottom[Math.floor(Math.random() * bottom.length)].cho;
}
