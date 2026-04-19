import type { BattleEvent, UIPlayer, WordLogEntry } from './store/battleStore';

// ── 클라이언트 → 서버 ──────────────────────────────────────
export type ClientMsg =
  | { type: 'join'; name: string }
  | { type: 'submit'; word: string }
  | { type: 'rematch' }
  | { type: 'forfeit' };

// ── 서버 → 클라이언트 ──────────────────────────────────────
export type ServerMsg =
  | { type: 'waiting' }
  | { type: 'start'; you: 0 | 1; state: GameState }
  | { type: 'events'; events: BattleEvent[] }
  | { type: 'state'; state: GameState }
  | { type: 'ended'; winner: 0 | 1; state: GameState }
  | { type: 'opponent-disconnected' }
  | { type: 'opponent-reconnected' }
  | { type: 'opponent-left'; reason: 'forfeit' | 'timeout' }
  | { type: 'error'; message: string };

export type GameState = {
  players: [UIPlayer, UIPlayer];
  currentTurn: 0 | 1;
  prevWord: string | null;
  wordLog: WordLogEntry[];
  timerLeft: number;
};
