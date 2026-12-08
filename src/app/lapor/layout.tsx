import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Lapor kejadian, form warga RW 08',
};

export default function LaporLayout({ children }: { children: ReactNode }) {
  return children;
}
