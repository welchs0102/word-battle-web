'use client';

// 단어 발사 연출. 두 방향의 톤을 완전히 분리한다.
//
// outgoing (target=1, 내가 봇을 때림):
//   노랑/주황의 "공격 성취감" 톤. 단어가 차오르며 발사, 뒤에 스피드라인 트레일.
//
// incoming (target=0, 봇이 나를 때림):
//   빨강/검정의 "위협" 톤. 단어 배경은 검정, 빨간 글로우. 트레일도 붉게.
//
// 타이밍:
//   (1) 차징: 중앙에서 scale 0 → 1.3 → 1.9로 펄스 (0.3s)
//   (2) 정적: 0.15s (원펀맨 타이밍)
//   (3) 발사: 상대 방향으로 회전 + 기울임 + 트레일 (0.3s)
//   (4) 임팩트: HitEffect 터짐 + 단어는 수축·사라짐
//
// miss는 MissEffect가 대신 재생 (별도 경로).

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useAnimationControls } from 'framer-motion';
import { useBattleStore, type BattleEvent } from '@/lib/store/battleStore';
import { HitEffect, type HitVariant } from './HitEffect';
import { MissEffect } from './MissEffect';
import { getEffectAnchorY } from '@/lib/effectAnchor';

type Variant = HitVariant;

type PlayingState =
  | { kind: 'submit'; word: string; target: 0 | 1; variant: Variant; phase: 'charge' | 'hold' | 'fly' | 'hit' }
  | { kind: 'miss'; word: string; reason?: string };

// 단어 박스 스타일: 방향별로 완전히 다른 시각 자산.
const WORD_STYLE: Record<Variant, React.CSSProperties> = {
  outgoing: {
    background: '#FFD93D',
    color: '#000',
    border: '6px solid #000',
    boxShadow: '10px 10px 0 0 #000',
  },
  incoming: {
    background: '#000',
    color: '#FF4B4B',
    border: '6px solid #FF4B4B',
    boxShadow: '10px 10px 0 0 #8B0000, 0 0 40px #FF4B4B',
    textShadow: '0 0 16px #FF4B4B',
  },
};

// 트레일 색 (발사 중 뒤에 남는 streak)
const TRAIL_COLOR: Record<Variant, string> = {
  outgoing: '#FFD93D',
  incoming: '#FF4B4B',
};

type WordStrikeProps = {
  useEvents?: () => { events: BattleEvent[]; consumeEvent: (id: string) => void };
};

function useBattleEvents() {
  const events = useBattleStore((s) => s.events);
  const consumeEvent = useBattleStore((s) => s.consumeEvent);
  return { events, consumeEvent };
}

