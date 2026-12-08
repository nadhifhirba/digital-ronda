import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Patroli, rute dan log putaran malam',
};

export default function PatroliLayout({ children }: { children: ReactNode }) {
  return children;
}
