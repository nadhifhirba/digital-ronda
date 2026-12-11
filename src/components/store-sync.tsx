'use client';

import { useEffect } from 'react';
import { useDigitalRondaStore } from '@/lib/store';

export default function StoreSync() {
  useEffect(() => {
    useDigitalRondaStore.persist.rehydrate();
    const onStorage = (event: StorageEvent) => {
      if (event.key === useDigitalRondaStore.persist.getOptions().name) useDigitalRondaStore.persist.rehydrate();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return null;
}
