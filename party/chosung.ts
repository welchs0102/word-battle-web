import type * as Party from 'partykit/server';
import { ChosungBattle } from '../lib/engine/chosung-game';
import { Dictionary } from '../lib/engine/dictionary';
import { isValidChosung } from '../lib/engine/chosung-rules';
import type { ChosungClientMsg, ChosungServerMsg, ChosungGameState } from '../lib/chosung-protocol';
import type { BattleEvent, UIPlayer, WordLogEntry } from '../lib/store/battleStore';

const TURN_SECONDS = 10;
const MAX_HP = 30;
const DAMAGE = 10;

let eventCounter = 0;
function mkEvent(e: Omit<BattleEvent, 'id'>): BattleEvent {
  return { id: `srv-${++eventCounter}`, ...e };
}

type PlayerConn = {
  conn: Party.Connection;
  name: string;
  index: 0 | 1;
  chosung: string | null;
  disconnectedAt: number | null;
};

const GRACE_PERIOD_MS = 15_000;
const WARN_DELAY_MS = 5_000;

export default class ChosungRoom implements Party.Server {
  readonly room: Party.Room;

  players: PlayerConn[] = [];
  battle: ChosungBattle | null = null;
  dict: Dictionary | null = null;
  wordLog: WordLogEntry[] = [];
  turnTimer: ReturnType<typeof setInterval> | null = null;
  timerLeft: number = TURN_SECONDS;
  graceTimers: Map<string, { warn: ReturnType<typeof setTimeout>; forfeit: ReturnType<typeof setTimeout> }> = new Map();
  cho1: string = '';
  cho2: string = '';

  constructor(room: Party.Room) {
    this.room = room;
  }

  async onStart() {
    const dictText = await (await fetch('https://raw.githubusercontent.com/welchs0102/word-battle-web/main/public/data/words.txt')).text();
    this.dict = new Dictionary(dictText);
  }

  onConnect(_conn: Party.Connection) {}

  onClose(conn: Party.Connection) {
    const player = this.players.find((p) => p.conn.id === conn.id);
    if (!player) return;

    if (!this.battle || this.battle.winner !== null) {
      this.players = this.players.filter((p) => p.conn.id !== conn.id);
      for (const p of this.players) {
        this.send(p.conn, { type: 'opponent-left', reason: 'forfeit' });
      }
      return;
    }

    player.disconnectedAt = Date.now();
    this.stopTimer();

    const warn = setTimeout(() => {
      for (const p of this.players) {
        if (p.conn.id !== conn.id && !p.disconnectedAt) {
          this.send(p.conn, { type: 'opponent-disconnected' });
        }
      }
    }, WARN_DELAY_MS);

    const forfeit = setTimeout(() => {
      this.graceTimers.delete(conn.id);
      this.players = this.players.filter((p) => p.conn.id !== conn.id);
      for (const p of this.players) {
        if (!p.disconnectedAt) {
          this.send(p.conn, { type: 'opponent-left', reason: 'timeout' });
        }
      }
    }, GRACE_PERIOD_MS);

    this.graceTimers.set(conn.id, { warn, forfeit });
  }

  onMessage(message: string, sender: Party.Connection) {
    let msg: ChosungClientMsg;
    try {
      msg = JSON.parse(message);
    } catch {
      return;
    }

    switch (msg.type) {
      case 'join':
        this.handleJoin(sender, msg.name);
        break;
      case 'pick-chosung':
        this.handlePickChosung(sender, msg.chosung);
        break;
      case 'submit':
        this.handleSubmit(sender, msg.word);
        break;
      case 'rematch':
        this.handleRematch(sender);
        break;
      case 'forfeit':
        this.handleForfeit(sender);
        break;
    }
  }

  private handleJoin(conn: Party.Connection, name: string) {
    const reconnecting = this.players.find((p) => p.name === name && p.disconnectedAt !== null);
    if (reconnecting) {
      const timers = this.graceTimers.get(reconnecting.conn.id);
      if (timers) {
        clearTimeout(timers.warn);
        clearTimeout(timers.forfeit);
        this.graceTimers.delete(reconnecting.conn.id);
      }

      reconnecting.conn = conn;
      reconnecting.disconnectedAt = null;

      for (const p of this.players) {
        if (p.conn.id !== conn.id && !p.disconnectedAt) {
          this.send(p.conn, { type: 'opponent-reconnected' });
        }
      }

      if (this.battle && this.battle.winner === null) {
        this.send(conn, {
          type: 'start',
          you: reconnecting.index,
          state: this.getGameState(),
        });
        this.resetTimer();
      }
      return;
    }

    if (this.players.length >= 2) {
      this.send(conn, { type: 'error', message: '방이 가득 찼습니다' });
      return;
    }

    const existing = this.players.find((p) => p.conn.id === conn.id);
    if (existing) return;

    const index = (this.players.length === 0 ? 0 : 1) as 0 | 1;
    this.players.push({ conn, name, index, chosung: null, disconnectedAt: null });

    if (this.players.length < 2) {
      this.send(conn, { type: 'waiting' });
      return;
    }

    this.startPicking();
  }

  private startPicking() {
    for (const p of this.players) {
      p.chosung = null;
    }
    for (const p of this.players) {
      this.send(p.conn, { type: 'picking', you: p.index });
    }
  }

