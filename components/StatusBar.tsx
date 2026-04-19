'use client';

const DAMAGE_PER_HIT = 10;

type Props = {
  playerName: string;
  playerHp: number;
  opponentName: string;
  opponentHp: number;
  maxHp: number;
  centerSlot?: React.ReactNode;
  timerSlot?: React.ReactNode;
};

function Hearts({ hp, maxHp }: { hp: number; maxHp: number }) {
  const total = Math.round(maxHp / DAMAGE_PER_HIT);
  const alive = Math.max(0, Math.round(hp / DAMAGE_PER_HIT));
  return (
    <span className="flex gap-0.5">
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`text-lg sm:text-2xl transition-all duration-300 ${i < alive ? 'scale-100' : 'scale-75 grayscale opacity-40'}`}
        >
          {i < alive ? '\u2764\uFE0F' : '\u{1F5A4}'}
        </span>
      ))}
    </span>
  );
}

export function StatusBar({ playerName, playerHp, opponentName, opponentHp, maxHp, centerSlot, timerSlot }: Props) {
  return (
    <div className="flex items-center justify-between px-2 sm:px-4 py-1 sm:py-2 font-bold">
      <div className="flex flex-col items-start gap-0.5">
        <span className="opacity-50 text-[10px] sm:text-xs">{opponentName}</span>
        <Hearts hp={opponentHp} maxHp={maxHp} />
      </div>
      <div className="shrink-0 flex items-center gap-1.5 sm:gap-2">
        {timerSlot}
        {centerSlot}
      </div>
      <div className="flex flex-col items-end gap-0.5">
        <span className="opacity-50 text-[10px] sm:text-xs">{playerName}</span>
        <Hearts hp={playerHp} maxHp={maxHp} />
      </div>
    </div>
  );
}
