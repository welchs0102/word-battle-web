'use client';

import { useLayoutEffect } from 'react';

export default function ChosungLayout({ children }: { children: React.ReactNode }) {
  useLayoutEffect(() => {
    document.body.setAttribute('data-game', 'chosung');
    document.documentElement.style.backgroundColor = '#e8e0f0';
    return () => {
      document.body.removeAttribute('data-game');
      document.documentElement.style.backgroundColor = '';
    };
  }, []);

  return <>{children}</>;
}
