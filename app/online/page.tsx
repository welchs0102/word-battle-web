'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useOnlineStore } from '@/lib/store/onlineStore';
import { ScreenShake } from '@/components/ScreenShake';
import { WordStrike } from '@/components/WordStrike';
import { TurnTimer } from '@/components/TurnTimer';
import { WordInput } from '@/components/WordInput';
import { ChatLog } from '@/components/ChatLog';
import { KOScreen } from '@/components/KOScreen';
import { Logo } from '@/components/Logo';
import { MiniHP } from '@/components/MiniHP';
import { getAcceptableHeads } from '@/lib/engine/rules';
import { AnimatePresence } from 'framer-motion';

const PARTY_HOST = process.env.NEXT_PUBLIC_PARTY_HOST ?? 'localhost:1999';

export default function OnlinePage() {
  const router = useRouter();
  const status = useOnlineStore((s) => s.status);
  const roomCode = useOnlineStore((s) => s.roomCode);
  const myIndex = useOnlineStore((s) => s.myIndex);
  const players = useOnlineStore((s) => s.players);
  const currentTurn = useOnlineStore((s) => s.currentTurn);
  const prevWord = useOnlineStore((s) => s.prevWord);
  const wordLog = useOnlineStore((s) => s.wordLog);
  const winner = useOnlineStore((s) => s.winner);
  const timerLeft = useOnlineStore((s) => s.timerLeft);
  const stateSeq = useOnlineStore((s) => s.stateSeq);
  const createRoom = useOnlineStore((s) => s.createRoom);
  const joinRoom = useOnlineStore((s) => s.joinRoom);
  const submitWord = useOnlineStore((s) => s.submitWord);
  const rematch = useOnlineStore((s) => s.rematch);
  const disconnect = useOnlineStore((s) => s.disconnect);

  const connectionWarning = useOnlineStore((s) => s.connectionWarning);
  const opponentLeftReason = useOnlineStore((s) => s.opponentLeftReason);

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
    router.push('/');
  };

  // ── 로비 화면 ──────────────────────────────────────────
  if (status === 'idle' || status === 'connecting' || status === 'waiting' || status === 'error' || status === 'opponent-left') {
    return (
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-6 gap-6 overflow-y-auto">
        <Logo size="sm" />

        {status === 'opponent-left' && (
          <div className="wb-card bg-wb-yellow text-black px-6 py-3 font-display text-xl">
            {opponentLeftReason === 'timeout' ? '상대 연결이 끊어졌습니다' : '상대가 나갔습니다'}
          </div>
        )}

        {status === 'error' && (
          <div className="wb-card bg-wb-red text-white px-6 py-3 font-display text-xl">
            연결 오류
          </div>
        )}

        {status === 'waiting' && roomCode && (
          <div className="flex flex-col items-center gap-4">
            <div className="text-sm font-bold opacity-60">방 코드를 상대에게 알려주세요</div>
            <div
              className="wb-card bg-wb-yellow px-8 py-4 font-display text-5xl tracking-[0.3em]"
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
              className="wb-btn bg-wb-blue text-white text-2xl py-4"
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
                className="wb-btn bg-wb-yellow text-xl px-6 py-3 disabled:opacity-40 disabled:cursor-not-allowed"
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

  // ── 대전 화면 ──────────────────────────────────────────
  const myTurn = currentTurn === myIndex && status === 'playing';

  // 내 시점에서 왼쪽=상대, 오른쪽=나
  const opponentIdx = myIndex === 0 ? 1 : 0;
  const me = players[myIndex!];
  const opponent = players[opponentIdx];

  const nextHeads = prevWord ? getAcceptableHeads(prevWord.slice(-1)) : null;

  // WordStrike/ScreenShake는 봇 스토어를 구독하므로 온라인용 별도 처리 필요
  // → WordStrikeOnline, ScreenShakeOnline 컴포넌트로 분리하거나
  //   공유 이벤트 소스를 만들어야 하지만, 우선 온라인 스토어의 events를 사용

  return (
    <ScreenShakeOnline>
      <main className="flex flex-col h-dvh max-w-2xl mx-auto w-full px-4">
        <div className="shrink-0 pt-2 pb-1 flex justify-center">
          <Logo size="sm" />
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
          <MiniHP
            leftName={opponent.name}
            leftHp={opponent.hp}
            rightName={me.name}
            rightHp={me.hp}
            maxHp={opponent.maxHp}
            nextHeads={nextHeads}
          />
          <div className="wb-card bg-white px-3 py-2">
            <WordInput
              disabled={!myTurn}
              placeholder={myTurn ? '단어를 입력하세요' : '상대 차례…'}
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
              className="fixed top-4 left-1/2 -translate-x-1/2 z-50 wb-card bg-wb-yellow text-black px-6 py-3 font-display text-lg flex items-center gap-2"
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

// ── 온라인용 ScreenShake (onlineStore의 events를 구독) ──
import { motion } from 'framer-motion';

function ScreenShakeOnline({ children }: { children: React.ReactNode }) {
  const events = useOnlineStore((s) => s.events);
  const consumeEvent = useOnlineStore((s) => s.consumeEvent);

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
    const myIndex = useOnlineStore.getState().myIndex;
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
  const myIndex = useOnlineStore((s) => s.myIndex);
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

// ── 온라인용 WordStrike (onlineStore의 events를 구독) ──
import { useRef } from 'react';
import { useAnimationControls } from 'framer-motion';
import { useOnlineStore as useStore } from '@/lib/store/onlineStore';
import { HitEffect, type HitVariant } from '@/components/HitEffect';
import { MissEffect } from '@/components/MissEffect';
import { getEffectAnchorY } from '@/lib/effectAnchor';

type PlayingState =
  | { kind: 'submit'; word: string; target: 0 | 1; variant: HitVariant; phase: 'charge' | 'hold' | 'fly' | 'hit' }
  | { kind: 'miss'; word: string; reason?: string };

function WordStrikeOnline({ myIndex }: { myIndex: 0 | 1 }) {
  const events = useStore((s) => s.events);
  const consumeEvent = useStore((s) => s.consumeEvent);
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
    outgoing: { background: '#FFD93D', color: '#000', border: '6px solid #000', boxShadow: '10px 10px 0 0 #000' },
    incoming: { background: '#000', color: '#FF4B4B', border: '6px solid #FF4B4B', boxShadow: '10px 10px 0 0 #8B0000, 0 0 40px #FF4B4B', textShadow: '0 0 16px #FF4B4B' },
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
