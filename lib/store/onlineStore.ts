import { create } from 'zustand';
import PartySocket from 'partysocket';
import type { ClientMsg, ServerMsg, GameState } from '../protocol';
import type { BattleEvent, UIPlayer, WordLogEntry } from './battleStore';

export type OnlineStatus =
  | 'idle'
  | 'connecting'
  | 'waiting'
  | 'playing'
  | 'ended'
  | 'opponent-left'
  | 'error';

export type ConnectionWarning = 'disconnected' | null;

export type OnlineState = {
  status: OnlineStatus;
  socket: PartySocket | null;
  roomCode: string | null;
  myIndex: 0 | 1 | null;
  players: [UIPlayer, UIPlayer];
  currentTurn: 0 | 1;
  prevWord: string | null;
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

export const useOnlineStore = create<OnlineState>((set, get) => ({
  status: 'idle',
  socket: null,
  roomCode: null,
  myIndex: null,
  players: DEFAULT_PLAYERS,
  currentTurn: 0,
  prevWord: null,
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

  submitWord: (word) => {
    const { socket, status } = get();
    if (!socket || status !== 'playing') return;
    const msg: ClientMsg = { type: 'submit', word };
    socket.send(JSON.stringify(msg));
  },

  rematch: () => {
    const { socket } = get();
    if (!socket) return;
    const msg: ClientMsg = { type: 'rematch' };
    socket.send(JSON.stringify(msg));
  },

  disconnect: () => {
    const { socket, status } = get();
    if (socket) {
      if (status === 'playing') {
        const msg: ClientMsg = { type: 'forfeit' };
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
  set: (partial: Partial<OnlineState>) => void,
  get: () => OnlineState,
) {
  const socket = new PartySocket({
    host,
    room: roomCode,
  });

  socket.addEventListener('open', () => {
    const msg: ClientMsg = { type: 'join', name };
    socket.send(JSON.stringify(msg));
  });

  socket.addEventListener('message', (e) => {
    const msg: ServerMsg = JSON.parse(e.data);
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

function applyState(state: GameState): Partial<OnlineState> {
  return {
    players: state.players,
    currentTurn: state.currentTurn,
    prevWord: state.prevWord,
    wordLog: state.wordLog,
    timerLeft: state.timerLeft,
  };
}

function handleServerMsg(
  msg: ServerMsg,
  set: (partial: Partial<OnlineState>) => void,
  get: () => OnlineState,
) {
  switch (msg.type) {
    case 'waiting':
      set({ status: 'waiting' });
      break;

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
