'use client';

// 자식 전체를 감싸서 'hit'/'ko' 이벤트에 반응.
// hit.target에 따라 "내가 맞는 중(0)" vs "내가 때리는 중(1)"을 완전히 다르게 연출한다.
//
//   target=0 (내가 피격): 빨강 플래시 + 강한 쉐이크 + 약한 줌-인 (위협감)
//   target=1 (내가 적중): 노랑 플래시 + 중간 쉐이크 + 순간 줌-아웃(펀치감) (성취감)
//   ko:                    위 중 어느 쪽이든 최대 강도.

import { useEffect, useRef } from 'react';
import { motion, useAnimationControls } from 'framer-motion';
import { useBattleStore, type BattleEvent } from '@/lib/store/battleStore';

type Kind = 'self' | 'enemy' | 'ko';

const PRESET: Record<Kind, {
  amp: number;
  cycles: number;
  dur: number;
  flashColor: string;
  flashPeak: number;
  zoomFrames: number[];
}> = {
  self:  { amp: 16, cycles: 10, dur: 0.5,  flashColor: '#FF0033', flashPeak: 0.75, zoomFrames: [1, 1.04, 0.99, 1] },
  enemy: { amp: 10, cycles: 8,  dur: 0.35, flashColor: '#FFD93D', flashPeak: 0.35, zoomFrames: [1, 0.97, 1.02, 1] },
  ko:    { amp: 22, cycles: 12, dur: 0.65, flashColor: '#FF0000', flashPeak: 0.9,  zoomFrames: [1, 1.06, 0.95, 1] },
};

function makeShakeKeyframes(amp: number, cycles: number): number[] {
  const frames: number[] = [0];
  for (let i = 0; i < cycles; i++) frames.push(i % 2 === 0 ? -amp : amp);
  frames.push(0);
  return frames;
}

type ScreenShakeProps = {
  children: React.ReactNode;
  useEvents?: () => { events: BattleEvent[]; consumeEvent: (id: string) => void };
};

function useBattleEvents() {
  const events = useBattleStore((s) => s.events);
  const consumeEvent = useBattleStore((s) => s.consumeEvent);
  return { events, consumeEvent };
}

export function ScreenShake({ children, useEvents = useBattleEvents }: ScreenShakeProps) {
  const { events, consumeEvent } = useEvents();

  const shakeControls = useAnimationControls();
  const zoomControls = useAnimationControls();
  const flashControls = useAnimationControls();
  const processingRef = useRef(false);

  useEffect(() => {
    if (processingRef.current) return;
    const hit = events.find((e) => e.kind === 'hit' || e.kind === 'ko');
    if (!hit) return;

    processingRef.current = true;
    consumeEvent(hit.id);

    let kind: Kind;
    if (hit.kind === 'ko') kind = 'ko';
    else if (hit.target === 0) kind = 'self';   // 플레이어가 맞음
    else kind = 'enemy';                         // 봇이 맞음
    const preset = PRESET[kind];

    shakeControls.start({
      x: makeShakeKeyframes(preset.amp, preset.cycles),
      transition: { duration: preset.dur, ease: 'linear' },
    });

    // 줌 펀치: self면 당겨들어오고, enemy면 잠깐 뒤로 밀림
    zoomControls.start({
      scale: preset.zoomFrames,
      transition: { duration: preset.dur * 0.8, times: [0, 0.25, 0.5, 1] },
    });

    flashControls.start({
      opacity: [0, preset.flashPeak, 0],
      transition: { duration: 0.35, times: [0, 0.2, 1], ease: 'easeOut' },
    });

    const release = window.setTimeout(() => {
      processingRef.current = false;
    }, preset.dur * 1000 + 60);
    return () => window.clearTimeout(release);
  }, [events, consumeEvent, shakeControls, zoomControls, flashControls]);

  return (
    <motion.div animate={shakeControls} className="relative flex-1 flex flex-col">
      {/* 줌 래퍼 — 쉐이크와 분리해야 두 변환이 누적되며 어색해지지 않음 */}
      <motion.div animate={zoomControls} style={{ transformOrigin: 'center center' }} className="flex-1 flex flex-col">
        {children}
      </motion.div>
      {/* 플래시 레이어: color는 이벤트별로 바뀌어야 하므로 ref 없이 inline style로 */}
      <FlashLayer controls={flashControls} events={events} />
    </motion.div>
  );
}

// 플래시 색이 hit.target에 따라 달라져야 해서 분리된 컴포넌트.
// events 큐에서 가장 최근 hit/ko의 target으로 색을 결정.
function FlashLayer({
  controls,
  events,
}: {
  controls: ReturnType<typeof useAnimationControls>;
  events: BattleEvent[];
}) {
  const lastHit = [...events].reverse().find((e) => e.kind === 'hit' || e.kind === 'ko');
  const color = !lastHit
    ? PRESET.enemy.flashColor
    : lastHit.kind === 'ko'
    ? PRESET.ko.flashColor
    : lastHit.target === 0
    ? PRESET.self.flashColor
    : PRESET.enemy.flashColor;

  return (
    <motion.div
      aria-hidden
      initial={{ opacity: 0 }}
      animate={controls}
      className="fixed inset-0 pointer-events-none z-50"
      style={{ background: color }}
    />
  );
}
