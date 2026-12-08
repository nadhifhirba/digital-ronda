'use client';

import { useEffect, useState } from 'react';

const format = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Jakarta',
});

export default function Clock() {
  const [now, setNow] = useState('--.--');

  useEffect(() => {
    const tick = () => setNow(format.format(new Date()));
    tick();
    const id = window.setInterval(tick, 20000);
    return () => window.clearInterval(id);
  }, []);

  return <time className="clock">{now}</time>;
}
