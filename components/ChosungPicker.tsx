'use client';

import { useState } from 'react';
import { isValidChosung } from '@/lib/engine/chosung-rules';
import { CHOSUNG_LIST } from '@/lib/engine/rules';

type Props = {
  onPick: (cho: string) => void;
  disabled?: boolean;
};

export function ChosungPicker({ onPick, disabled }: Props) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = () => {
    if (!value) return;
    if (!isValidChosung(value)) {
      setError('유효한 초성을 입력하세요');
      return;
    }
    onPick(value);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !(e.nativeEvent as unknown as { isComposing: boolean }).isComposing) {
      handleSubmit();
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="font-display text-2xl">초성을 선택하세요</p>
      <p className="text-sm opacity-60">ㄱ ~ ㅎ 중 하나를 입력</p>
      <input
        type="text"
        value={value}
        onChange={(e) => {
          const v = e.target.value.slice(-1);
          setValue(v);
          setError('');
        }}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        className="wb-card bg-white w-24 h-24 text-center font-display text-5xl outline-none"
        maxLength={1}
        autoFocus
      />
      {error && <p className="text-sm text-[var(--wb-red)] font-bold">{error}</p>}
      <button
        onClick={handleSubmit}
        disabled={disabled || !value}
        className="wb-btn bg-[var(--wb-yellow)] text-black text-xl px-8 py-3 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        확인
      </button>
    </div>
  );
}
