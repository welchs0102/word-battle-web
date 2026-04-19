'use client';

type Props = {
  cho1: string;
  cho2: string;
};

export function ChosungDisplay({ cho1, cho2 }: Props) {
  return (
    <div className="shrink-0 flex gap-0.5">
      <span className="font-display text-sm sm:text-lg border-2 border-black bg-[var(--wb-yellow)] px-1.5 sm:px-2 py-0.5 leading-tight" style={{ boxShadow: '2px 2px 0 0 #000' }}>
        {cho1}{cho2}
      </span>
    </div>
  );
}
