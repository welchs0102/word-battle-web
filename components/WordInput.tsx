'use client';

// 한글 단어 입력 필드.
//
// 한글 IME(입력기)의 핵심 이슈: "조합 중 Enter"를 누르면 키다운 이벤트가 두 번 튀거나,
// 조합 완료와 동시에 제출이 일어나 의도와 어긋날 수 있다.
// 해결: e.nativeEvent.isComposing === true이면 Enter를 무시.
//       (브라우저가 공식적으로 제공하는 "지금 IME 조합 중이냐" 플래그. 리액트 컴포지션 이벤트보다 안정적.)
//
// 규칙상 실시간 "이 단어 사전에 있음/없음"은 표시하지 않음 — 게임성 해침.

import { useEffect, useRef, useState, KeyboardEvent } from 'react';

type Props = {
  disabled: boolean;
  placeholder?: string;
  onSubmit: (word: string) => void;
  timerSlot?: React.ReactNode;
};

export function WordInput({ disabled, placeholder, onSubmit, timerSlot }: Props) {
  const [value, setValue] = useState('');
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!disabled) ref.current?.focus();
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
    <div className="flex items-center gap-2">
      {timerSlot}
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
        className={`flex-1 min-w-0 text-xl font-display outline-none bg-transparent ${disabled ? 'opacity-60' : ''}`}
      />
      <button
        type="button"
        onClick={submit}
        disabled={disabled || !value.trim()}
        className="shrink-0 wb-btn bg-wb-blue text-white px-3 py-1.5 text-sm font-display disabled:opacity-30 disabled:cursor-not-allowed"
      >
        전송
      </button>
    </div>
  );
}
