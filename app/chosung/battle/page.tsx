'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useChosungBattleStore } from '@/lib/store/chosungBattleStore';
import { ScreenShake } from '@/components/ScreenShake';
import { WordStrike } from '@/components/WordStrike';
import { TurnTimer } from '@/components/TurnTimer';
import { WordInput } from '@/components/WordInput';
import { BattleArena } from '@/components/BattleArena';
import { StatusBar } from '@/components/StatusBar';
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

  const centerHint = (
    <ChosungDisplay cho1={cho1} cho2={cho2} />
  );

  return (
    <ScreenShake useEvents={useChosungEvents}>
      <main className="flex flex-col h-[45dvh] sm:h-dvh max-w-2xl mx-auto w-full px-2 sm:px-4">
        <div className="shrink-0 pt-1 flex justify-center">
          <button onClick={() => router.push('/chosung')} className="font-display text-xl tracking-tight" style={{ textShadow: '2px 2px 0 #000', WebkitTextStroke: '1px #000', color: '#A78BFA' }}>
            초성 배틀
          </button>
        </div>

        <section className="shrink-0 py-1">
          <div className="flex items-center gap-1.5 sm:gap-2 bg-white border-2 border-black px-2 py-1.5 sm:px-3 sm:py-2.5" style={{ boxShadow: '3px 3px 0 0 #000' }}>
            <WordInput
              disabled={!myTurn}
              placeholder={myTurn ? `"${cho1}${cho2}" 입력` : '상대 차례…'}
              onSubmit={handleSubmit}
            />
          </div>
        </section>

        <StatusBar
          playerName={p0.name}
          playerHp={p0.hp}
          opponentName={p1.name}
          opponentHp={p1.hp}
          maxHp={p0.maxHp}
          centerSlot={centerHint}
          timerSlot={wordLog.length > 0 ? (
            <TurnTimer
              key={turnSeq}
              seconds={TURN_SECONDS}
              active={status === 'playing'}
              onTimeout={handleTimeout}
            />
          ) : undefined}
        />

        <BattleArena
          wordLog={wordLog}
          playerName={p0.name}
          opponentName={p1.name}
          showCoachMark={myTurn}
          label="대결"
        />

        <WordStrike useEvents={useChosungEvents} />

        <AnimatePresence>
          {showKO && winner !== null && (
            <KOScreen
              youWon={winner === 0}
              playerName={p0.name}
              botName={p1.name}
              wordLog={wordLog}
              onRematch={handleRematch}
              onChangeDifficulty={() => router.push('/chosung')}
              onGoHome={() => router.push('/')}
            />
          )}
        </AnimatePresence>
      </main>
    </ScreenShake>
  );
}
