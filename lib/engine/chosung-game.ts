import type { Dictionary } from './dictionary';
import { validateChosungMove } from './chosung-rules';

export type Player = { name: string; hp: number };

export type ChosungBattleConfig = {
  maxHp: number;
  damageOnFail: number;
  turnTimeoutMs: number;
  switchTurnOnFail: boolean;
};

export type SubmitResult = {
  accepted: boolean;
  reason?: string;
  damageDealtTo?: number;
};

const DEFAULT_CONFIG: ChosungBattleConfig = {
  maxHp: 30,
  damageOnFail: 10,
  turnTimeoutMs: 10000,
  switchTurnOnFail: false,
};

export class ChosungBattle {
  readonly config: ChosungBattleConfig;
  readonly dict: Dictionary;
  readonly cho1: string;
  readonly cho2: string;

  players: [Player, Player];
  turn: 0 | 1 = 0;
  usedWords: Set<string> = new Set();
  winner: number | null = null;

  constructor(
    player0Name: string,
    player1Name: string,
    dict: Dictionary,
    cho1: string,
    cho2: string,
    config: Partial<ChosungBattleConfig> = {},
  ) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.dict = dict;
    this.cho1 = cho1;
    this.cho2 = cho2;
    this.players = [
      { name: player0Name, hp: this.config.maxHp },
      { name: player1Name, hp: this.config.maxHp },
    ];
  }

  submit(word: string): SubmitResult {
    if (this.winner !== null) {
      return { accepted: false, reason: '이미 게임이 종료되었습니다' };
    }

    const result = validateChosungMove({
      word,
      cho1: this.cho1,
      cho2: this.cho2,
      usedWords: this.usedWords,
      dict: this.dict,
    });

    if (!result.ok) {
      const damagedIdx = this.turn;
      this.damage(damagedIdx);
      if (this.config.switchTurnOnFail) this.switchTurn();
      return { accepted: false, reason: result.reason, damageDealtTo: damagedIdx };
    }

    this.usedWords.add(word);
    this.switchTurn();
    return { accepted: true };
  }

  timeout(): SubmitResult {
    if (this.winner !== null) {
      return { accepted: false, reason: '이미 게임이 종료되었습니다' };
    }
    const damagedIdx = this.turn;
    this.damage(damagedIdx);
    this.switchTurn();
    return { accepted: false, reason: '시간 초과', damageDealtTo: damagedIdx };
  }

  private damage(idx: 0 | 1): void {
    const p = this.players[idx];
    p.hp -= this.config.damageOnFail;
    if (p.hp <= 0) {
      p.hp = 0;
      this.winner = idx === 0 ? 1 : 0;
    }
  }

  private switchTurn(): void {
    this.turn = this.turn === 0 ? 1 : 0;
  }
}
