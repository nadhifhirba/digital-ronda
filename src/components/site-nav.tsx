"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", label: "Dasbor" },
  { href: "/patroli", label: "Patroli" },
  { href: "/lapor", label: "Lapor" },
  { href: "/komunitas", label: "Komunitas" },
];

export default function SiteNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Navigasi utama">
      <ul className="flex flex-wrap gap-1.5">
        {navItems.map((item) => {
          const active = pathname === item.href;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`nav-link${active ? " is-active" : ""}`}
                style={{ fontFamily: "var(--font-rajdhani)" }}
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
