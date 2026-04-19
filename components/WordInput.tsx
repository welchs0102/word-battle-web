'use client';

import { useEffect, useRef, useState, KeyboardEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

type Props = {
  disabled: boolean;
  placeholder?: string;
  onSubmit: (word: string) => void;
  showCoachMark?: boolean;
};

export function WordInput({ disabled, placeholder, onSubmit, showCoachMark }: Props) {
  const [value, setValue] = useState('');
  const [dismissed, setDismissed] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!disabled) {
      setTimeout(() => ref.current?.focus(), 150);
    }
  }, [disabled]);

  useEffect(() => {
    if (disabled) setDismissed(false);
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;
    setValue(e.target.value);
    if (!dismissed) setDismissed(true);
  };

  const showArrow = !!showCoachMark && !disabled && !dismissed && !value;

  return (
    <div className="relative flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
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
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        className={`flex-1 min-w-0 text-lg sm:text-xl font-display outline-none bg-transparent ${disabled ? 'opacity-60' : ''}`}
      />
      <button
        type="button"
        onClick={submit}
        disabled={disabled || !value.trim()}
        className="shrink-0 bg-[var(--wb-blue)] text-white px-2.5 py-1 sm:px-4 sm:py-1.5 text-sm sm:text-base font-display font-bold border-2 border-black disabled:opacity-30 disabled:cursor-not-allowed"
      >
        전송
      </button>
      <AnimatePresence>
        {showArrow && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute -bottom-7 sm:-bottom-9 left-0 sm:left-2 flex items-center gap-1 pointer-events-none z-10"
          >
            <motion.span
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 0.7, repeat: Infinity, ease: 'easeInOut' }}
              className="text-lg sm:text-xl"
            >
              ☝️
            </motion.span>
            <span className="font-display text-[11px] sm:text-sm font-bold opacity-80">여기에 단어를 입력!</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
