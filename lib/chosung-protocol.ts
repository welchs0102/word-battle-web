import type { BattleEvent, UIPlayer, WordLogEntry } from './store/battleStore';

export type ChosungClientMsg =
  | { type: 'join'; name: string }
  | { type: 'pick-chosung'; chosung: string }
  | { type: 'submit'; word: string }
  | { type: 'rematch' }
  | { type: 'forfeit' };

export type ChosungServerMsg =
  | { type: 'waiting' }
  | { type: 'picking'; you: 0 | 1 }
  | { type: 'chosung-picked'; player: 0 | 1; chosung: string }
  | { type: 'start'; you: 0 | 1; state: ChosungGameState }
  | { type: 'events'; events: BattleEvent[] }
  | { type: 'state'; state: ChosungGameState }
  | { type: 'ended'; winner: 0 | 1; state: ChosungGameState }
  | { type: 'opponent-disconnected' }
  | { type: 'opponent-reconnected' }
  | { type: 'opponent-left'; reason: 'forfeit' | 'timeout' }
  | { type: 'error'; message: string };

export type ChosungGameState = {
  players: [UIPlayer, UIPlayer];
  currentTurn: 0 | 1;
  cho1: string;
  cho2: string;
  wordLog: WordLogEntry[];
  timerLeft: number;
};
