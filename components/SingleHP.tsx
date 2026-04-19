'use client';

type Props = {
  name: string;
  hp: number;
  maxHp: number;
  align: 'left' | 'right';
};

export function SingleHP({ name, hp, maxHp, align }: Props) {
  const pct = Math.max(0, (hp / maxHp) * 100);
  const isRight = align === 'right';

  return (
    <div className="flex items-center gap-1.5 px-1 py-1 text-[11px] font-bold">
      {!isRight && <span className="shrink-0">{name}</span>}
      <div className="flex-1 h-2.5 bg-gray-200 border-2 border-black overflow-hidden">
        <div
          className="h-full transition-all duration-300"
          style={{
            width: `${pct}%`,
            background: 'linear-gradient(to right, var(--wb-red), var(--wb-yellow))',
            float: isRight ? 'right' : undefined,
          }}
        />
      </div>
      <span className="shrink-0 tabular-nums text-xs">{hp}</span>
      {isRight && <span className="shrink-0">{name}</span>}
    </div>
  );
}
