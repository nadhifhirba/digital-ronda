'use client';

import { useEffect } from 'react';
import { seedState, useDigitalRondaStore } from '@/lib/store';

export default function StoreSync() {
  useEffect(() => {
    const key = useDigitalRondaStore.persist.getOptions().name;
    if (key && window.localStorage.getItem(key)) useDigitalRondaStore.persist.rehydrate();
    else useDigitalRondaStore.setState(seedState(Date.now()));
    const onStorage = (event: StorageEvent) => {
      if (event.key === useDigitalRondaStore.persist.getOptions().name) useDigitalRondaStore.persist.rehydrate();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return null;
}
