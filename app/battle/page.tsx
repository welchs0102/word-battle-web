'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useBattleStore } from '@/lib/store/battleStore';
import { ScreenShake } from '@/components/ScreenShake';
import { WordStrike } from '@/components/WordStrike';
import { TurnTimer } from '@/components/TurnTimer';
import { WordInput } from '@/components/WordInput';
import { ChatLog } from '@/components/ChatLog';
import { KOScreen } from '@/components/KOScreen';
import { getAcceptableHeads } from '@/lib/engine/rules';
import { MiniHP } from '@/components/MiniHP';
import { AnimatePresence } from 'framer-motion';
import { Logo } from '@/components/Logo';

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

  const handleChangeDifficulty = () => {
    router.push('/word-battle');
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

  return (
    <ScreenShake>
      <main className="flex flex-col h-dvh max-w-2xl mx-auto w-full px-4">
        {/* 로고 — 홈으로 돌아가기 */}
        <div className="shrink-0 pt-2 pb-1 flex justify-center">
          <Logo size="sm" />
        </div>

        <div className="flex-1 min-h-0 py-2">
          <ChatLog wordLog={wordLog} playerName={p0.name} botName={p1.name} />
        </div>

        <section className="shrink-0 pb-3">
          <MiniHP
            leftName={p1.name}
            leftHp={p1.hp}
            rightName={p0.name}
            rightHp={p0.hp}
            maxHp={p1.maxHp}
            nextHeads={nextHeads}
          />
          <div className="wb-card bg-white px-3 py-2">
            <WordInput
              disabled={!myTurn}
              placeholder={myTurn ? '단어를 입력하세요' : '상대 차례…'}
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

        <WordStrike />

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
