'use client';

// 시작 화면. 난이도 선택 → 사전 로딩 & 전투 시작 → /battle로 이동.
// 클라이언트 컴포넌트인 이유: zustand 훅과 useRouter 모두 브라우저에서만 유효.

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useBattleStore } from '@/lib/store/battleStore';
import { Logo } from '@/components/Logo';

export default function Home() {
  const router = useRouter();
  const init = useBattleStore((s) => s.init);
  const startBattle = useBattleStore((s) => s.startBattle);
  const status = useBattleStore((s) => s.status);
  const dictReady = useBattleStore((s) => s.dict !== null);

  // 페이지 진입 시 사전 로딩을 미리 시작해두면 실제 전투 진입 때 대기가 짧다.
  useEffect(() => {
    init();
  }, [init]);

  const start = (difficulty: 'easy' | 'hard') => {
    if (!dictReady) return;
    startBattle(difficulty);
    router.push('/battle');
  };

  return (
    <main className="flex-1 flex flex-col items-center justify-center px-6 py-10 gap-10">
      <header className="text-center">
        <Logo size="lg" />
        <p className="mt-6 text-lg font-bold">한국어 끝말잇기 1:1 대전</p>
      </header>

      <section className="w-full max-w-md flex flex-col gap-4">
        <button
          onClick={() => start('easy')}
          disabled={!dictReady}
          className="wb-btn bg-wb-blue text-white text-3xl py-5 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          EASY 봇
        </button>
        <button
          onClick={() => start('hard')}
          disabled={!dictReady}
          className="wb-btn bg-wb-red text-white text-3xl py-5 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          HARD 봇
        </button>
        <p className="text-center text-sm opacity-70 h-5">
          {status === 'loading' && '사전 로딩 중…'}
          {status !== 'loading' && !dictReady && '대기 중…'}
          {dictReady && '준비 완료'}
        </p>
      </section>
    </main>
  );
}
