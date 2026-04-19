'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useChosungBattleStore } from '@/lib/store/chosungBattleStore';
import { Logo } from '@/components/Logo';

export default function ChosungHome() {
  const router = useRouter();
  const init = useChosungBattleStore((s) => s.init);
  const startPicking = useChosungBattleStore((s) => s.startPicking);
  const status = useChosungBattleStore((s) => s.status);
  const dictReady = useChosungBattleStore((s) => s.dict !== null);

  useEffect(() => {
    init();
  }, [init]);

  const start = (difficulty: 'easy' | 'hard') => {
    if (!dictReady) return;
    startPicking(difficulty);
    router.push('/chosung/battle');
  };

  return (
    <main className="flex-1 flex flex-col items-center justify-center px-6 py-10 gap-10">
      <header className="text-center">
        <h1 className="font-display text-5xl sm:text-7xl tracking-tight" style={{ textShadow: '4px 4px 0 #000', WebkitTextStroke: '2px #000', color: '#A78BFA' }}>
          초성 배틀
        </h1>
        <p className="mt-6 text-lg font-bold">초성 맞추기 1:1 대전</p>
      </header>

      <section className="w-full max-w-md flex flex-col gap-4">
        <button
          onClick={() => start('easy')}
          disabled={!dictReady}
          className="wb-btn bg-[var(--wb-blue)] text-white text-3xl py-5 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          EASY 봇
        </button>
        <button
          onClick={() => start('hard')}
          disabled={!dictReady}
          className="wb-btn bg-[var(--wb-red)] text-white text-3xl py-5 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          HARD 봇
        </button>
        <button
          onClick={() => router.push('/chosung/online')}
          className="wb-btn bg-[var(--wb-yellow)] text-black text-3xl py-5"
        >
          온라인 대전
        </button>
        <button
          onClick={() => router.push('/')}
          className="wb-btn bg-white text-black text-lg py-3 mt-2"
        >
          돌아가기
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
