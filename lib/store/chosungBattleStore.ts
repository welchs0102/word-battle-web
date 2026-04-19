import { create } from 'zustand';
import { ChosungBattle } from '../engine/chosung-game';
import { Dictionary, createDictionary } from '../engine/dictionary';
import { decideChosung, pickBotChosung, type Difficulty } from '../bot/chosung-bot';
import type { BattleEvent, BattleEventKind, UIPlayer, WordLogEntry } from './battleStore';

export type ChosungBattleStatus = 'idle' | 'loading' | 'picking' | 'playing' | 'ended';

export type ChosungBattleState = {
  status: ChosungBattleStatus;
  dict: Dictionary | null;
  battle: ChosungBattle | null;
  currentTurn: 0 | 1;
  players: [UIPlayer, UIPlayer];
  usedWords: string[];
  wordLog: WordLogEntry[];
  winner: number | null;
  difficulty: Difficulty;
  events: BattleEvent[];
  playerChosung: string | null;
  botChosung: string | null;
  cho1: string;
  cho2: string;

  init: () => Promise<void>;
  startPicking: (difficulty: Difficulty) => void;
  pickChosung: (cho: string) => void;
  submitPlayerWord: (word: string) => void;
  runBotTurn: () => Promise<void>;
  timeout: () => void;
  consumeEvent: (id: string) => void;
};

const PLAYER_NAME = 'YOU';
const BOT_NAME = 'BOT';

let eventCounter = 0;
function mkEvent(e: Omit<BattleEvent, 'id'>): BattleEvent {
  return { id: `cs-evt-${++eventCounter}`, ...e };
}

function project(battle: ChosungBattle): Pick<ChosungBattleState, 'players' | 'usedWords' | 'currentTurn' | 'winner' | 'status'> {
  return {
    players: [
      { name: battle.players[0].name, hp: battle.players[0].hp, maxHp: battle.config.maxHp },
      { name: battle.players[1].name, hp: battle.players[1].hp, maxHp: battle.config.maxHp },
    ],
    usedWords: [...battle.usedWords],
    currentTurn: battle.turn,
    winner: battle.winner,
    status: battle.winner !== null ? 'ended' : 'playing',
  };
}

