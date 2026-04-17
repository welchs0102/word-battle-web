// 봇 AI — easy / hard 두 종류.
//
// 설계 원칙:
//   - 입력: { prevWord, usedWords, dict } / 출력: { word, thinkMs }
//     → Battle 인스턴스를 직접 만지지 않는다. 선택만 해주고, Battle에 제출하는 건 스토어 쪽.
//   - word: null → "봇이 답을 못 찾음" = 스토어에서 battle.timeout() 호출 (HP 까임)
//   - thinkMs → "생각하는 척" 지연. 사람 상대처럼 약간 뜸들이는 연출용.
//
// 왜 이 구조로?
//   봇 내부에 setTimeout을 넣지 않고 "얼마나 기다릴지"만 돌려준다.
//   테스트/디버깅 시 실제 대기 없이 결과만 바로 볼 수 있고,
//   스토어가 타이머를 소유하면 전투 취소 시 쉽게 캔슬할 수 있다.

import type { Dictionary } from '../engine/dictionary';
import { getAcceptableHeads, isDeadEnd, canFollow } from '../engine/rules';

export type BotInput = {
  prevWord: string | null;
  usedWords: Set<string>;
  dict: Dictionary;
};

export type BotDecision = {
  word: string | null;
  thinkMs: number;
};

export type Difficulty = 'easy' | 'hard';

// 사용 가능한 후보(두음법칙 반영, 사용 단어 제외, 자기 자신도 한방이 아닌) 목록을 공통으로 뽑아준다.
// 이 함수는 "제출 가능 후보"까지만 추리고, 선택 전략은 각 난이도 함수에서.
function listCandidates(prev: string | null, usedWords: Set<string>, dict: Dictionary): string[] {
  // 첫 턴이면 dict 전체에서 아무 단어나 — 구현 편의상 "나"로 시작하는 단어 풀에서 뽑되,
  // 실제로는 첫 턴 봇 선공은 사용하지 않는 전제(플레이어가 선공). 안전망만.
  if (!prev) {
    // 아무 단어 풀 — 빠른 접근을 위해 wordsByHead의 첫 버킷 하나를 사용.
    const firstBucket = dict.wordsByHead.values().next().value ?? [];
    return firstBucket.filter((w) => !usedWords.has(w) && !isDeadEnd(w, dict));
  }

  const lastChar = prev[prev.length - 1];
  const heads = getAcceptableHeads(lastChar);
  const pool = dict.getWordsStartingWith(heads);

  // 규칙 3겹 체크: (1) 사용된 단어 아님, (2) 한방 아님, (3) canFollow (이론상 pool은 이미 통과지만 보험).
  return pool.filter((w) => !usedWords.has(w) && !isDeadEnd(w, dict) && canFollow(prev, w));
}

function randRange(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom<T>(arr: T[]): T | null {
  if (arr.length === 0) return null;
  return arr[Math.floor(Math.random() * arr.length)];
}

// ── easy ──────────────────────────────────────────────────
// 랜덤 선택. 응답 속도로 "쉬움" 느낌을 준다.
function decideEasy(input: BotInput): BotDecision {
  const thinkMs = randRange(1000, 3000);
  const candidates = listCandidates(input.prevWord, input.usedWords, input.dict);
  return { word: pickRandom(candidates), thinkMs };
}

// ── hard ──────────────────────────────────────────────────
// "다음 차례 플레이어가 이을 수 있는 단어 수"가 가장 적은 단어를 선호.
// 즉 봇이 낸 단어의 마지막 글자 기준으로 countFollowups가 작은 쪽.
// 1등만 뽑으면 너무 기계적이라 상위 5개 중 랜덤 — 약간의 변주를 둔다.
function decideHard(input: BotInput): BotDecision {
  const thinkMs = randRange(800, 1800);
  const candidates = listCandidates(input.prevWord, input.usedWords, input.dict);
  if (candidates.length === 0) return { word: null, thinkMs };

  // 대형 사전에선 전체 정렬이 비쌀 수 있으니, 최대 200개만 샘플링해 정렬.
  // 플레이어 한 턴에 200개 스코어링은 충분히 빠르고, 최적값에서 멀어지지도 않음.
  const sample = candidates.length > 200
    ? Array.from({ length: 200 }, () => candidates[Math.floor(Math.random() * candidates.length)])
    : candidates;

  const scored = sample.map((w) => {
    const lastChar = w[w.length - 1];
    return { w, score: input.dict.countFollowups(lastChar) };
  });
  scored.sort((a, b) => a.score - b.score);
  const top = scored.slice(0, 5);
  const pick = top[Math.floor(Math.random() * top.length)];
  return { word: pick.w, thinkMs };
}

export function decide(difficulty: Difficulty, input: BotInput): BotDecision {
  return difficulty === 'easy' ? decideEasy(input) : decideHard(input);
}