export function WordStrike({ useEvents = useBattleEvents }: WordStrikeProps = {}) {
  const { events, consumeEvent } = useEvents();

  const [playing, setPlaying] = useState<PlayingState | null>(null);
  const processingRef = useRef(false);
  const wordControls = useAnimationControls();

  useEffect(() => {
    if (processingRef.current) return;
    const next = events.find((e) => e.kind === 'submit' || e.kind === 'miss') as BattleEvent | undefined;
    if (!next) return;

    processingRef.current = true;
    consumeEvent(next.id);

    if (next.kind === 'submit' && next.word && (next.target === 0 || next.target === 1)) {
      const variant: Variant = next.target === 1 ? 'outgoing' : 'incoming';
      playSubmit(next.word, next.target, variant);
    } else if (next.kind === 'miss' && next.word) {
      setPlaying({ kind: 'miss', word: next.word, reason: next.reason });
    } else {
      processingRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events]);

  async function playSubmit(word: string, target: 0 | 1, variant: Variant) {
    setPlaying({ kind: 'submit', word, target, variant, phase: 'charge' });

    // (1) 차징 — 단어가 호흡하듯 부풀어오름. 기대감을 키운다.
    await wordControls.start({
      scale: [0, 1.3, 1.05, 1.9],
      rotate: [0, -8, 4, -2],
      transition: { duration: 0.32, times: [0, 0.4, 0.7, 1], ease: [0.2, 1.2, 0.5, 1] },
    });

    // (2) 정적
    setPlaying((p) => (p && p.kind === 'submit' ? { ...p, phase: 'hold' } : p));
    await new Promise((r) => window.setTimeout(r, 150));

    // (3) 발사
    setPlaying((p) => (p && p.kind === 'submit' ? { ...p, phase: 'fly' } : p));
    const direction = target === 1 ? -1 : 1;
    const viewportW = typeof window !== 'undefined' ? window.innerWidth : 1200;
    const flyX = viewportW * 0.32 * direction;
    await wordControls.start({
      x: flyX,
      y: -30,
      scale: 1.1,
      rotate: direction * 40,
      transition: { duration: 0.28, ease: [0.5, 0, 0.2, 1] },
    });

    // (4) 임팩트
    setPlaying((p) => (p && p.kind === 'submit' ? { ...p, phase: 'hit' } : p));
  }

  function finishSubmitHit() {
    setPlaying(null);
    wordControls.set({ x: 0, y: 0, scale: 1, rotate: 0 });
    processingRef.current = false;
  }

  function finishMiss() {
    setPlaying(null);
    processingRef.current = false;
  }

  const hitAlignX = playing?.kind === 'submit' && playing.target === 1 ? '-30%' : '30%';
  const [anchorY, setAnchorY] = useState(0);

  useEffect(() => {
    if (playing && !anchorY) {
      setAnchorY(getEffectAnchorY());
    }
    if (!playing) setAnchorY(0);
  }, [playing, anchorY]);

  return (
    <div className="pointer-events-none fixed inset-0 z-40">
      <div className="absolute left-0 right-0 flex items-center justify-center" style={{ top: anchorY || '50%' }}>
        <AnimatePresence>
          {playing?.kind === 'submit' && playing.phase !== 'hit' && (
            <motion.div
              key={`strike-${playing.variant}`}
              className="absolute flex items-center"
              initial={{ scale: 0, rotate: 0, x: 0, y: 0 }}
              animate={wordControls}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
            >
              {playing.phase === 'fly' && (
                <MotionTrail variant={playing.variant} direction={playing.target === 1 ? -1 : 1} />
              )}
              <div
                className="relative font-display text-6xl sm:text-9xl px-6 py-2 sm:px-8 sm:py-3"
                style={WORD_STYLE[playing.variant]}
              >
                {playing.word}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {playing?.kind === 'submit' && playing.phase === 'hit' && (
          <div className="absolute" style={{ transform: `translateX(${hitAlignX})` }}>
            <HitEffect show variant={playing.variant} onDone={finishSubmitHit} />
          </div>
        )}

        {playing?.kind === 'miss' && (
          <MissEffect show word={playing.word} reason={playing.reason} onDone={finishMiss} />
        )}
      </div>
    </div>
  );
}

// 발사 중 단어 뒤에 따라붙는 스피드 streak.
// 3~4개의 길쭉한 선이 뒤로 늘어나면서 페이드아웃.
function MotionTrail({ variant, direction }: { variant: Variant; direction: 1 | -1 }) {
  const color = TRAIL_COLOR[variant];
  const lines = [0, 1, 2, 3];
  return (
    <div
      className="absolute top-1/2 pointer-events-none"
      style={{
        [direction === 1 ? 'right' : 'left']: '100%',
        transform: 'translateY(-50%)',
      }}
    >
      {lines.map((i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, scaleX: 0 }}
          animate={{ opacity: [0, 0.9, 0], scaleX: [0, 1, 1] }}
          transition={{ duration: 0.28, delay: i * 0.02 }}
          style={{
            height: 6 + i * 2,
            width: 140 + i * 40,
            background: `linear-gradient(${direction === 1 ? 'to left' : 'to right'}, ${color}, transparent)`,
            marginTop: (i - 1.5) * 14,
            transformOrigin: direction === 1 ? 'right' : 'left',
            filter: 'blur(1px)',
          }}
        />
      ))}
    </div>
  );
}