  private handlePickChosung(conn: Party.Connection, chosung: string) {
    const player = this.players.find((p) => p.conn.id === conn.id);
    if (!player) return;
    if (player.chosung !== null) return;
    if (!isValidChosung(chosung)) {
      this.send(conn, { type: 'error', message: '유효하지 않은 초성입니다' });
      return;
    }

    player.chosung = chosung;

    for (const p of this.players) {
      this.send(p.conn, { type: 'chosung-picked', player: player.index, chosung });
    }

    const allPicked = this.players.every((p) => p.chosung !== null);
    if (allPicked) {
      this.cho1 = this.players[0].chosung!;
      this.cho2 = this.players[1].chosung!;
      this.startGame();
    }
  }

  private handleSubmit(conn: Party.Connection, word: string) {
    if (!this.battle || this.battle.winner !== null) return;

    const player = this.players.find((p) => p.conn.id === conn.id);
    if (!player) return;
    if (this.battle.turn !== player.index) return;

    const result = this.battle.submit(word);
    const events: BattleEvent[] = [];

    if (result.accepted) {
      events.push(mkEvent({ kind: 'submit', word, target: player.index === 0 ? 1 : 0 }));
      this.wordLog.push({ word, speaker: player.index });
    } else {
      events.push(mkEvent({ kind: 'miss', word, reason: result.reason, target: player.index }));
      events.push(mkEvent({ kind: 'hit', target: player.index }));
    }

    if (this.battle.winner !== null) {
      const loser = this.battle.winner === 0 ? 1 : 0;
      events.push(mkEvent({ kind: 'ko', target: loser as 0 | 1 }));
    }

    if (result.accepted) {
      this.resetTimer();
    }

    this.broadcastEvents(events);

    if (this.battle.winner !== null) {
      this.stopTimer();
      this.broadcastEnded();
    } else {
      this.broadcastState();
    }
  }

  private handleRematch(_conn: Party.Connection) {
    if (this.players.length < 2) return;
    this.startPicking();
  }

  private handleForfeit(conn: Party.Connection) {
    const player = this.players.find((p) => p.conn.id === conn.id);
    if (!player) return;

    this.stopTimer();
    this.players = this.players.filter((p) => p.conn.id !== conn.id);
    for (const p of this.players) {
      this.send(p.conn, { type: 'opponent-left', reason: 'forfeit' });
    }
  }

  private startGame() {
    if (!this.dict || this.players.length < 2) return;

    const p0 = this.players[0];
    const p1 = this.players[1];

    this.battle = new ChosungBattle(p0.name, p1.name, this.dict, this.cho1, this.cho2);
    this.wordLog = [];
    eventCounter = 0;

    this.send(p0.conn, { type: 'start', you: 0, state: this.getGameState() });
    this.send(p1.conn, { type: 'start', you: 1, state: this.getGameState() });

    this.resetTimer();
  }

  private resetTimer() {
    this.stopTimer();
    this.timerLeft = TURN_SECONDS;
    this.turnTimer = setInterval(() => {
      this.timerLeft--;
      if (this.timerLeft <= 0) {
        this.handleTimeout();
      }
    }, 1000);
  }

  private stopTimer() {
    if (this.turnTimer) {
      clearInterval(this.turnTimer);
      this.turnTimer = null;
    }
  }

  private handleTimeout() {
    if (!this.battle || this.battle.winner !== null) return;

    const loserIdx = this.battle.turn;
    this.battle.timeout();

    const events: BattleEvent[] = [
      mkEvent({ kind: 'timeout', target: loserIdx }),
      mkEvent({ kind: 'hit', target: loserIdx }),
    ];

    if (this.battle.winner !== null) {
      const koTarget = this.battle.winner === 0 ? 1 : 0;
      events.push(mkEvent({ kind: 'ko', target: koTarget as 0 | 1 }));
    }

    this.broadcastEvents(events);

    if (this.battle.winner !== null) {
      this.stopTimer();
      this.broadcastEnded();
    } else {
      this.resetTimer();
      this.broadcastState();
    }
  }

  private getGameState(): ChosungGameState {
    const b = this.battle!;
    return {
      players: [
        { name: b.players[0].name, hp: b.players[0].hp, maxHp: MAX_HP },
        { name: b.players[1].name, hp: b.players[1].hp, maxHp: MAX_HP },
      ],
      currentTurn: b.turn,
      cho1: this.cho1,
      cho2: this.cho2,
      wordLog: [...this.wordLog],
      timerLeft: this.timerLeft,
    };
  }

  private send(conn: Party.Connection, msg: ChosungServerMsg) {
    conn.send(JSON.stringify(msg));
  }

  private broadcastEvents(events: BattleEvent[]) {
    const msg: ChosungServerMsg = { type: 'events', events };
    const str = JSON.stringify(msg);
    for (const p of this.players) {
      p.conn.send(str);
    }
  }

  private broadcastState() {
    const state = this.getGameState();
    const msg: ChosungServerMsg = { type: 'state', state };
    const str = JSON.stringify(msg);
    for (const p of this.players) {
      p.conn.send(str);
    }
  }

  private broadcastEnded() {
    if (!this.battle || this.battle.winner === null) return;
    const state = this.getGameState();
    const msg: ChosungServerMsg = { type: 'ended', winner: this.battle.winner as 0 | 1, state };
    const str = JSON.stringify(msg);
    for (const p of this.players) {
      p.conn.send(str);
    }
  }
}

ChosungRoom satisfies Party.Worker;
