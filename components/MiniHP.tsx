'use client';

type Props = {
  leftName: string;
  leftHp: number;
  rightName: string;
  rightHp: number;
  maxHp: number;
  nextHeads: string[] | null;
};

export function MiniHP({ leftName, leftHp, rightName, rightHp, maxHp, nextHeads }: Props) {
  const leftPct = Math.max(0, (leftHp / maxHp) * 100);
  const rightPct = Math.max(0, (rightHp / maxHp) * 100);

  return (
    <div className="flex items-center gap-1.5 px-1 py-1.5 text-[11px] font-bold border-2 border-black bg-white mb-1" style={{ boxShadow: '2px 2px 0 0 #000' }}>
      <span className="shrink-0">{leftName}</span>
      <div className="flex-1 h-3 bg-gray-200 border-2 border-black overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-wb-red to-wb-yellow transition-all duration-300"
          style={{ width: `${leftPct}%` }}
        />
      </div>
      <span className="shrink-0 tabular-nums text-xs">{leftHp}</span>

      {nextHeads ? (
        <div className="shrink-0 flex gap-0.5">
          {nextHeads.map((h) => (
            <span key={h} className="font-display text-xs border-2 border-black bg-wb-yellow px-1 leading-tight" style={{ boxShadow: '1px 1px 0 0 #000' }}>
              {h}
            </span>
          ))}
        </div>
      ) : (
        <span className="shrink-0 text-[10px] opacity-50">자유</span>
      )}

      <span className="shrink-0 tabular-nums text-xs">{rightHp}</span>
      <div className="flex-1 h-3 bg-gray-200 border-2 border-black overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-wb-yellow to-wb-red float-right transition-all duration-300"
          style={{ width: `${rightPct}%` }}
        />
      </div>
      <span className="shrink-0">{rightName}</span>
    </div>
  );
}
