'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const items = [
  { href: '/', label: 'Dasbor' },
  { href: '/patroli', label: 'Patroli' },
  { href: '/lapor', label: 'Lapor' },
  { href: '/komunitas', label: 'Komunitas' },
];

export default function SiteNav() {
  const pathname = usePathname();

  return (
    <nav className="nav" aria-label="Navigasi utama">
      <ul className="nav-list">
        {items.map((item) => {
          const active = pathname === item.href;
          return (
            <li key={item.href} className={item.href === '/' ? 'nav-home' : undefined}>
              <Link
                href={item.href}
                className="nav-link"
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
