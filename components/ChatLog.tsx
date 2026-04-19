'use client';

import { useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { WordLogEntry } from '@/lib/store/battleStore';
import { setEffectAnchorY } from '@/lib/effectAnchor';

type Props = {
  wordLog: WordLogEntry[];
  playerName: string;
  botName: string;
};

export function ChatLog({ wordLog, playerName, botName }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastMsgCb = useCallback((node: HTMLDivElement | null) => {
    if (node) {
      const rect = node.getBoundingClientRect();
      setEffectAnchorY(rect.top + rect.height / 2);
    }
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [wordLog.length]);

  return (
    <div
      ref={scrollRef}
      className="wb-card bg-white px-4 py-4 h-full overflow-y-auto flex flex-col"
    >
      {wordLog.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-end pb-6 gap-2">
          <div className="font-display text-2xl opacity-60">⬇ 아래에 단어를 입력하세요</div>
          <div className="text-sm opacity-40">아무 한국어 단어로 시작할 수 있어요</div>
        </div>
      ) : (
        <>
          {/* 메시지가 적을 때 아래쪽에 붙도록 밀어주는 스페이서 */}
          <div className="flex-1" />
          <AnimatePresence initial={false}>
            {wordLog.map((entry, i) => {
              const isYou = entry.speaker === 0;
              const name = isYou ? playerName : botName;
              const w = entry.word;
              const last = w.slice(-1);
              const head = w.slice(0, -1);
              return (
                <motion.div
                  key={`${i}-${w}`}
                  ref={i === wordLog.length - 1 ? lastMsgCb : undefined}
                  initial={{ opacity: 0, y: 16, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                  className={`flex flex-col mt-2 ${isYou ? 'items-end' : 'items-start'}`}
                >
                  <span className="text-[10px] font-bold opacity-50 px-1 mb-0.5">{name}</span>
                  <a
                    href={`https://ko.dict.naver.com/#/search?query=${encodeURIComponent(w)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`"${w}" 뜻 보기`}
                    className={`relative font-display text-2xl border-2 border-black px-3 py-1 inline-block transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none ${
                      isYou ? 'bg-wb-yellow' : 'bg-black text-white'
                    }`}
                    style={{ boxShadow: '3px 3px 0 0 #000', maxWidth: '80%', wordBreak: 'break-all' }}
                  >
                    <span className="opacity-80">{head}</span>
                    <span className={isYou ? 'text-wb-red' : 'text-wb-yellow'}>{last}</span>
                    <span
                      aria-hidden
                      className={`absolute -top-2 -right-2 text-[10px] font-bold border-2 border-black px-1 leading-tight rotate-6 ${
                        isYou ? 'bg-black text-wb-yellow' : 'bg-wb-yellow text-black'
                      }`}
                      style={{ boxShadow: '1px 1px 0 0 #000' }}
                    >
                      뜻
                    </span>
                  </a>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </>
      )}
    </div>
  );
}
