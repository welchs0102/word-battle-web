'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useChosungOnlineStore } from '@/lib/store/chosungOnlineStore';
import { ScreenShake } from '@/components/ScreenShake';
import { WordStrike } from '@/components/WordStrike';
import { TurnTimer } from '@/components/TurnTimer';
import { WordInput } from '@/components/WordInput';
import { ChatLog } from '@/components/ChatLog';
import { KOScreen } from '@/components/KOScreen';
import { ChosungPicker } from '@/components/ChosungPicker';
import { ChosungDisplay } from '@/components/ChosungDisplay';
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import type { BattleEvent } from '@/lib/store/battleStore';
import { HitEffect, type HitVariant } from '@/components/HitEffect';
import { MissEffect } from '@/components/MissEffect';
import { getEffectAnchorY } from '@/lib/effectAnchor';

const PARTY_HOST = process.env.NEXT_PUBLIC_PARTY_HOST ?? 'localhost:1999';

export default function ChosungOnlinePage() {
  const router = useRouter();
  const status = useChosungOnlineStore((s) => s.status);
  const roomCode = useChosungOnlineStore((s) => s.roomCode);
  const myIndex = useChosungOnlineStore((s) => s.myIndex);
  const players = useChosungOnlineStore((s) => s.players);
  const currentTurn = useChosungOnlineStore((s) => s.currentTurn);
  const cho1 = useChosungOnlineStore((s) => s.cho1);
  const cho2 = useChosungOnlineStore((s) => s.cho2);
  const myChosung = useChosungOnlineStore((s) => s.myChosung);
  const opponentChosung = useChosungOnlineStore((s) => s.opponentChosung);
  const wordLog = useChosungOnlineStore((s) => s.wordLog);
  const winner = useChosungOnlineStore((s) => s.winner);
  const timerLeft = useChosungOnlineStore((s) => s.timerLeft);
  const stateSeq = useChosungOnlineStore((s) => s.stateSeq);
  const createRoom = useChosungOnlineStore((s) => s.createRoom);
  const joinRoom = useChosungOnlineStore((s) => s.joinRoom);
  const pickChosung = useChosungOnlineStore((s) => s.pickChosung);
  const submitWord = useChosungOnlineStore((s) => s.submitWord);
  const rematch = useChosungOnlineStore((s) => s.rematch);
  const disconnect = useChosungOnlineStore((s) => s.disconnect);
  const connectionWarning = useChosungOnlineStore((s) => s.connectionWarning);
  const opponentLeftReason = useChosungOnlineStore((s) => s.opponentLeftReason);

  const [name, setName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [showKO, setShowKO] = useState(false);

  useEffect(() => {
    if (status !== 'ended') {
      setShowKO(false);
      return;
    }
    const t = window.setTimeout(() => setShowKO(true), 900);
    return () => window.clearTimeout(t);
  }, [status]);

  const handleBack = () => {
    disconnect();
    router.push('/chosung');
  };

  // 초성 선택 화면
  if (status === 'picking') {
    return (
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-10 gap-6">
        <button onClick={handleBack} className="font-display text-xl" style={{ textShadow: '2px 2px 0 #000', WebkitTextStroke: '1px #000', color: '#A78BFA' }}>
          초성 배틀
        </button>
        {!myChosung ? (
          <ChosungPicker onPick={pickChosung} />
        ) : (
          <div className="flex flex-col items-center gap-4">
            <p className="font-display text-2xl">
              {opponentChosung ? '초성 확정!' : '상대 선택 대기 중…'}
            </p>
            <div className="flex items-center gap-4 font-display text-5xl">
              <span className="wb-card bg-white w-20 h-20 flex items-center justify-center">{myChosung}</span>
              <span className="text-3xl">+</span>
              <span className="wb-card bg-white w-20 h-20 flex items-center justify-center">{opponentChosung || '?'}</span>
            </div>
          </div>
        )}
      </main>
    );
  }

  // 로비 화면
  if (status === 'idle' || status === 'connecting' || status === 'waiting' || status === 'error' || status === 'opponent-left') {
    return (
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-6 gap-6 overflow-y-auto">
        <h1 className="font-display text-3xl" style={{ textShadow: '2px 2px 0 #000', WebkitTextStroke: '1px #000', color: '#A78BFA' }}>
          초성 배틀
        </h1>

        {status === 'opponent-left' && (
          <div className="wb-card bg-[var(--wb-yellow)] text-black px-6 py-3 font-display text-xl">
            {opponentLeftReason === 'timeout' ? '상대 연결이 끊어졌습니다' : '상대가 나갔습니다'}
          </div>
        )}

        {status === 'error' && (
          <div className="wb-card bg-[var(--wb-red)] text-white px-6 py-3 font-display text-xl">
            연결 오류
          </div>
        )}

        {status === 'waiting' && roomCode && (
          <div className="flex flex-col items-center gap-4">
            <div className="text-sm font-bold opacity-60">방 코드를 상대에게 알려주세요</div>
            <div
              className="wb-card bg-[var(--wb-yellow)] px-8 py-4 font-display text-5xl tracking-[0.3em]"
              style={{ boxShadow: '6px 6px 0 0 #000' }}
            >
              {roomCode}
            </div>
            <div className="text-sm opacity-50 animate-pulse">상대 대기 중…</div>
            <button onClick={handleBack} className="wb-btn bg-white px-4 py-2 text-sm">
              취소
            </button>
          </div>
        )}

        {(status === 'idle' || status === 'opponent-left' || status === 'error') && (
          <div className="w-full max-w-sm flex flex-col gap-4">
            <input
              type="text"
              placeholder="닉네임"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="wb-card bg-white px-4 py-3 font-display text-xl outline-none text-center"
              maxLength={10}
            />

            <button
              onClick={() => createRoom(name || '익명', PARTY_HOST)}
              className="wb-btn bg-[var(--wb-blue)] text-white text-2xl py-4"
            >
              방 만들기
            </button>

            <div className="flex items-center gap-2 opacity-40">
              <div className="flex-1 h-px bg-black" />
              <span className="text-xs font-bold">또는</span>
              <div className="flex-1 h-px bg-black" />
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="코드 입력"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                className="wb-card bg-white px-4 py-3 font-display text-xl outline-none text-center flex-1 uppercase tracking-widest"
                maxLength={4}
              />
              <button
                onClick={() => joinRoom(name || '익명', joinCode, PARTY_HOST)}
                disabled={joinCode.length < 4}
                className="wb-btn bg-[var(--wb-yellow)] text-xl px-6 py-3 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                참여
              </button>
            </div>

            <button onClick={handleBack} className="wb-btn bg-white px-4 py-2 text-sm mt-2">
              돌아가기
            </button>
          </div>
        )}
      </main>
    );
  }

  // 대전 화면
  const myTurn = currentTurn === myIndex && status === 'playing';
  const opponentIdx = myIndex === 0 ? 1 : 0;
  const me = players[myIndex!];
  const opponent = players[opponentIdx];

  return (
    <ScreenShakeOnline>
      <main className="flex flex-col h-dvh max-w-2xl mx-auto w-full px-4">
        <div className="shrink-0 pt-2 pb-1 flex justify-center">
          <button onClick={handleBack} className="font-display text-xl sm:text-2xl tracking-tight" style={{ textShadow: '2px 2px 0 #000', WebkitTextStroke: '1px #000', color: '#A78BFA' }}>
            초성 배틀
          </button>
        </div>

        <div className="flex-1 min-h-0 py-2">
          <ChatLog
            wordLog={wordLog.map((e) => ({
              ...e,
              speaker: (e.speaker === myIndex ? 0 : 1) as 0 | 1,
            }))}
            playerName={me.name}
            botName={opponent.name}
          />
        </div>

        <section className="shrink-0 pb-3">
          <div className="flex items-center gap-1.5 px-1 py-1.5 text-[11px] font-bold border-2 border-black bg-white mb-1" style={{ boxShadow: '2px 2px 0 0 #000' }}>
            <span className="shrink-0">{opponent.name}</span>
            <div className="flex-1 h-3 bg-gray-200 border-2 border-black overflow-hidden">
              <div
                className="h-full transition-all duration-300"
                style={{ width: `${Math.max(0, (opponent.hp / opponent.maxHp) * 100)}%`, background: 'linear-gradient(to right, var(--wb-red), var(--wb-yellow))' }}
              />
            </div>
            <span className="shrink-0 tabular-nums text-xs">{opponent.hp}</span>

            <ChosungDisplay cho1={cho1} cho2={cho2} />

            <span className="shrink-0 tabular-nums text-xs">{me.hp}</span>
            <div className="flex-1 h-3 bg-gray-200 border-2 border-black overflow-hidden">
              <div
                className="h-full float-right transition-all duration-300"
                style={{ width: `${Math.max(0, (me.hp / me.maxHp) * 100)}%`, background: 'linear-gradient(to right, var(--wb-yellow), var(--wb-red))' }}
              />
            </div>
            <span className="shrink-0">{me.name}</span>
          </div>
          <div className="wb-card bg-white px-3 py-2">
            <WordInput
              disabled={!myTurn}
              placeholder={myTurn ? `"${cho1}${cho2}" 단어를 입력하세요` : '상대 차례…'}
              onSubmit={submitWord}
              timerSlot={
                <TurnTimer
                  key={stateSeq}
                  seconds={timerLeft}
                  active={status === 'playing'}
                  onTimeout={() => {}}
                />
              }
            />
          </div>
        </section>

        <WordStrikeOnline myIndex={myIndex!} />

        <AnimatePresence>
          {connectionWarning === 'disconnected' && (
            <motion.div
              key="conn-warn"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="fixed top-4 left-1/2 -translate-x-1/2 z-50 wb-card bg-[var(--wb-yellow)] text-black px-6 py-3 font-display text-lg flex items-center gap-2"
              style={{ boxShadow: '4px 4px 0 0 #000' }}
            >
              <span className="animate-pulse">⚠</span>
              상대 연결 확인 중…
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showKO && winner !== null && (
            <KOScreen
              youWon={winner === myIndex}
              playerName={me.name}
              botName={opponent.name}
              wordLog={wordLog.map((e) => ({
                ...e,
                speaker: (e.speaker === myIndex ? 0 : 1) as 0 | 1,
              }))}
              onRematch={rematch}
              onChangeDifficulty={handleBack}
              onGoHome={() => { disconnect(); router.push('/'); }}
            />
          )}
        </AnimatePresence>
      </main>
    </ScreenShakeOnline>
  );
}

function ScreenShakeOnline({ children }: { children: React.ReactNode }) {
  const events = useChosungOnlineStore((s) => s.events);
  const consumeEvent = useChosungOnlineStore((s) => s.consumeEvent);

  const shakeControls = useAnimationControls();
  const zoomControls = useAnimationControls();
  const flashControls = useAnimationControls();
  const processingRef = useRef(false);

  useEffect(() => {
    if (processingRef.current) return;
    const hit = events.find((e) => e.kind === 'hit' || e.kind === 'ko');
    if (!hit) return;

    processingRef.current = true;
    consumeEvent(hit.id);

    type Kind = 'self' | 'enemy' | 'ko';
    const myIndex = useChosungOnlineStore.getState().myIndex;
    let kind: Kind;
    if (hit.kind === 'ko') kind = 'ko';
    else if (hit.target === myIndex) kind = 'self';
    else kind = 'enemy';

    const PRESET: Record<Kind, { amp: number; cycles: number; dur: number; flashColor: string; flashPeak: number; zoomFrames: number[] }> = {
      self:  { amp: 16, cycles: 10, dur: 0.5,  flashColor: '#FF0033', flashPeak: 0.75, zoomFrames: [1, 1.04, 0.99, 1] },
      enemy: { amp: 10, cycles: 8,  dur: 0.35, flashColor: '#FFD93D', flashPeak: 0.35, zoomFrames: [1, 0.97, 1.02, 1] },
      ko:    { amp: 22, cycles: 12, dur: 0.65, flashColor: '#FF0000', flashPeak: 0.9,  zoomFrames: [1, 1.06, 0.95, 1] },
    };

    const preset = PRESET[kind];
    const frames: number[] = [0];
    for (let i = 0; i < preset.cycles; i++) frames.push(i % 2 === 0 ? -preset.amp : preset.amp);
    frames.push(0);

    shakeControls.start({ x: frames, transition: { duration: preset.dur, ease: 'linear' } });
    zoomControls.start({ scale: preset.zoomFrames, transition: { duration: preset.dur * 0.8, times: [0, 0.25, 0.5, 1] } });
    flashControls.start({ opacity: [0, preset.flashPeak, 0], transition: { duration: 0.35, times: [0, 0.2, 1], ease: 'easeOut' } });

    const release = window.setTimeout(() => { processingRef.current = false; }, preset.dur * 1000 + 60);
    return () => window.clearTimeout(release);
  }, [events, consumeEvent, shakeControls, zoomControls, flashControls]);

  const lastHit = [...events].reverse().find((e) => e.kind === 'hit' || e.kind === 'ko');
  const myIndex = useChosungOnlineStore((s) => s.myIndex);
  const flashColor = !lastHit ? '#FFD93D' : lastHit.kind === 'ko' ? '#FF0000' : lastHit.target === myIndex ? '#FF0033' : '#FFD93D';

  return (
    <motion.div animate={shakeControls} className="relative flex-1 flex flex-col">
      <motion.div animate={zoomControls} style={{ transformOrigin: 'center center' }} className="flex-1 flex flex-col">
        {children}
      </motion.div>
      <motion.div aria-hidden initial={{ opacity: 0 }} animate={flashControls} className="fixed inset-0 pointer-events-none z-50" style={{ background: flashColor }} />
    </motion.div>
  );
}

type PlayingState =
  | { kind: 'submit'; word: string; target: 0 | 1; variant: HitVariant; phase: 'charge' | 'hold' | 'fly' | 'hit' }
  | { kind: 'miss'; word: string; reason?: string };

function WordStrikeOnline({ myIndex }: { myIndex: 0 | 1 }) {
  const events = useChosungOnlineStore((s) => s.events);
  const consumeEvent = useChosungOnlineStore((s) => s.consumeEvent);
  const [playing, setPlaying] = useState<PlayingState | null>(null);
  const processingRef = useRef(false);
  const wordControls = useAnimationControls();

  useEffect(() => {
    if (processingRef.current) return;
    const next = events.find((e) => e.kind === 'submit' || e.kind === 'miss');
    if (!next) return;

    processingRef.current = true;
    consumeEvent(next.id);

    if (next.kind === 'submit' && next.word && (next.target === 0 || next.target === 1)) {
      const variant: HitVariant = next.target !== myIndex ? 'outgoing' : 'incoming';
      playSubmit(next.word, next.target, variant);
    } else if (next.kind === 'miss' && next.word) {
      setPlaying({ kind: 'miss', word: next.word, reason: next.reason });
    } else {
      processingRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events]);

  async function playSubmit(word: string, target: 0 | 1, variant: HitVariant) {
    setPlaying({ kind: 'submit', word, target, variant, phase: 'charge' });
    await wordControls.start({
      scale: [0, 1.3, 1.05, 1.9],
      rotate: [0, -8, 4, -2],
      transition: { duration: 0.32, times: [0, 0.4, 0.7, 1], ease: [0.2, 1.2, 0.5, 1] },
    });
    setPlaying((p) => (p && p.kind === 'submit' ? { ...p, phase: 'hold' } : p));
    await new Promise((r) => window.setTimeout(r, 150));
    setPlaying((p) => (p && p.kind === 'submit' ? { ...p, phase: 'fly' } : p));

    const isOutgoing = variant === 'outgoing';
    const direction = isOutgoing ? -1 : 1;
    const viewportW = typeof window !== 'undefined' ? window.innerWidth : 1200;
    const flyX = viewportW * 0.32 * direction;
    await wordControls.start({
      x: flyX, y: -30, scale: 1.1, rotate: direction * 40,
      transition: { duration: 0.28, ease: [0.5, 0, 0.2, 1] },
    });
    setPlaying((p) => (p && p.kind === 'submit' ? { ...p, phase: 'hit' } : p));
  }

  function finishSubmitHit() {
    setPlaying(null);
    wordControls.set({ x: 0, y: 0, scale: 1, rotate: 0 });
    processingRef.current = false;
  }

  function finishMiss() {
    setPlaying(null);
    processingRef.current = false;
  }

  const WORD_STYLE: Record<HitVariant, React.CSSProperties> = {
    outgoing: { background: '#A78BFA', color: '#000', border: '6px solid #000', boxShadow: '10px 10px 0 0 #000' },
    incoming: { background: '#000', color: '#EC4899', border: '6px solid #EC4899', boxShadow: '10px 10px 0 0 #8B0000, 0 0 40px #EC4899', textShadow: '0 0 16px #EC4899' },
  };

  const hitAlignX = playing?.kind === 'submit' && playing.variant === 'outgoing' ? '-30%' : '30%';
  const [anchorY, setAnchorY] = useState(0);

  useEffect(() => {
    if (playing && !anchorY) {
      setAnchorY(getEffectAnchorY());
    }
    if (!playing) setAnchorY(0);
  }, [playing, anchorY]);

  return (
    <div className="pointer-events-none fixed inset-0 z-40">
      <div className="absolute left-0 right-0 flex items-center justify-center" style={{ top: anchorY || '50%' }}>
        <AnimatePresence>
          {playing?.kind === 'submit' && playing.phase !== 'hit' && (
            <motion.div
              key={`strike-${playing.variant}`}
              className="absolute flex items-center"
              initial={{ scale: 0, rotate: 0, x: 0, y: 0 }}
              animate={wordControls}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
            >
              <div className="relative font-display text-6xl sm:text-9xl px-6 py-2 sm:px-8 sm:py-3" style={WORD_STYLE[playing.variant]}>
                {playing.word}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {playing?.kind === 'submit' && playing.phase === 'hit' && (
          <div className="absolute" style={{ transform: `translateX(${hitAlignX})` }}>
            <HitEffect show variant={playing.variant} onDone={finishSubmitHit} />
          </div>
        )}

        {playing?.kind === 'miss' && (
          <MissEffect show word={playing.word} reason={playing.reason} onDone={finishMiss} />
        )}
      </div>
    </div>
  );
}
