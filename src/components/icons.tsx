type IconProps = { className?: string; style?: React.CSSProperties };

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export function IconRoute({ className, style }: IconProps) {
  return (
    <svg {...base} className={className} style={style}>
      <circle cx="6" cy="6" r="2.4" />
      <circle cx="18" cy="18" r="2.4" />
      <path d="M8.4 6H13a4 4 0 0 1 0 8H9a4 4 0 0 0 0 4h6.6" />
    </svg>
  );
}

export function IconPin({ className, style }: IconProps) {
  return (
    <svg {...base} className={className} style={style}>
      <path d="M12 21c4-4.2 6-7.3 6-10a6 6 0 1 0-12 0c0 2.7 2 5.8 6 10Z" />
      <circle cx="12" cy="11" r="2.4" />
    </svg>
  );
}

export function IconBell({ className, style }: IconProps) {
  return (
    <svg {...base} className={className} style={style}>
      <path d="M6 16V10a6 6 0 1 1 12 0v6l1.6 2H4.4L6 16Z" />
      <path d="M10 20a2 2 0 0 0 4 0" />
    </svg>
  );
}

export function IconUsers({ className, style }: IconProps) {
  return (
    <svg {...base} className={className} style={style}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19c0-3.1 2.5-5.2 5.5-5.2s5.5 2.1 5.5 5.2" />
      <path d="M16 5.4a3.2 3.2 0 0 1 0 6.2M17.5 19c0-2.3-.7-4-2-5" />
    </svg>
  );
}

export function IconSiren({ className, style }: IconProps) {
  return (
    <svg {...base} className={className} style={style}>
      <path d="M7 17v-4a5 5 0 0 1 10 0v4" />
      <path d="M4.5 17h15M7 20h10" />
      <path d="M12 4V2M5 6L3.6 4.6M19 6l1.4-1.4" />
    </svg>
  );
}
