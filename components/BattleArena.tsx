'use client';

import { useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { WordLogEntry } from '@/lib/store/battleStore';
import { setEffectAnchorY } from '@/lib/effectAnchor';

type Props = {
  wordLog: WordLogEntry[];
  playerName: string;
  opponentName: string;
  showCoachMark?: boolean;
  label?: string;
  opponentTyping?: boolean;
};

export function BattleArena({ wordLog, playerName, opponentName, showCoachMark, label, opponentTyping }: Props) {
  const lastOpponent = [...wordLog].reverse().find((e) => e.speaker === 1);
  const lastPlayer = [...wordLog].reverse().find((e) => e.speaker === 0);
  const empty = !lastOpponent && !lastPlayer;

  const centerRef = useCallback((node: HTMLDivElement | null) => {
    if (node) {
      const rect = node.getBoundingClientRect();
      setEffectAnchorY(rect.top + rect.height / 2);
    }
  }, []);

  return (
    <div className="flex flex-col flex-1 min-h-0 justify-center px-1 sm:px-2">
      {label && (
        <div className="text-[10px] sm:text-xs font-bold opacity-40 px-1 mb-0.5 tracking-wider uppercase">
          {label}
        </div>
      )}
      <div
        ref={centerRef}
        className="flex items-center justify-between px-4 sm:px-8 gap-2 bg-white border-2 border-black min-h-[80px] sm:min-h-[120px]"
        style={{ boxShadow: '3px 3px 0 0 #000' }}
      >
        {empty && showCoachMark ? (
          <div className="flex-1 flex flex-col items-center justify-center py-6 sm:py-10 gap-3">
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
              className="text-4xl sm:text-5xl"
            >
              👆
            </motion.div>
            <span className="font-display text-base sm:text-xl font-bold text-black">
              상단에 단어를 입력하세요!
            </span>
          </div>
        ) : (
          <>
            <div className="flex-1 min-w-0 py-3 sm:py-6">
              <AnimatePresence mode="popLayout">
                {opponentTyping ? (
                  <motion.div
                    key="opponent-typing"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col items-start"
                  >
                    <span className="text-[10px] sm:text-xs font-bold opacity-50 px-1 mb-0.5">{opponentName}</span>
                    <span className="font-display text-lg sm:text-2xl px-4 py-1.5 sm:px-6 sm:py-2.5 border-3 border-black bg-black text-white inline-block animate-pulse" style={{ boxShadow: '4px 4px 0 0 #000' }}>
                      입력 중...
                    </span>
                  </motion.div>
                ) : lastOpponent ? (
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

            <div className="flex-1 min-w-0 py-3 sm:py-6">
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
          </>
        )}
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
