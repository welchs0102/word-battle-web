'use client';

type Props = {
  playerName: string;
  playerHp: number;
  opponentName: string;
  opponentHp: number;
  centerSlot?: React.ReactNode;
};

export function StatusBar({ playerName, playerHp, opponentName, opponentHp, centerSlot }: Props) {
  return (
    <div className="flex items-center justify-between px-1 py-0.5 sm:py-1 text-xs sm:text-sm font-bold">
      <div className="flex items-center gap-1">
        <span className="opacity-60">{opponentName}</span>
        <span className="font-display text-base sm:text-lg text-[var(--wb-red)]">{opponentHp}</span>
      </div>
      {centerSlot && <div className="shrink-0">{centerSlot}</div>}
      <div className="flex items-center gap-1">
        <span className="font-display text-base sm:text-lg text-[var(--wb-blue)]">{playerHp}</span>
        <span className="opacity-60">{playerName}</span>
      </div>
    </div>
  );
}
