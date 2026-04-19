'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useChosungBattleStore } from '@/lib/store/chosungBattleStore';
import { ScreenShake } from '@/components/ScreenShake';
import { WordStrike } from '@/components/WordStrike';
import { TurnTimer } from '@/components/TurnTimer';
import { WordInput } from '@/components/WordInput';
import { ChatLog } from '@/components/ChatLog';
import { KOScreen } from '@/components/KOScreen';
import { ChosungPicker } from '@/components/ChosungPicker';
import { ChosungDisplay } from '@/components/ChosungDisplay';
import { AnimatePresence } from 'framer-motion';

function useChosungEvents() {
  const events = useChosungBattleStore((s) => s.events);
  const consumeEvent = useChosungBattleStore((s) => s.consumeEvent);
  return { events, consumeEvent };
}

const TURN_SECONDS = 10;

export default function ChosungBattlePage() {
  const router = useRouter();
  const status = useChosungBattleStore((s) => s.status);
  const players = useChosungBattleStore((s) => s.players);
  const wordLog = useChosungBattleStore((s) => s.wordLog);
  const currentTurn = useChosungBattleStore((s) => s.currentTurn);
  const difficulty = useChosungBattleStore((s) => s.difficulty);
  const winner = useChosungBattleStore((s) => s.winner);
  const cho1 = useChosungBattleStore((s) => s.cho1);
  const cho2 = useChosungBattleStore((s) => s.cho2);
  const playerChosung = useChosungBattleStore((s) => s.playerChosung);
  const botChosung = useChosungBattleStore((s) => s.botChosung);
  const submitPlayerWord = useChosungBattleStore((s) => s.submitPlayerWord);
  const runBotTurn = useChosungBattleStore((s) => s.runBotTurn);
  const timeoutAct = useChosungBattleStore((s) => s.timeout);
  const startPicking = useChosungBattleStore((s) => s.startPicking);
  const pickChosung = useChosungBattleStore((s) => s.pickChosung);

  const [turnSeq, setTurnSeq] = useState(0);
  const [showKO, setShowKO] = useState(false);

  useEffect(() => {
    if (status === 'idle' || status === 'loading') {
      router.replace('/chosung');
    }
  }, [status, router]);

  useEffect(() => {
    if (status !== 'playing') return;
    if (currentTurn !== 1) return;
    runBotTurn().then(() => setTurnSeq((s) => s + 1));
  }, [status, currentTurn, runBotTurn]);

  useEffect(() => {
    if (status !== 'ended') {
      setShowKO(false);
      return;
    }
    const t = window.setTimeout(() => setShowKO(true), 900);
    return () => window.clearTimeout(t);
  }, [status]);

  const handleRematch = () => {
    startPicking(difficulty);
    setTurnSeq((s) => s + 1);
  };

  const handleChangeDifficulty = () => {
    router.push('/chosung');
  };

  const handleSubmit = (word: string) => {
    submitPlayerWord(word);
    setTurnSeq((s) => s + 1);
  };

  const handleTimeout = () => {
    timeoutAct();
    setTurnSeq((s) => s + 1);
  };

  if (status === 'picking') {
    return (
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-10 gap-6">
        {!playerChosung ? (
          <ChosungPicker onPick={pickChosung} />
        ) : (
          <div className="flex flex-col items-center gap-4">
            <p className="font-display text-2xl">초성 확정 중…</p>
            <div className="flex items-center gap-4 font-display text-5xl">
              <span className="wb-card bg-white w-20 h-20 flex items-center justify-center">{playerChosung}</span>
              <span className="text-3xl">+</span>
              <span className="wb-card bg-white w-20 h-20 flex items-center justify-center">{botChosung || '?'}</span>
            </div>
            {botChosung && (
              <p className="font-display text-3xl mt-4 animate-pulse">
                {playerChosung}{botChosung} !
              </p>
            )}
          </div>
        )}
      </main>
    );
  }

  const [p0, p1] = players;
  const myTurn = currentTurn === 0 && status === 'playing';

  return (
    <ScreenShake useEvents={useChosungEvents}>
      <main className="flex flex-col h-dvh max-w-2xl mx-auto w-full px-4">
        <div className="shrink-0 pt-2 pb-1 flex justify-center">
          <button onClick={() => router.push('/chosung')} className="font-display text-xl sm:text-2xl tracking-tight" style={{ textShadow: '2px 2px 0 #000', WebkitTextStroke: '1px #000', color: '#A78BFA' }}>
            초성 배틀
          </button>
        </div>

        <div className="flex-1 min-h-0 py-2">
          <ChatLog wordLog={wordLog} playerName={p0.name} botName={p1.name} />
        </div>

        <section className="shrink-0 pb-3">
          <div className="flex items-center gap-1.5 px-1 py-1.5 text-[11px] font-bold border-2 border-black bg-white mb-1" style={{ boxShadow: '2px 2px 0 0 #000' }}>
            <span className="shrink-0">{p1.name}</span>
            <div className="flex-1 h-3 bg-gray-200 border-2 border-black overflow-hidden">
              <div
                className="h-full transition-all duration-300"
                style={{ width: `${Math.max(0, (p1.hp / p1.maxHp) * 100)}%`, background: 'linear-gradient(to right, var(--wb-red), var(--wb-yellow))' }}
              />
            </div>
            <span className="shrink-0 tabular-nums text-xs">{p1.hp}</span>

            <ChosungDisplay cho1={cho1} cho2={cho2} />

            <span className="shrink-0 tabular-nums text-xs">{p0.hp}</span>
            <div className="flex-1 h-3 bg-gray-200 border-2 border-black overflow-hidden">
              <div
                className="h-full float-right transition-all duration-300"
                style={{ width: `${Math.max(0, (p0.hp / p0.maxHp) * 100)}%`, background: 'linear-gradient(to right, var(--wb-yellow), var(--wb-red))' }}
              />
            </div>
            <span className="shrink-0">{p0.name}</span>
          </div>
          <div className="wb-card bg-white px-3 py-2">
            <WordInput
              disabled={!myTurn}
              placeholder={myTurn ? `"${cho1}${cho2}" 단어를 입력하세요` : '상대 차례…'}
              onSubmit={handleSubmit}
              timerSlot={
                <TurnTimer
                  key={turnSeq}
                  seconds={TURN_SECONDS}
                  active={status === 'playing'}
                  onTimeout={handleTimeout}
                />
              }
            />
          </div>
        </section>

        <WordStrike useEvents={useChosungEvents} />

        <AnimatePresence>
          {showKO && winner !== null && (
            <KOScreen
              youWon={winner === 0}
              playerName={p0.name}
              botName={p1.name}
              wordLog={wordLog}
              onRematch={handleRematch}
              onChangeDifficulty={handleChangeDifficulty}
              onGoHome={() => router.push('/')}
            />
          )}
        </AnimatePresence>
      </main>
    </ScreenShake>
  );
}
