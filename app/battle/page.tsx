'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useBattleStore } from '@/lib/store/battleStore';
import { HPBar } from '@/components/HPBar';
import { ScreenShake } from '@/components/ScreenShake';
import { WordStrike } from '@/components/WordStrike';
import { TurnTimer } from '@/components/TurnTimer';
import { WordInput } from '@/components/WordInput';
import { ChatLog } from '@/components/ChatLog';
import { KOScreen } from '@/components/KOScreen';
import { getAcceptableHeads } from '@/lib/engine/rules';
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
      router.replace('/');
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
    router.push('/');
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
        <div className="shrink-0 pt-3 pb-3 flex justify-center">
          <Logo size="sm" />
        </div>

        {/* HP bars — BOT 왼쪽, YOU 오른쪽 */}
        <section className="shrink-0 pb-2 grid grid-cols-2 gap-4">
          <HPBar
            name={p1.name}
            hp={p1.hp}
            maxHp={p1.maxHp}
            side="left"
            isActive={currentTurn === 1}
            sublabel={difficulty.toUpperCase()}
          />
          <HPBar
            name={p0.name}
            hp={p0.hp}
            maxHp={p0.maxHp}
            side="right"
            isActive={currentTurn === 0}
          />
        </section>

        {/* 타이머 + 다음 글자 힌트 — HP바와 채팅창 사이 */}
        <div className="shrink-0 flex items-center justify-center gap-3 py-1">
          <TurnTimer
            key={turnSeq}
            seconds={TURN_SECONDS}
            active={status === 'playing'}
            onTimeout={handleTimeout}
          />
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold opacity-50">다음</span>
            {nextHeads ? (
              nextHeads.map((h) => (
                <span
                  key={h}
                  className="font-display text-lg border-2 border-black bg-wb-yellow px-1.5 leading-tight"
                  style={{ boxShadow: '2px 2px 0 0 #000' }}
                >
                  {h}
                </span>
              ))
            ) : (
              <span className="text-xs opacity-40">자유</span>
            )}
          </div>
        </div>

        {/* 채팅 영역 — 카카오톡처럼 아래에서 위로 쌓임 */}
        <div className="flex-1 min-h-0 py-2">
          <ChatLog wordLog={wordLog} playerName={p0.name} botName={p1.name} />
        </div>

        {/* 하단 입력 바 */}
        <section className="shrink-0 pb-3">
          <div className="wb-card bg-white px-3 py-2">
            <WordInput
              disabled={!myTurn}
              placeholder={myTurn ? '단어 입력 후 Enter' : '상대 차례…'}
              onSubmit={handleSubmit}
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
            />
          )}
        </AnimatePresence>
      </main>
    </ScreenShake>
  );
}
