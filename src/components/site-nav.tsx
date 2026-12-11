'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Map, Footprints, FilePlus2, Users, Phone } from 'lucide-react';

const items = [
  { href: '/', label: 'Peta', icon: Map },
  { href: '/patroli', label: 'Patroli', icon: Footprints },
  { href: '/lapor', label: 'Lapor', icon: FilePlus2 },
  { href: '/komunitas', label: 'Komunitas', icon: Users },
];

export default function SiteNav() {
  const pathname = usePathname();

  return (
    <nav className="nav" aria-label="Navigasi utama">
      <ul className="nav-list">
        {items.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link href={item.href} className="nav-link" aria-current={active ? 'page' : undefined}>
                <Icon size={20} aria-hidden="true" className="nav-icon" />
                {item.label}
              </Link>
            </li>
          );
        })}
        <li className="nav-sos">
          <a href="tel:112" className="nav-link nav-link-sos" aria-label="Telepon darurat 112">
            <Phone size={20} aria-hidden="true" className="nav-icon" />
            112
          </a>
        </li>
      </ul>
    </nav>
  );
}
