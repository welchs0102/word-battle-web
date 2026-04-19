'use client';

import { useEffect } from 'react';

export default function ChosungLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    document.body.setAttribute('data-game', 'chosung');
    return () => document.body.removeAttribute('data-game');
  }, []);

  return <>{children}</>;
}
