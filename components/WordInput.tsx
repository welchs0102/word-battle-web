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
};

export function WordInput({ disabled, placeholder, onSubmit }: Props) {
  const [value, setValue] = useState('');
  const ref = useRef<HTMLInputElement>(null);

  // 내 턴이 되면 자동 포커스 — 매번 마우스로 클릭할 필요 없음.
  useEffect(() => {
    if (!disabled) ref.current?.focus();
  }, [disabled]);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    // IME 조합 중에 튀어나오는 Enter는 제출 확정이 아니라 "조합 완료" 신호.
    if (e.nativeEvent.isComposing) return;
    const word = value.trim();
    if (!word) return;
    onSubmit(word);
    setValue('');
  };

  return (
    <input
      ref={ref}
      type="text"
      inputMode="text"
      autoComplete="off"
      spellCheck={false}
      lang="ko"
      disabled={disabled}
      placeholder={placeholder}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={handleKeyDown}
      className="w-full text-xl font-display outline-none bg-transparent disabled:opacity-60"
    />
  );
}
