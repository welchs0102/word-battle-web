// 브라우저용 단어 사전.
// 1주차 CLI판은 fs.readFileSync로 로컬 파일을 읽었는데,
// 웹에선 그게 불가능하므로 public/data/words.txt를 fetch로 가져온다.
// (public/ 아래 파일은 Next.js가 정적 자원으로 /data/words.txt 경로에 서빙해줌.)
//
// 클래스의 모양과 메서드 시그니처는 1주차와 최대한 동일하게 유지 —
// rules.ts / game.ts가 그대로 재사용되도록 하기 위함.

import { getAcceptableHeads, decompose, CHOSUNG_LIST } from './rules';

export class Dictionary {
  readonly wordSet: Set<string>;
  readonly startsWithCount: Map<string, number>;
  readonly wordsByHead: Map<string, string[]>;
  readonly wordsByChosungPair: Map<string, string[]>;

  constructor(text: string) {
    this.wordSet = new Set<string>();
    this.startsWithCount = new Map<string, number>();
    this.wordsByHead = new Map<string, string[]>();
    this.wordsByChosungPair = new Map<string, string[]>();

    for (const line of text.split(/\r?\n/)) {
      const word = line.trim();
      if (!word) continue;
      if (this.wordSet.has(word)) continue;
      this.wordSet.add(word);
      const head = word[0];
      this.startsWithCount.set(head, (this.startsWithCount.get(head) ?? 0) + 1);
      let bucket = this.wordsByHead.get(head);
      if (!bucket) {
        bucket = [];
        this.wordsByHead.set(head, bucket);
      }
      bucket.push(word);

      if (word.length === 2) {
        const j0 = decompose(word[0]);
        const j1 = decompose(word[1]);
        if (j0 && j1) {
          const key = CHOSUNG_LIST[j0.cho] + CHOSUNG_LIST[j1.cho];
          let pairBucket = this.wordsByChosungPair.get(key);
          if (!pairBucket) {
            pairBucket = [];
            this.wordsByChosungPair.set(key, pairBucket);
          }
          pairBucket.push(word);
        }
      }
    }
  }

  isWord(word: string): boolean {
    return this.wordSet.has(word);
  }

  countFollowups(lastChar: string): number {
    const heads = getAcceptableHeads(lastChar);
    let total = 0;
    for (const h of heads) {
      total += this.startsWithCount.get(h) ?? 0;
    }
    return total;
  }

  // 두음법칙 후보 배열(getAcceptableHeads 결과)을 그대로 받아 모든 후속 단어를 합쳐 돌려준다.
  // 정렬/중복 제거는 하지 않는다 — 각 버킷 내에서 단어는 이미 고유하고, 두음 후보들끼리는 서로 다른 초성이라 교집합이 없음.
  getWordsStartingWith(chars: string[]): string[] {
    const result: string[] = [];
    for (const c of chars) {
      const bucket = this.wordsByHead.get(c);
      if (bucket) result.push(...bucket);
    }
    return result;
  }

  getChosungPairWords(cho1: string, cho2: string): string[] {
    return this.wordsByChosungPair.get(cho1 + cho2) ?? [];
  }

  countChosungPairWords(cho1: string, cho2: string): number {
    return this.wordsByChosungPair.get(cho1 + cho2)?.length ?? 0;
  }
}

// 비동기 팩토리. 페이지에서 await createDictionary() 한 번 호출하면 끝.
// 캐시는 상위 레이어(Zustand 스토어)가 책임 — 여기선 매번 새로 만들되,
// fetch에 cache: 'force-cache'를 줘서 브라우저/Next.js가 중복 다운로드를 막게 한다.
export async function createDictionary(url: string = '/data/words.txt'): Promise<Dictionary> {
  const res = await fetch(url, { cache: 'force-cache' });
  if (!res.ok) {
    throw new Error(`단어 사전 로드 실패 (${res.status}): ${url}`);
  }
  const text = await res.text();
  return new Dictionary(text);
}
