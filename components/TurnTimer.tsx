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
    <motion.div
      animate={isUrgent ? { x: [0, -2, 2, -2, 2, 0] } : { x: 0 }}
      transition={isUrgent ? { duration: 0.3, repeat: Infinity } : { duration: 0.15 }}
      className="shrink-0 font-display border-3 border-black text-center"
      style={{
        background: isCritical ? '#FF4B4B' : '#FFD93D',
        color: isCritical ? '#fff' : '#000',
        fontSize: '1.5rem',
        padding: '0.2rem 0.6rem',
        minWidth: '2.8rem',
        boxShadow: '3px 3px 0 0 #000',
      }}
    >
      {Math.max(0, left)}
    </motion.div>
  );
}
