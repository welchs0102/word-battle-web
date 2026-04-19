'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useBattleStore } from '@/lib/store/battleStore';
import { ScreenShake } from '@/components/ScreenShake';
import { WordStrike } from '@/components/WordStrike';
import { TurnTimer } from '@/components/TurnTimer';
import { WordInput } from '@/components/WordInput';
import { BattleArena } from '@/components/BattleArena';
import { StatusBar } from '@/components/StatusBar';
import { KOScreen } from '@/components/KOScreen';
import { Logo } from '@/components/Logo';
import { getAcceptableHeads } from '@/lib/engine/rules';
import { AnimatePresence } from 'framer-motion';

const TURN_SECONDS = 10;

export default function BattlePage() {
  const router = useRouter();
  const status = useBattleStore((s) => s.status);
  const players = useBattleStore((s) => s.players);
  const prevWord = useBattleStore((s) => s.prevWord);
  const wordLog = useBattleStore((s) => s.wordLog);
  const currentTurn = useBattleStore((s) => s.currentTurn);
  const difficulty = useBattleStore((s) => s.difficulty);
  const winner = useBattleStore((s) => s.winner);
  const submitPlayerWord = useBattleStore((s) => s.submitPlayerWord);
  const runBotTurn = useBattleStore((s) => s.runBotTurn);
  const timeoutAct = useBattleStore((s) => s.timeout);
  const startBattle = useBattleStore((s) => s.startBattle);

  const [turnSeq, setTurnSeq] = useState(0);
  const [showKO, setShowKO] = useState(false);

  useEffect(() => {
    if (status === 'idle' || status === 'loading') {
      router.replace('/word-battle');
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
    startBattle(difficulty);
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

  const [p0, p1] = players;
  const myTurn = currentTurn === 0 && status === 'playing';
  const nextHeads = prevWord ? getAcceptableHeads(prevWord.slice(-1)) : null;

  const centerHint = nextHeads ? (
    <div className="flex gap-1">
      {nextHeads.map((h) => (
        <span key={h} className="font-display text-lg sm:text-2xl border-2 border-black bg-wb-yellow px-2 sm:px-3 py-0.5" style={{ boxShadow: '2px 2px 0 0 #000' }}>
          {h}
        </span>
      ))}
    </div>
  ) : (
    <span className="text-xs opacity-40 font-bold">자유</span>
  );

  return (
    <ScreenShake>
      <main className="flex flex-col h-[45dvh] sm:h-dvh max-w-2xl mx-auto w-full px-2 sm:px-4">
        <div className="shrink-0 pt-1 flex justify-center">
          <Logo size="sm" />
        </div>

        <section className="shrink-0 py-1">
          <div className="flex items-center gap-1.5 sm:gap-2 bg-white border-2 border-black px-2 py-1.5 sm:px-3 sm:py-2.5" style={{ boxShadow: '3px 3px 0 0 #000' }}>
            <WordInput
              disabled={!myTurn}
              placeholder={myTurn ? '단어 입력' : '상대 차례…'}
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

        <WordStrike />

        <AnimatePresence>
          {showKO && winner !== null && (
            <KOScreen
              youWon={winner === 0}
              playerName={p0.name}
              botName={p1.name}
              wordLog={wordLog}
              onRematch={handleRematch}
              onChangeDifficulty={() => router.push('/word-battle')}
              onGoHome={() => router.push('/')}
            />
          )}
        </AnimatePresence>
      </main>
    </ScreenShake>
  );
}
