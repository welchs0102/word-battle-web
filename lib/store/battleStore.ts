// Zustand 스토어 — 전투 한 판의 상태와 진행을 UI에 공급한다.
//
// 핵심 원칙(브리프 인용): "엔진(Battle)은 순수하게 두고, 스토어는 엔진 호출 결과를 이벤트로 바꿔주는 번역기"
// → 3주차에 "엔진 호출을 서버 응답으로" 대체하기 쉬움. 액션 시그니처와 이벤트 모양을 지키면 됨.
//
// events 큐는 UI(HP바 플래시, 화면 쉐이크, K.O. 컷 등)가 "언제 무엇을 트리거할지"를 구독하는 채널.
// UI는 애니메이션이 끝나면 consumeEvent(id)로 큐에서 제거한다.

import { create } from 'zustand';
import { Battle } from '../engine/game';
import { Dictionary, createDictionary } from '../engine/dictionary';
import { decide, type Difficulty } from '../bot/bot';

export type BattleEventKind = 'submit' | 'hit' | 'miss' | 'timeout' | 'ko';

export type BattleEvent = {
  id: string;
  kind: BattleEventKind;
  target?: 0 | 1; // 데미지 받는 쪽 / K.O. 당한 쪽
  word?: string;
  reason?: string;
};

export type UIPlayer = { name: string; hp: number; maxHp: number };
export type WordLogEntry = { word: string; speaker: 0 | 1 };

export type BattleState = {
  status: 'idle' | 'loading' | 'playing' | 'ended';
  dict: Dictionary | null;
  battle: Battle | null;
  currentTurn: 0 | 1;
  prevWord: string | null;
  players: [UIPlayer, UIPlayer];
  usedWords: string[];
  wordLog: WordLogEntry[];
  winner: number | null;
  difficulty: Difficulty;
  events: BattleEvent[];

  // actions
  init: () => Promise<void>;
  startBattle: (difficulty: Difficulty) => void;
  submitPlayerWord: (word: string) => void;
  runBotTurn: () => Promise<void>;
  timeout: () => void;
  consumeEvent: (id: string) => void;
};

const PLAYER_NAME = 'YOU';
const BOT_NAME = 'BOT';

let eventCounter = 0;
function mkEvent(e: Omit<BattleEvent, 'id'>): BattleEvent {
  // id는 React key용. 같은 프레임에 여러 이벤트가 쌓일 수 있으니 카운터로 유니크하게.
  return { id: `evt-${++eventCounter}`, ...e };
}

// Battle 상태를 그대로 UI state로 투영하는 헬퍼.
// 매 액션 끝에 호출해서 players/usedWords/turn/winner를 동기화한다.
function project(battle: Battle): Pick<BattleState, 'players' | 'usedWords' | 'currentTurn' | 'prevWord' | 'winner' | 'status'> {
  return {
    players: [
      { name: battle.players[0].name, hp: battle.players[0].hp, maxHp: battle.config.maxHp },
      { name: battle.players[1].name, hp: battle.players[1].hp, maxHp: battle.config.maxHp },
    ],
    usedWords: [...battle.usedWords],
    currentTurn: battle.turn,
    prevWord: battle.prevWord,
    winner: battle.winner,
    status: battle.winner !== null ? 'ended' : 'playing',
  };
}

export const useBattleStore = create<BattleState>((set, get) => ({
  status: 'idle',
  dict: null,
  battle: null,
  currentTurn: 0,
  prevWord: null,
  players: [
    { name: PLAYER_NAME, hp: 30, maxHp: 30 },
    { name: BOT_NAME, hp: 30, maxHp: 30 },
  ],
  usedWords: [],
  wordLog: [],
  winner: null,
  difficulty: 'easy',
  events: [],

  init: async () => {
    const { status, dict } = get();
    if (status === 'loading' || dict) return; // 중복 로드 방지
    set({ status: 'loading' });
    const d = await createDictionary();
    set({ dict: d, status: 'idle' });
  },

  startBattle: (difficulty) => {
    const dict = get().dict;
    if (!dict) throw new Error('init() 먼저 호출하세요');
    const battle = new Battle(PLAYER_NAME, BOT_NAME, dict);
    set({
      battle,
      difficulty,
      events: [],
      wordLog: [],
      ...project(battle),
      status: 'playing',
    });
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
    const { battle, dict, difficulty } = get();
    if (!battle || !dict || battle.winner !== null) return;
    if (battle.turn !== 1) return;

    const snapshotBattle = battle;
    const MAX_RETRIES = 3;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      const decision = decide(difficulty, {
        prevWord: battle.prevWord,
        usedWords: battle.usedWords,
        dict,
      });

      await new Promise((r) => setTimeout(r, attempt === 0 ? decision.thinkMs : 500));
      if (get().battle !== snapshotBattle || snapshotBattle.winner !== null) return;
      if (battle.turn !== 1) return;

      const { events, wordLog } = get();
      const nextEvents = [...events];

      if (decision.word === null) {
        // 후보가 없음 — 봇에게 페널티, 턴은 유지하고 재시도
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

      // 봇이 잘못 제출 — 엔진이 이미 데미지 처리, 턴 유지(switchTurnOnFail: false)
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

    // 재시도 소진 — 타임아웃으로 턴 넘김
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
