// 끝말잇기 규칙 검증 (두음법칙, 한방 단어, 재사용 금지 등)
//
// 이 파일은 아직 "두음법칙" 부분만 담겨있다.
// 두음법칙: 한국어에서 단어 첫머리에 오는 ㄹ/ㄴ이 ㄴ/ㅇ 등으로 바뀌는 현상.
// 예) 라면(○) — 단어 중간에는 "라"가 올 수 있지만,
//     같은 소리를 단어 첫머리로 쓸 때는 "나"로 적는 습관이 있음 → "나들이"로 이을 수 있음.

// ─────────────────────────────────────────────────────────────
// 한글 유니코드 구조 요약
//   '가' = 0xAC00, '힣' = 0xD7A3
//   (코드 - 0xAC00) = 초성 * 588 + 중성 * 28 + 종성
//   초성 19종, 중성 21종, 종성 28종(0 = 받침 없음)
// 자모 인덱스로 다루면 "초성이 ㄹ인가?" 같은 조건을 깔끔하게 쓸 수 있다.
// ─────────────────────────────────────────────────────────────

const HANGUL_BASE = 0xac00;
const INITIAL_COUNT = 19;
const MEDIAL_COUNT = 21;
const FINAL_COUNT = 28;

// 초성 인덱스 (필요한 것만 상수로)
const CHO_N = 2; // ㄴ
const CHO_R = 5; // ㄹ
const CHO_O = 11; // ㅇ

// "ㅣ계열" 중성 인덱스 집합: ㅑ(2), ㅕ(6), ㅛ(12), ㅠ(17), ㅣ(20)
// 이 조합에서 ㄹ/ㄴ이 ㅇ으로 바뀐다 (려→여, 리→이, 녀→여 등).
const I_LIKE_MEDIALS = new Set<number>([2, 6, 12, 17, 20]);

export type Jamo = { cho: number; jung: number; jong: number } | null;

export const CHOSUNG_LIST = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'] as const;

export function decompose(char: string): Jamo {
  // 한 글자가 아니거나 한글 음절 범위를 벗어나면 분해하지 않는다.
  if (char.length !== 1) return null;
  const code = char.charCodeAt(0) - HANGUL_BASE;
  if (code < 0 || code >= INITIAL_COUNT * MEDIAL_COUNT * FINAL_COUNT) return null;
  const cho = Math.floor(code / (MEDIAL_COUNT * FINAL_COUNT));
  const jung = Math.floor((code % (MEDIAL_COUNT * FINAL_COUNT)) / FINAL_COUNT);
  const jong = code % FINAL_COUNT;
  return { cho, jung, jong };
}

function compose(cho: number, jung: number, jong: number): string {
  return String.fromCharCode(HANGUL_BASE + cho * MEDIAL_COUNT * FINAL_COUNT + jung * FINAL_COUNT + jong);
}

/**
 * 두음법칙상 이 글자로 이어받을 때 "허용되는" 시작 글자들을 돌려준다.
 * 항상 자기 자신을 포함한다(원형 그대로 쓰는 표기도 허용되므로).
 *
 * 규칙:
 *   초성 ㄹ + ㅣ계열 중성 → ㅇ (려→여, 리→이)
 *   초성 ㄹ + 그 외 중성 → ㄴ (라→나, 로→노)
 *   초성 ㄴ + ㅣ계열 중성 → ㅇ (녀→여, 뇨→요)
 *   그 외는 변화 없음
 */
export function getAcceptableHeads(char: string): string[] {
  const jamo = decompose(char);
  if (!jamo) return [char];

  const { cho, jung, jong } = jamo;
  const isILike = I_LIKE_MEDIALS.has(jung);

  // 자기 자신은 항상 포함. Set으로 중복 방지.
  const result = new Set<string>([char]);

  if (cho === CHO_R) {
    // ㄹ → ㅣ계열이면 ㅇ, 아니면 ㄴ
    result.add(compose(isILike ? CHO_O : CHO_N, jung, jong));
  } else if (cho === CHO_N && isILike) {
    // ㄴ + ㅣ계열 → ㅇ
    result.add(compose(CHO_O, jung, jong));
  }

  return [...result];
}

// ─────────────────────────────────────────────────────────────
// 규칙 검증기
// ─────────────────────────────────────────────────────────────
//
// Dictionary는 타입만 쓰므로 `import type`로 가져온다.
// (dictionary.ts가 rules.ts를 import하므로 값 import는 순환참조가 된다.
//  type-only import는 컴파일 시 지워지기 때문에 순환이 생기지 않는다.)
import type { Dictionary } from './dictionary';

// prev의 마지막 글자에 두음법칙을 적용한 허용 시작 글자 집합에 next의 첫 글자가 있는지만 보면 된다.
// (canFollow는 사전/재사용/한방 여부는 신경 쓰지 않는다 — 연결 가능성만 본다.)
export function canFollow(prev: string, next: string): boolean {
  if (!prev || !next) return false;
  const lastChar = prev[prev.length - 1];
  const firstChar = next[0];
  return getAcceptableHeads(lastChar).includes(firstChar);
}

// 한방 단어 = 이어받을 수 있는 단어가 이 단어 자기 자신을 제외하면 0개인 단어.
// usedWords를 따로 보지 않고 "<= 1"로 판정하는 이유: 아직 제출 전이라면
// 방금 넣은 word 자신도 startsWithCount에 포함돼 있다. 실제 남는 후보가 0이면
// 바로 한방이므로 "자기 자신만 있는" 경우도 한방으로 간주한다는 규칙을 따른다.
export function isDeadEnd(word: string, dict: Dictionary): boolean {
  if (!word) return true;
  const lastChar = word[word.length - 1];
  return dict.countFollowups(lastChar) <= 1;
}

// 검증 순서는 "싼 체크 먼저, 비싼/조건부 체크 나중".
// 1) 사전에 있는지를 가장 먼저 — 존재하지도 않는 단어에 두음법칙/한방 계산을 하지 않기 위해.
// 2) 길이(2글자 이상) — 한 글자 단어는 애초에 끝말잇기로 성립 X.
// 3) 재사용 금지 — O(1) Set 조회로 빠르게 컷.
// 4) 연결(canFollow) — prev가 있을 때만.
// 5) 한방 — 마지막에 두는 이유: 위 체크가 다 통과했을 때만 의미 있음.
export type ValidateMoveArgs = {
  prev: string | null;
  next: string;
  usedWords: Set<string>;
  dict: Dictionary;
};

export type ValidateMoveResult = { ok: true } | { ok: false; reason: string };

export function validateMove(args: ValidateMoveArgs): ValidateMoveResult {
  const { prev, next, usedWords, dict } = args;

  if (!dict.isWord(next)) {
    return { ok: false, reason: '사전에 없는 단어입니다' };
  }
  if (next.length < 2) {
    return { ok: false, reason: '2글자 이상이어야 합니다' };
  }
  if (usedWords.has(next)) {
    return { ok: false, reason: '이미 사용된 단어입니다' };
  }
  if (prev && !canFollow(prev, next)) {
    return { ok: false, reason: '앞 단어와 이어지지 않습니다' };
  }
  if (isDeadEnd(next, dict)) {
    return { ok: false, reason: '한방 단어는 사용할 수 없습니다' };
  }
  return { ok: true };
}

// (1주차 CLI판에는 `require.main === module`로 자체 테스트 블록이 있었지만,
//  웹 번들에서는 module이 정의돼 있지 않아 에러 → 여기선 제거.
//  테스트가 필요하면 lib/engine 바깥의 Node 스크립트에서 별도로 돌릴 것.)
