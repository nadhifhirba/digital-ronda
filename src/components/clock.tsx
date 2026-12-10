'use client';

import { useEffect, useState } from 'react';

const time = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Jakarta',
});

const day = new Intl.DateTimeFormat('id-ID', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'Asia/Jakarta',
});

export default function Clock() {
  const [now, setNow] = useState<{ t: string; d: string } | null>(null);

  useEffect(() => {
    const tick = () => {
      const date = new Date();
      setNow({ t: time.format(date).replace(':', '.'), d: day.format(date).replace(',', '') });
    };
    tick();
    const id = window.setInterval(tick, 20000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <time className="clock">
      <span className="clock-day">{now?.d ?? ''}</span> <span>{now?.t ?? '--.--'}</span> WIB
    </time>
  );
}
