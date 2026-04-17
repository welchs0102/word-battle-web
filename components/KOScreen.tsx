'use client';

import { motion } from 'framer-motion';
import type { WordLogEntry } from '@/lib/store/battleStore';

type Props = {
  youWon: boolean;
  playerName: string;
  botName: string;
  wordLog: WordLogEntry[];
  onRematch: () => void;
  onChangeDifficulty: () => void;
};

export function KOScreen({ youWon, playerName, botName, wordLog, onRematch, onChangeDifficulty }: Props) {
  const winnerName = youWon ? playerName : botName;

  return (
    <motion.div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto py-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      style={{ background: 'rgba(0,0,0,0.92)' }}
    >
      {/* 센터링 래퍼 — rotate 애니메이션과 위치 분리 */}
      <div
        aria-hidden
        className="absolute inset-0 flex items-center justify-center overflow-hidden"
      >
        <motion.div
          initial={{ rotate: 0, opacity: 0 }}
          animate={{ rotate: 360, opacity: 0.5 }}
          transition={{
            rotate: { duration: 10, ease: 'linear', repeat: Infinity },
            opacity: { duration: 0.5, delay: 0.15 },
          }}
          style={{
            width: '200vmax',
            height: '200vmax',
            flexShrink: 0,
            background:
              'repeating-conic-gradient(from 0deg, rgba(255,217,61,0.7) 0deg 4deg, transparent 4deg 12deg)',
            maskImage: 'radial-gradient(circle, transparent 5%, black 35%)',
            WebkitMaskImage: 'radial-gradient(circle, transparent 5%, black 35%)',
          }}
        />
      </div>

      <div className="relative flex items-center justify-center gap-2 sm:gap-6 z-10">
        <motion.span
          className="font-display text-[28vw] sm:text-[20vw] leading-none text-wb-red"
          style={{ WebkitTextStroke: '4px #000', textShadow: '10px 10px 0 #000' }}
          initial={{ x: '-60vw', rotate: -20, opacity: 0 }}
          animate={{ x: 0, rotate: -8, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 180, damping: 14, delay: 0.15 }}
        >
          K
        </motion.span>
        <motion.span
          className="font-display text-[10vw] sm:text-[8vw] text-white"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.2 }}
        >
          .
        </motion.span>
        <motion.span
          className="font-display text-[28vw] sm:text-[20vw] leading-none text-wb-red"
          style={{ WebkitTextStroke: '4px #000', textShadow: '10px 10px 0 #000' }}
          initial={{ x: '60vw', rotate: 20, opacity: 0 }}
          animate={{ x: 0, rotate: 8, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 180, damping: 14, delay: 0.15 }}
        >
          O
        </motion.span>
        <motion.span
          className="font-display text-[10vw] sm:text-[8vw] text-white"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.2 }}
        >
          .
        </motion.span>
      </div>

      <motion.div
        className="relative z-10 mt-6 flex flex-col items-center gap-2"
        initial={{ x: -80, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 0.9, type: 'spring', stiffness: 260, damping: 20 }}
      >
        <div
          className={`wb-card px-6 py-2 font-display text-3xl sm:text-5xl ${
            youWon ? 'bg-wb-yellow text-black' : 'bg-black text-wb-red border-white'
          }`}
          style={{ boxShadow: '6px 6px 0 0 #000' }}
        >
          {youWon ? 'YOU WIN' : 'YOU LOSE'}
        </div>
        <div className="text-white/80 text-sm font-bold">승자: {winnerName}</div>
      </motion.div>

      <motion.div
        className="relative z-10 mt-8 flex flex-col sm:flex-row gap-3"
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 1.2, duration: 0.35 }}
      >
        <button
          onClick={onRematch}
          className="wb-btn bg-wb-yellow px-6 py-3 text-lg sm:text-xl font-display"
        >
          다시하기
        </button>
        <button
          onClick={onChangeDifficulty}
          className="wb-btn bg-white px-6 py-3 text-lg sm:text-xl font-display"
        >
          난이도 바꾸기
        </button>
      </motion.div>

      {wordLog.length > 0 && (
        <motion.div
          className="relative z-10 mt-8 w-full max-w-md px-4"
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 1.5, duration: 0.35 }}
        >
          <div className="text-white/60 text-xs font-bold text-center mb-2">
            사용된 단어 — 탭하여 뜻 보기
          </div>
          <div
            className="wb-card bg-white/10 backdrop-blur px-4 py-3 max-h-48 overflow-y-auto flex flex-wrap gap-2 justify-center"
            style={{ borderColor: 'rgba(255,255,255,0.3)' }}
          >
            {wordLog.map((entry, i) => (
              <a
                key={i}
                href={`https://ko.dict.naver.com/#/search?query=${encodeURIComponent(entry.word)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`font-display text-lg border-2 border-black px-2 py-0.5 transition-transform active:translate-y-[1px] ${
                  entry.speaker === 0
                    ? 'bg-wb-yellow text-black'
                    : 'bg-black text-white'
                }`}
                style={{ boxShadow: '2px 2px 0 0 #000' }}
              >
                {entry.word}
              </a>
            ))}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
