'use client';

// HP바. 데미지 순간:
//   (1) 카드 전체가 스케일 "쿵" 펀치 (1 → 1.1 → 0.95 → 1)
//   (2) 바 fill이 spring으로 과감하게 줄어듦 (오버슛 있음)
//   (3) 흰색 플래시 오버레이
//   (4) 파편(shards)이 데미지 경계에서 사방으로 튀어나감
//   (5) 저체력(30%↓)에선 상시 미세 진동
//
// 모든 트리거는 "hp 변화"에만 의존 — events 큐를 구독하지 않음.
// 스토어가 hp를 내리면 컴포넌트가 알아서 반응하는 단방향 흐름이 가장 단순.

import { useEffect, useRef, useState } from 'react';
import { motion, useAnimationControls } from 'framer-motion';

type Props = {
  hp: number;
  maxHp: number;
  side: 'left' | 'right';
  name: string;
  sublabel?: string;
  isActive?: boolean;
};

type Shard = {
  id: number;
  dx: number;
  dy: number;
  rot: number;
  size: number;
  color: string;
  shape: 'tri' | 'rect';
};

// 파편 하나 생성. 데미지 경계(fill의 선단)에서 바깥쪽·위쪽 범위로 퍼져나감.
function randomShard(id: number, directionSign: 1 | -1): Shard {
  // directionSign: 왼쪽 바면 +1(오른쪽으로 튐), 오른쪽 바면 -1
  const angle = (-90 + (Math.random() * 90 - 45)) * (Math.PI / 180); // 위쪽 부채꼴
  const speed = 80 + Math.random() * 100;
  const dx = Math.cos(angle) * speed * directionSign + (Math.random() - 0.5) * 40;
  const dy = Math.sin(angle) * speed; // 위쪽으로 튀어오름 (y값 음수)
  const colors = ['#FFD93D', '#FF4B4B', '#FF9A3D', '#000000'];
  return {
    id,
    dx,
    dy,
    rot: (Math.random() - 0.5) * 720, // 최대 ±2바퀴
    size: 6 + Math.random() * 10,
    color: colors[Math.floor(Math.random() * colors.length)],
    shape: Math.random() < 0.5 ? 'tri' : 'rect',
  };
}

let shardIdCounter = 0;

export function HPBar({ hp, maxHp, side, name, sublabel, isActive }: Props) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  const alignRight = side === 'right';
  const isLow = pct <= 30 && pct > 0;

  const prevHp = useRef(hp);
  const cardControls = useAnimationControls();
  const flashControls = useAnimationControls();
  const [shards, setShards] = useState<Shard[]>([]);

  useEffect(() => {
    if (hp < prevHp.current) {
      // 카드 펀치 — 튕기듯 커졌다 쪼그라듦.
      cardControls.start({
        scale: [1, 1.12, 0.94, 1.03, 1],
        transition: { duration: 0.45, times: [0, 0.2, 0.5, 0.75, 1] },
      });
      // 바 흰색 플래시 — 키프레임으로 자체 재생(타임아웃 X).
      flashControls.start({
        opacity: [0, 1, 0],
        transition: { duration: 0.22, times: [0, 0.15, 1] },
      });
      // 파편 8~12개 생성. 잠시 후(애니메이션 끝나면) 제거.
      const count = 8 + Math.floor(Math.random() * 5);
      const dir = alignRight ? -1 : 1;
      const newShards = Array.from({ length: count }, () => randomShard(++shardIdCounter, dir));
      setShards((s) => [...s, ...newShards]);
      window.setTimeout(() => {
        setShards((s) => s.filter((sh) => !newShards.some((n) => n.id === sh.id)));
      }, 900);
    }
    prevHp.current = hp;
  }, [hp, cardControls, flashControls, alignRight]);

  return (
    <motion.div
      animate={cardControls}
      className={`flex items-center gap-1.5 ${alignRight ? 'flex-row-reverse' : ''}`}
    >
      <div className="shrink-0 flex items-baseline gap-1">
        {sublabel && <span className="text-[10px] font-bold opacity-50">{sublabel}</span>}
        <span className={`font-display text-sm leading-none ${isActive ? 'text-wb-blue' : ''}`}>{name}</span>
      </div>
      <div className="relative flex-1 min-w-0" style={{ overflow: 'visible' }}>
        <motion.div
          animate={isLow ? { x: [0, -1, 1, -1, 1, 0] } : { x: 0 }}
          transition={isLow ? { duration: 0.4, repeat: Infinity } : { duration: 0.15 }}
          className="relative h-3 border-2 border-black bg-gray-200 overflow-hidden"
        >
          <motion.div
            className={`absolute top-0 bottom-0 bg-gradient-to-r from-wb-red via-[#FF9A3D] to-wb-yellow ${alignRight ? 'right-0' : 'left-0'}`}
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={{ type: 'spring', stiffness: 320, damping: 14 }}
          />
          <motion.div
            aria-hidden
            initial={{ opacity: 0 }}
            animate={flashControls}
            className="absolute inset-0 bg-white pointer-events-none"
          />
        </motion.div>
        <div className="pointer-events-none absolute inset-0 overflow-visible">
          {shards.map((s) => (
            <motion.div
              key={s.id}
              className="absolute"
              style={{
                left: alignRight ? `${100 - pct}%` : `${pct}%`,
                top: '50%',
                width: s.size * 0.7,
                height: s.size * 0.7,
              }}
              initial={{ x: 0, y: 0, rotate: 0, opacity: 1, scale: 1 }}
              animate={{
                x: s.dx * 0.6,
                y: [0, s.dy * 0.6, s.dy * 0.6 + 50],
                rotate: s.rot,
                opacity: [1, 1, 0],
                scale: [1, 1, 0.6],
              }}
              transition={{ duration: 0.7, ease: 'easeOut', times: [0, 0.4, 1] }}
            >
              {s.shape === 'rect' ? (
                <div style={{ width: '100%', height: '100%', background: s.color, border: '1px solid #000' }} />
              ) : (
                <div
                  style={{
                    width: 0, height: 0,
                    borderLeft: `${(s.size * 0.7) / 2}px solid transparent`,
                    borderRight: `${(s.size * 0.7) / 2}px solid transparent`,
                    borderBottom: `${s.size * 0.7}px solid ${s.color}`,
                    filter: 'drop-shadow(1px 1px 0 #000)',
                  }}
                />
              )}
            </motion.div>
          ))}
        </div>
      </div>
      <span className="shrink-0 text-[10px] font-bold tabular-nums">{hp}/{maxHp}</span>
    </motion.div>
  );
}