export const useChosungBattleStore = create<ChosungBattleState>((set, get) => ({
  status: 'idle',
  dict: null,
  battle: null,
  currentTurn: 0,
  players: [
    { name: PLAYER_NAME, hp: 30, maxHp: 30 },
    { name: BOT_NAME, hp: 30, maxHp: 30 },
  ],
  usedWords: [],
  wordLog: [],
  winner: null,
  difficulty: 'easy',
  events: [],
  playerChosung: null,
  botChosung: null,
  cho1: '',
  cho2: '',

  init: async () => {
    const { status, dict } = get();
    if (status === 'loading' || dict) return;
    set({ status: 'loading' });
    const d = await createDictionary();
    set({ dict: d, status: 'idle' });
  },

  startPicking: (difficulty) => {
    set({
      status: 'picking',
      difficulty,
      playerChosung: null,
      botChosung: null,
      cho1: '',
      cho2: '',
      battle: null,
      events: [],
      wordLog: [],
      winner: null,
    });
  },

  pickChosung: (cho) => {
    const { dict, difficulty } = get();
    if (!dict) return;

    const botCho = pickBotChosung(difficulty, dict);

    set({ playerChosung: cho, botChosung: botCho });

    setTimeout(() => {
      const { dict: d, difficulty: diff } = get();
      if (!d) return;

      const cho1 = cho;
      const cho2 = botCho;

      const battle = new ChosungBattle(PLAYER_NAME, BOT_NAME, d, cho1, cho2);
      set({
        battle,
        cho1,
        cho2,
        events: [],
        wordLog: [],
        ...project(battle),
        status: 'playing',
      });
    }, 1500);
  },

  submitPlayerWord: (word) => {
    const { battle, events, wordLog } = get();
    if (!battle || battle.winner !== null) return;

    const result = battle.submit(word);
    const nextEvents = [...events];
    let nextWordLog = wordLog;

    if (result.accepted) {
      nextEvents.push(mkEvent({ kind: 'submit', word, target: 1 }));
      nextWordLog = [...wordLog, { word, speaker: 0 as const }];
    } else {
      nextEvents.push(mkEvent({ kind: 'miss', word, reason: result.reason, target: 0 }));
      nextEvents.push(mkEvent({ kind: 'hit', target: 0 }));
    }

    const projected = project(battle);
    if (projected.winner !== null) {
      nextEvents.push(mkEvent({ kind: 'ko', target: projected.winner === 0 ? 1 : 0 }));
    }

    set({ ...projected, events: nextEvents, wordLog: nextWordLog });
  },

  runBotTurn: async () => {
    const { battle, dict, difficulty, cho1, cho2 } = get();
    if (!battle || !dict || battle.winner !== null) return;
    if (battle.turn !== 1) return;

    const snapshotBattle = battle;
    const MAX_RETRIES = 3;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      const decision = decideChosung(difficulty, {
        cho1,
        cho2,
        usedWords: battle.usedWords,
        dict,
      });

      await new Promise((r) => setTimeout(r, attempt === 0 ? decision.thinkMs : 500));
      if (get().battle !== snapshotBattle || snapshotBattle.winner !== null) return;
      if (battle.turn !== 1) return;

      const { events, wordLog } = get();
      const nextEvents = [...events];

      if (decision.word === null) {
        battle.players[1].hp -= battle.config.damageOnFail;
        if (battle.players[1].hp <= 0) {
          battle.players[1].hp = 0;
          battle.winner = 0;
        }
        nextEvents.push(mkEvent({ kind: 'timeout', target: 1 }));
        nextEvents.push(mkEvent({ kind: 'hit', target: 1 }));
        const projected = project(battle);
        if (projected.winner !== null) {
          nextEvents.push(mkEvent({ kind: 'ko', target: 1 }));
          set({ ...projected, events: nextEvents });
          return;
        }
        set({ ...projected, events: nextEvents });
        continue;
      }

      const result = battle.submit(decision.word);
      if (result.accepted) {
        nextEvents.push(mkEvent({ kind: 'submit', word: decision.word, target: 0 }));
        const nextWordLog = [...wordLog, { word: decision.word, speaker: 1 as const }];
        const projected = project(battle);
        if (projected.winner !== null) {
          nextEvents.push(mkEvent({ kind: 'ko', target: projected.winner === 0 ? 1 : 0 }));
        }
        set({ ...projected, events: nextEvents, wordLog: nextWordLog });
        return;
      }

      nextEvents.push(mkEvent({ kind: 'miss', word: decision.word, reason: result.reason, target: 1 }));
      nextEvents.push(mkEvent({ kind: 'hit', target: 1 }));
      const projected = project(battle);
      if (projected.winner !== null) {
        nextEvents.push(mkEvent({ kind: 'ko', target: 1 }));
        set({ ...projected, events: nextEvents });
        return;
      }
      set({ ...projected, events: nextEvents });
    }

    const { events } = get();
    battle.timeout();
    const nextEvents = [...events,
      mkEvent({ kind: 'timeout', target: 1 }),
      mkEvent({ kind: 'hit', target: 1 }),
    ];
    const projected = project(battle);
    if (projected.winner !== null) {
      nextEvents.push(mkEvent({ kind: 'ko', target: projected.winner === 0 ? 1 : 0 }));
    }
    set({ ...projected, events: nextEvents });
  },

  timeout: () => {
    const { battle, events } = get();
    if (!battle || battle.winner !== null) return;

    const loser = battle.turn;
    battle.timeout();
    const nextEvents = [...events,
      mkEvent({ kind: 'timeout', target: loser }),
      mkEvent({ kind: 'hit', target: loser }),
    ];

    const projected = project(battle);
    if (projected.winner !== null) {
      nextEvents.push(mkEvent({ kind: 'ko', target: projected.winner === 0 ? 1 : 0 }));
    }

    set({ ...projected, events: nextEvents });
  },

  consumeEvent: (id) => {
    set((s) => ({ events: s.events.filter((e) => e.id !== id) }));
  },
}));
