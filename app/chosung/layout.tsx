'use client';

import { useEffect } from 'react';

export default function ChosungLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    document.body.setAttribute('data-game', 'chosung');
    return () => document.body.removeAttribute('data-game');
  }, []);

  return (
    <>
      <div
        className="fixed inset-0 -z-10"
        style={{
          backgroundColor: '#e8e0f0',
          backgroundImage: 'radial-gradient(rgba(100,50,150,0.06) 1px, transparent 1px)',
          backgroundSize: '6px 6px',
        }}
        aria-hidden
      />
      {children}
    </>
  );
}
