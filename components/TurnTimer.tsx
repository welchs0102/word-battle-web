'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

type Props = {
  seconds: number;
  active: boolean;
  onTimeout: () => void;
};

export function TurnTimer({ seconds, active, onTimeout }: Props) {
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    if (!active) return;
    if (left <= 0) {
      onTimeout();
      return;
    }
    const t = window.setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => window.clearTimeout(t);
  }, [left, active, onTimeout]);

  const isCritical = left <= 5;
  const isUrgent = left <= 3 && left > 0;

  return (
    <motion.span
      animate={isUrgent ? { x: [0, -2, 2, -2, 2, 0] } : { x: 0 }}
      transition={isUrgent ? { duration: 0.3, repeat: Infinity } : { duration: 0.15 }}
      className="font-display text-sm sm:text-lg border-2 border-black px-1.5 sm:px-2 py-0.5 leading-tight tabular-nums"
      style={{
        background: isCritical ? '#FF4B4B' : '#A78BFA',
        color: '#fff',
        boxShadow: '2px 2px 0 0 #000',
      }}
    >
      {Math.max(0, left)}
    </motion.span>
  );
}
