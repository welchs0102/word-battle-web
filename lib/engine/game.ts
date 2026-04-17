// 대전 한 판의 상태와 진행을 담당하는 Battle 클래스.
// "순수" 상태 머신처럼 짠다 — 타이머/입출력/네트워크 같은 부수효과 없음.
// 이렇게 하면 나중에 서버/웹UI에 붙일 때 이 클래스를 그대로 재사용할 수 있고,
// 테스트도 "특정 입력 → 특정 상태 변화" 형태로 단순하게 짤 수 있다.

import type { Dictionary } from './dictionary';
import { validateMove } from './rules';

export type Player = { name: string; hp: number };

export type BattleConfig = {
  maxHp: number;
  damageOnFail: number;
  turnTimeoutMs: number;
  // 실패(오답) 시 턴을 넘길지 여부.
  // 지금은 false (현재 플레이어가 HP만 잃고 턴 유지) — 규칙 초안대로.
  // 나중에 "상대에게 패널티 턴을 준다"로 바꾸고 싶으면 true로.
  switchTurnOnFail: boolean;
};

export type SubmitResult = {
  accepted: boolean;
  reason?: string;
  damageDealtTo?: number; // 이번 제출로 HP가 깎인 플레이어 인덱스 (0 | 1)
};

const DEFAULT_CONFIG: BattleConfig = {
  maxHp: 30,
  damageOnFail: 10,
  turnTimeoutMs: 10000,
  switchTurnOnFail: false,
};

export class Battle {
  readonly config: BattleConfig;
  readonly dict: Dictionary;

  players: [Player, Player];
  turn: 0 | 1 = 0;
  prevWord: string | null = null;
  usedWords: Set<string> = new Set();
  winner: number | null = null;

  constructor(
    player0Name: string,
    player1Name: string,
    dict: Dictionary,
    config: Partial<BattleConfig> = {},
  ) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.dict = dict;
    this.players = [
      { name: player0Name, hp: this.config.maxHp },
      { name: player1Name, hp: this.config.maxHp },
    ];
  }

  // 현재 턴 플레이어가 단어를 제출할 때 호출. 상태 변경은 전부 이 메서드 안에서만 일어난다.
  submit(word: string): SubmitResult {
    // 게임 끝난 뒤 들어온 입력은 조용히 거부 — 이미 승자가 정해졌으면 상태를 더 바꾸지 않는다.
    if (this.winner !== null) {
      return { accepted: false, reason: '이미 게임이 종료되었습니다' };
    }

    const result = validateMove({
      prev: this.prevWord,
      next: word,
      usedWords: this.usedWords,
      dict: this.dict,
    });

    if (!result.ok) {
      // 실패 처리 — 현재 턴 플레이어가 데미지.
      const damagedIdx = this.turn;
      this.damage(damagedIdx);
      if (this.config.switchTurnOnFail) this.switchTurn();
      return { accepted: false, reason: result.reason, damageDealtTo: damagedIdx };
    }

    // 성공 — 단어 기록하고 턴 넘김.
    this.usedWords.add(word);
    this.prevWord = word;
    this.switchTurn();
    return { accepted: true };
  }

  // 턴 제한시간 초과. 타이머는 CLI/서버 쪽에서 돌리고, 만료되면 이 메서드를 호출해달라는 의미.
  // 타임아웃은 "상대에게 턴을 넘긴다"가 자연스러우므로 switchTurnOnFail과 무관하게 항상 턴 전환.
  timeout(): SubmitResult {
    if (this.winner !== null) {
      return { accepted: false, reason: '이미 게임이 종료되었습니다' };
    }
    const damagedIdx = this.turn;
    this.damage(damagedIdx);
    this.switchTurn();
    return { accepted: false, reason: '시간 초과', damageDealtTo: damagedIdx };
  }

  // ── 내부 헬퍼 ───────────────────────────────────────────────
  private damage(idx: 0 | 1): void {
    const p = this.players[idx];
    p.hp -= this.config.damageOnFail;
    if (p.hp <= 0) {
      p.hp = 0;
      this.winner = idx === 0 ? 1 : 0; // HP가 먼저 0이 된 쪽의 반대.
    }
  }

  private switchTurn(): void {
    this.turn = this.turn === 0 ? 1 : 0;
  }
}
