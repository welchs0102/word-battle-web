'use client';

import { useRouter } from 'next/navigation';
import { Logo } from '@/components/Logo';

export default function Home() {
  const router = useRouter();

  return (
    <main className="flex-1 flex flex-col items-center justify-center px-6 py-10 gap-10">
      <header className="text-center">
        <Logo size="lg" />
        <p className="mt-6 text-lg font-bold">게임을 선택하세요</p>
      </header>

      <section className="w-full max-w-md flex flex-col gap-4">
        <button
          onClick={() => router.push('/word-battle')}
          className="wb-btn bg-wb-yellow text-black text-3xl py-6"
        >
          끝말잇기
        </button>
        <button
          onClick={() => router.push('/chosung')}
          className="wb-btn text-black text-3xl py-6"
          style={{ background: '#A78BFA' }}
        >
          초성 배틀
        </button>
      </section>
    </main>
  );
}
