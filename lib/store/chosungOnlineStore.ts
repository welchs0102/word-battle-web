import { create } from 'zustand';
import PartySocket from 'partysocket';
import type { ChosungClientMsg, ChosungServerMsg, ChosungGameState } from '../chosung-protocol';
import type { BattleEvent, UIPlayer, WordLogEntry } from './battleStore';

export type ChosungOnlineStatus =
  | 'idle'
  | 'connecting'
  | 'waiting'
  | 'picking'
  | 'playing'
  | 'ended'
  | 'opponent-left'
  | 'error';

export type ConnectionWarning = 'disconnected' | null;

export type ChosungOnlineState = {
  status: ChosungOnlineStatus;
  socket: PartySocket | null;
  roomCode: string | null;
  myIndex: 0 | 1 | null;
  players: [UIPlayer, UIPlayer];
  currentTurn: 0 | 1;
  cho1: string;
  cho2: string;
  myChosung: string | null;
  opponentChosung: string | null;
  wordLog: WordLogEntry[];
  winner: number | null;
  timerLeft: number;
  stateSeq: number;
  events: BattleEvent[];
  errorMessage: string | null;
  connectionWarning: ConnectionWarning;
  opponentLeftReason: 'forfeit' | 'timeout' | null;

  createRoom: (name: string, host: string) => void;
  joinRoom: (name: string, roomCode: string, host: string) => void;
  pickChosung: (chosung: string) => void;
  submitWord: (word: string) => void;
  rematch: () => void;
  disconnect: () => void;
  consumeEvent: (id: string) => void;
};

const DEFAULT_PLAYERS: [UIPlayer, UIPlayer] = [
  { name: 'P1', hp: 30, maxHp: 30 },
  { name: 'P2', hp: 30, maxHp: 30 },
];

function generateRoomCode(): string {
  return Math.random().toString(36).substring(2, 6).toUpperCase();
}

export const useChosungOnlineStore = create<ChosungOnlineState>((set, get) => ({
  status: 'idle',
  socket: null,
  roomCode: null,
  myIndex: null,
  players: DEFAULT_PLAYERS,
  currentTurn: 0,
  cho1: '',
  cho2: '',
  myChosung: null,
  opponentChosung: null,
  wordLog: [],
  winner: null,
  timerLeft: 10,
  stateSeq: 0,
  events: [],
  errorMessage: null,
  connectionWarning: null,
  opponentLeftReason: null,

  createRoom: (name, host) => {
    const roomCode = generateRoomCode();
    get().disconnect();
    connectSocket(name, roomCode, host, set, get);
    set({ roomCode, status: 'connecting' });
  },

  joinRoom: (name, roomCode, host) => {
    get().disconnect();
    connectSocket(name, roomCode.toUpperCase(), host, set, get);
    set({ roomCode: roomCode.toUpperCase(), status: 'connecting' });
  },

  pickChosung: (chosung) => {
    const { socket, status } = get();
    if (!socket || status !== 'picking') return;
    const msg: ChosungClientMsg = { type: 'pick-chosung', chosung };
    socket.send(JSON.stringify(msg));
  },

  submitWord: (word) => {
    const { socket, status } = get();
    if (!socket || status !== 'playing') return;
    const msg: ChosungClientMsg = { type: 'submit', word };
    socket.send(JSON.stringify(msg));
  },

  rematch: () => {
    const { socket } = get();
    if (!socket) return;
    const msg: ChosungClientMsg = { type: 'rematch' };
    socket.send(JSON.stringify(msg));
  },

  disconnect: () => {
    const { socket, status } = get();
    if (socket) {
      if (status === 'playing') {
        const msg: ChosungClientMsg = { type: 'forfeit' };
        socket.send(JSON.stringify(msg));
      }
      socket.close();
    }
    set({
      socket: null,
      status: 'idle',
      roomCode: null,
      myIndex: null,
      winner: null,
      events: [],
      wordLog: [],
      stateSeq: 0,
      errorMessage: null,
      connectionWarning: null,
      opponentLeftReason: null,
      myChosung: null,
      opponentChosung: null,
      cho1: '',
      cho2: '',
    });
  },

  consumeEvent: (id) => {
    set((s) => ({ events: s.events.filter((e) => e.id !== id) }));
  },
}));

function connectSocket(
  name: string,
  roomCode: string,
  host: string,
  set: (partial: Partial<ChosungOnlineState>) => void,
  get: () => ChosungOnlineState,
) {
  const socket = new PartySocket({
    host,
    room: roomCode,
    party: 'chosung',
  });

  socket.addEventListener('open', () => {
    const msg: ChosungClientMsg = { type: 'join', name };
    socket.send(JSON.stringify(msg));
  });

  socket.addEventListener('message', (e) => {
    const msg: ChosungServerMsg = JSON.parse(e.data);
    handleServerMsg(msg, set, get);
  });

  socket.addEventListener('close', () => {
    const { status } = get();
    if (status !== 'idle') {
      set({ status: 'opponent-left', socket: null });
    }
  });

  set({ socket });
}

function applyState(state: ChosungGameState): Partial<ChosungOnlineState> {
  return {
    players: state.players,
    currentTurn: state.currentTurn,
    cho1: state.cho1,
    cho2: state.cho2,
    wordLog: state.wordLog,
    timerLeft: state.timerLeft,
  };
}

function handleServerMsg(
  msg: ChosungServerMsg,
  set: (partial: Partial<ChosungOnlineState>) => void,
  get: () => ChosungOnlineState,
) {
  switch (msg.type) {
    case 'waiting':
      set({ status: 'waiting' });
      break;

    case 'picking':
      set({
        status: 'picking',
        myIndex: msg.you,
        myChosung: null,
        opponentChosung: null,
      });
      break;

    case 'chosung-picked': {
      const { myIndex } = get();
      if (msg.player === myIndex) {
        set({ myChosung: msg.chosung });
      } else {
        set({ opponentChosung: msg.chosung });
      }
      break;
    }

    case 'start':
      set({
        status: 'playing',
        myIndex: msg.you,
        winner: null,
        events: [],
        stateSeq: get().stateSeq + 1,
        connectionWarning: null,
        ...applyState(msg.state),
      });
      break;

    case 'events': {
      const { events } = get();
      set({ events: [...events, ...msg.events] });
      break;
    }

    case 'state':
      set({ ...applyState(msg.state), stateSeq: get().stateSeq + 1 });
      break;

    case 'ended':
      set({
        status: 'ended',
        winner: msg.winner,
        ...applyState(msg.state),
      });
      break;

    case 'opponent-disconnected':
      set({ connectionWarning: 'disconnected' });
      break;

    case 'opponent-reconnected':
      set({ connectionWarning: null });
      break;

    case 'opponent-left':
      set({ status: 'opponent-left', opponentLeftReason: msg.reason, connectionWarning: null });
      break;

    case 'error':
      set({ status: 'error', errorMessage: msg.message });
      break;
  }
}
