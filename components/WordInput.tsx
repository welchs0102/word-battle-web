'use client';

import { useEffect, useRef, useState, KeyboardEvent } from 'react';

type Props = {
  disabled: boolean;
  placeholder?: string;
  onSubmit: (word: string) => void;
};

export function WordInput({ disabled, placeholder, onSubmit }: Props) {
  const [value, setValue] = useState('');
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!disabled) {
      setTimeout(() => ref.current?.focus(), 150);
    }
  }, [disabled]);

  const submit = () => {
    if (disabled) return;
    const word = value.trim();
    if (!word) return;
    onSubmit(word);
    setValue('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    if (e.nativeEvent.isComposing) return;
    submit();
  };

  return (
    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
      <input
        ref={ref}
        type="text"
        inputMode="text"
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="send"
        lang="ko"
        readOnly={disabled}
        placeholder={placeholder}
        value={disabled ? '' : value}
        onChange={(e) => { if (!disabled) setValue(e.target.value); }}
        onKeyDown={handleKeyDown}
        className={`flex-1 min-w-0 text-xl sm:text-2xl font-display outline-none bg-transparent ${disabled ? 'opacity-60' : ''}`}
      />
      <button
        type="button"
        onClick={submit}
        disabled={disabled || !value.trim()}
        className="shrink-0 bg-[var(--wb-blue)] text-white px-2.5 py-1 sm:px-4 sm:py-1.5 text-sm sm:text-base font-display font-bold border-2 border-black disabled:opacity-30 disabled:cursor-not-allowed"
      >
        전송
      </button>
    </div>
  );
}
