'use client';

// 단어가 꽂히는 순간 터지는 이펙트 — "누가 누굴 때렸는지" 톤이 완전히 다르다.
//
// variant:
//   'outgoing' (내가 상대를 때림)      → 밝고 시원한 성취감: 노랑/주황, 임팩트 효과음
//   'incoming' (상대가 나를 때림)      → 어둡고 위협적인 통증: 빨강/검정, 비명 효과음
//
// 이렇게 시각 자산 자체를 다르게 해야 "이게 내 공격인지 피격인지" 한 프레임에 읽힌다.

import { useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export type HitVariant = 'outgoing' | 'incoming';

const ONOMATO: Record<HitVariant, string[]> = {
  outgoing: ['쾅!', '퍽!', '콰직!', '콰앙!', '뻐엉!', '퓨웅!'],
  incoming: ['으악!', '커헉!', '윽!', '꺄아악!', '크윽!', '아아악!'],
};

type Props = {
  show: boolean;
  variant: HitVariant;
  onDone?: () => void;
};

// variant별 팔레트
const PALETTE: Record<HitVariant, {
  boxBg: string;
  boxText: string;
  boxBorder: string;
  starFill: string;
  starFill2: string;
  radialColor: string;
  shadowColor: string;
}> = {
  outgoing: {
    boxBg: '#FFD93D',
    boxText: '#000',
    boxBorder: '#000',
    starFill: '#FFD93D',
    starFill2: '#FF9A3D',
    radialColor: '#000',
    shadowColor: '#000',
  },
  incoming: {
    boxBg: '#000',
    boxText: '#FF4B4B',
    boxBorder: '#FF4B4B',
    starFill: '#FF4B4B',
    starFill2: '#8B0000',
    radialColor: '#FF4B4B',
    shadowColor: '#FF4B4B',
  },
};

export function HitEffect({ show, variant, onDone }: Props) {
  const pal = PALETTE[variant];
  const word = useMemo(
    () => ONOMATO[variant][Math.floor(Math.random() * ONOMATO[variant].length)],
    [show, variant], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const angle = useMemo(() => Math.random() * 30 - 15, [show]); // eslint-disable-line react-hooks/exhaustive-deps

  const stars = useMemo(() => {
    // 별 개수 늘림 (5 → 8)
    const count = 8;
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const d = 100 + Math.random() * 80;
      return {
        id: i,
        dx: Math.cos(a) * d,
        dy: Math.sin(a) * d,
        rot: (Math.random() - 0.5) * 540,
        size: 28 + Math.random() * 16,
        useAlt: Math.random() < 0.5,
      };
    });
  }, [show]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!show) return;
    const t = window.setTimeout(() => onDone?.(), 600);
    return () => window.clearTimeout(t);
  }, [show, onDone]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key={`hit-${variant}`}
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* 방사형 스피드라인 */}
          <motion.svg
            viewBox="-100 -100 200 200"
            className="absolute w-[380px] h-[380px]"
            initial={{ opacity: 0.95, scale: 0.5 }}
            animate={{ opacity: 0, scale: 1.6 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          >
            {Array.from({ length: 16 }).map((_, i) => {
              const a = (i / 16) * Math.PI * 2;
              const len1 = 25 + Math.random() * 10;
              const len2 = 85 + Math.random() * 15;
              return (
                <line
                  key={i}
                  x1={Math.cos(a) * len1}
                  y1={Math.sin(a) * len1}
                  x2={Math.cos(a) * len2}
                  y2={Math.sin(a) * len2}
                  stroke={pal.radialColor}
                  strokeWidth={i % 2 === 0 ? 8 : 5}
                  strokeLinecap="round"
                />
              );
            })}
          </motion.svg>

          {/* 임팩트 링 — 바깥으로 퍼지는 원 */}
          <motion.div
            className="absolute rounded-full"
            style={{
              border: `8px solid ${pal.radialColor}`,
              boxShadow: variant === 'incoming' ? `0 0 30px ${pal.shadowColor}` : 'none',
            }}
            initial={{ width: 80, height: 80, opacity: 0.9 }}
            animate={{ width: 360, height: 360, opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          />

          {/* 별들 */}
          {stars.map((s) => (
            <motion.div
              key={s.id}
              className="absolute"
              initial={{ x: 0, y: 0, scale: 0, rotate: 0 }}
              animate={{ x: s.dx, y: s.dy, scale: [0, 1.4, 0], rotate: s.rot }}
              transition={{ duration: 0.55, ease: 'easeOut', times: [0, 0.35, 1] }}
            >
              <StarSvg size={s.size} fill={s.useAlt ? pal.starFill2 : pal.starFill} />
            </motion.div>
          ))}

          {/* 효과음 텍스트 */}
          <motion.div
            initial={{ scale: 0, rotate: angle - 15 }}
            animate={{ scale: [0, 1.7, 1.25], rotate: angle }}
            transition={{ duration: 0.4, ease: [0.2, 1.6, 0.5, 1] }}
            className="relative px-8 py-3 font-display text-7xl sm:text-8xl"
            style={{
              background: pal.boxBg,
              color: pal.boxText,
              border: `6px solid ${pal.boxBorder}`,
              boxShadow: variant === 'incoming'
                ? `8px 8px 0 0 #000, 0 0 40px ${pal.shadowColor}`
                : '8px 8px 0 0 #000',
              textShadow: variant === 'incoming' ? `0 0 12px ${pal.shadowColor}` : 'none',
            }}
          >
            {word}
          </motion.div>

          {/* incoming일 땐 어두운 비네트까지 깔아서 "피격감" 강조 */}
          {variant === 'incoming' && (
            <motion.div
              className="fixed inset-0 pointer-events-none"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.6, 0] }}
              transition={{ duration: 0.5, times: [0, 0.2, 1] }}
              style={{
                background: 'radial-gradient(ellipse at center, transparent 30%, rgba(139,0,0,0.85) 100%)',
              }}
            />
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function StarSvg({ size, fill }: { size: number; fill: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size}>
      <path
        d="M12 2 L14.5 9 L22 9 L16 13.5 L18.5 21 L12 16.5 L5.5 21 L8 13.5 L2 9 L9.5 9 Z"
        fill={fill}
        stroke="#000"
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
    </svg>
  );
}
