'use client';

import { useEffect, useState } from 'react';

export default function useNow(step = 30000) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, step);
    return () => window.clearInterval(id);
  }, [step]);
  return now;
}
