'use client';

import { useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { WordLogEntry } from '@/lib/store/battleStore';
import { setEffectAnchorY } from '@/lib/effectAnchor';

type Props = {
  wordLog: WordLogEntry[];
  playerName: string;
  opponentName: string;
  centerSlot?: React.ReactNode;
};

export function BattleArena({ wordLog, playerName, opponentName, centerSlot }: Props) {
  const lastOpponent = [...wordLog].reverse().find((e) => e.speaker === 1);
  const lastPlayer = [...wordLog].reverse().find((e) => e.speaker === 0);

  const centerRef = useCallback((node: HTMLDivElement | null) => {
    if (node) {
      const rect = node.getBoundingClientRect();
      setEffectAnchorY(rect.top + rect.height / 2);
    }
  }, []);

  return (
    <div className="flex flex-col flex-1 min-h-0 justify-center px-1 sm:px-2 py-1">
      <div
        ref={centerRef}
        className="flex items-center justify-between px-3 sm:px-6 gap-2 bg-white border-2 border-black py-4 sm:py-8"
        style={{ boxShadow: '3px 3px 0 0 #000' }}
      >
        {/* 상대 단어 (왼쪽) */}
        <div className="flex-1 min-w-0">
          <AnimatePresence mode="popLayout">
            {lastOpponent ? (
              <motion.div
                key={lastOpponent.word}
                initial={{ opacity: 0, x: -20, scale: 0.9 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                className="flex flex-col items-start"
              >
                <span className="text-[10px] sm:text-xs font-bold opacity-50 px-1 mb-0.5">{opponentName}</span>
                <WordBubble word={lastOpponent.word} isPlayer={false} />
              </motion.div>
            ) : (
              <motion.div key="empty-opponent" className="text-xs sm:text-sm opacity-30 font-display px-1">
                ...
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 중앙 힌트 */}
        {centerSlot && <div className="shrink-0">{centerSlot}</div>}

        {/* 내 단어 (오른쪽) */}
        <div className="flex-1 min-w-0">
          <AnimatePresence mode="popLayout">
            {lastPlayer ? (
              <motion.div
                key={lastPlayer.word}
                initial={{ opacity: 0, x: 20, scale: 0.9 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                className="flex flex-col items-end"
              >
                <span className="text-[10px] sm:text-xs font-bold opacity-50 px-1 mb-0.5">{playerName}</span>
                <WordBubble word={lastPlayer.word} isPlayer={true} />
              </motion.div>
            ) : (
              <motion.div key="empty-player" className="text-xs sm:text-sm opacity-30 font-display px-1 text-right">
                ...
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function WordBubble({ word, isPlayer }: { word: string; isPlayer: boolean }) {
  return (
    <a
      href={`https://ko.dict.naver.com/#/search?query=${encodeURIComponent(word)}`}
      target="_blank"
      rel="noopener noreferrer"
      className={`font-display text-3xl sm:text-5xl border-3 border-black px-4 py-1.5 sm:px-6 sm:py-2.5 inline-block transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none ${
        isPlayer ? 'bg-wb-yellow text-black' : 'bg-black text-white'
      }`}
      style={{ boxShadow: '4px 4px 0 0 #000', wordBreak: 'break-all' }}
    >
      {word}
    </a>
  );
}
