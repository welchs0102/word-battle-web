'use client';

import Link from 'next/link';

type Props = {
  size?: 'lg' | 'sm';
};

export function Logo({ size = 'lg' }: Props) {
  const isLg = size === 'lg';

  const content = (
    <span
      className={`font-display leading-none tracking-wide select-none ${
        isLg ? 'text-5xl sm:text-8xl' : 'text-xl'
      }`}
    >
      <span
        className={`inline-block bg-wb-yellow border-black ${
          isLg ? 'px-4 py-2 border-4' : 'px-1.5 py-0.5 border-2'
        }`}
        style={{ boxShadow: isLg ? '6px 6px 0 0 #000' : '2px 2px 0 0 #000' }}
      >
        WORD
      </span>
      {' '}
      <span
        className={`inline-block bg-wb-red text-white border-black -rotate-2 ${
          isLg ? 'px-4 py-2 border-4' : 'px-1.5 py-0.5 border-2'
        }`}
        style={{ boxShadow: isLg ? '6px 6px 0 0 #000' : '2px 2px 0 0 #000' }}
      >
        BATTLE
      </span>
    </span>
  );

  if (isLg) return <h1>{content}</h1>;

  return (
    <Link
      href="/"
      className="inline-block transition-transform hover:scale-105 active:scale-95"
    >
      {content}
    </Link>
  );
}
