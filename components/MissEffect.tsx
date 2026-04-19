'use client';

// 실패(사전에 없는 단어 / 한방 / 재사용 / 연결 안됨) 시 중앙에 뜨는 연출.
// 순서:
//   (1) 단어가 중앙에 큼직하게 등장
//   (2) 빨갛게 변하며 흔들림
//   (3) 큰 빨간 X 마크가 겹쳐짐
//   (4) 실패 이유 자막 슬라이드업
// 빨간 화면 플래시 + 화면 쉐이크는 ScreenShake의 'hit' 이벤트가 담당하므로 여기선 X.

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

type Props = {
  show: boolean;
  word: string;
  reason?: string;
  onDone?: () => void;
};

export function MissEffect({ show, word, reason, onDone }: Props) {
  useEffect(() => {
    if (!show) return;
    const t = window.setTimeout(() => onDone?.(), 900);
    return () => window.clearTimeout(t);
  }, [show, onDone]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="miss"
          className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
        >
          <div className="relative flex items-center justify-center">
            {/* 단어 텍스트 — 처음엔 검정, 곧 빨강으로 */}
            <motion.div
              initial={{ scale: 0, rotate: -5 }}
              animate={{
                scale: [0, 1.3, 1.15, 1.2, 1.15],
                rotate: [-5, -2, -8, 2, -5],
                color: ['#000', '#000', '#FF4B4B', '#FF4B4B', '#FF4B4B'],
              }}
              transition={{ duration: 0.6, times: [0, 0.2, 0.35, 0.6, 1] }}
              className="font-display text-5xl sm:text-8xl px-4 py-2 bg-white border-4 border-black"
              style={{ boxShadow: '6px 6px 0 0 #000' }}
            >
              {word}
            </motion.div>

            {/* 큰 빨간 X — 단어 위에 겹침 */}
            <motion.svg
              viewBox="0 0 100 100"
              className="absolute w-[220px] h-[220px] sm:w-[280px] sm:h-[280px]"
              initial={{ scale: 0, rotate: -30, opacity: 0 }}
              animate={{ scale: [0, 1.5, 1.2], rotate: [-30, 10, 0], opacity: [0, 1, 1] }}
              transition={{ duration: 0.4, delay: 0.25, times: [0, 0.6, 1] }}
            >
              <line x1="15" y1="15" x2="85" y2="85" stroke="#FF4B4B" strokeWidth="14" strokeLinecap="round" />
              <line x1="85" y1="15" x2="15" y2="85" stroke="#FF4B4B" strokeWidth="14" strokeLinecap="round" />
              <line x1="15" y1="15" x2="85" y2="85" stroke="#000" strokeWidth="4" strokeLinecap="round" />
              <line x1="85" y1="15" x2="15" y2="85" stroke="#000" strokeWidth="4" strokeLinecap="round" />
            </motion.svg>
          </div>

          {/* 실패 이유 자막 — X 마크가 단어보다 커서 아래로 삐져나오므로
              충분히 내리고 z-index로 X 위에 올린다. */}
          {reason && (
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.45, duration: 0.25 }}
              className="relative z-10 mt-32 sm:mt-40 px-4 py-2 bg-black text-white font-bold text-lg"
            >
              {reason}
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
