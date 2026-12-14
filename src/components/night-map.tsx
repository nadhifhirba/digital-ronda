'use client';

import { useSyncExternalStore, type CSSProperties, type KeyboardEvent } from 'react';
import type { Checkpoint } from '@/lib/store';
import { BLOCKS, POINTS } from '@/components/block-plan';

const FAR_BLOCKS = [
  { x: -540, y: -120, w: 210, h: 308 },
  { x: -294, y: -120, w: 290, h: 308 },
  { x: -540, y: 224, w: 210, h: 152 },
  { x: -294, y: 224, w: 290, h: 152 },
  { x: -540, y: 412, w: 210, h: 340 },
  { x: -294, y: 412, w: 290, h: 340 },
];

const FAR_ROADS = [
  { x: -600, y: 188, w: 1500, h: 36 },
  { x: -600, y: 376, w: 1500, h: 36 },
  { x: 228, y: -200, w: 36, h: 1100 },
  { x: 440, y: -200, w: 32, h: 1100 },
  { x: -330, y: -200, w: 36, h: 1100 },
];

const VIEWS = {
  wide: { box: '-560 -90 1240 775', scale: 1440 / 1240, ring: 88, aspect: 'xMaxYMid slice' },
  narrow: { box: '10 16 620 608', scale: 390 / 620, ring: 100, aspect: 'xMidYMid meet' },
} as const;

const HUT = 'M-10 3 L0 -10 L10 3 Z M-6.5 3 H6.5 V11 H-6.5 Z';

const NARROW = '(max-width: 46rem)';
const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(NARROW);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

type Props = {
  checkpoints: Checkpoint[];
  lit: string;
  onPick: (id: string) => void;
  label: string;
};

export default function NightMap({ checkpoints, lit, onPick, label }: Props) {
  const narrow = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(NARROW).matches,
    () => false,
  );
  const view = narrow ? VIEWS.narrow : VIEWS.wide;
  const u = 1 / view.scale;
  const focus = POINTS[lit] ?? POINTS['cp-3'];
  const litIndex = Math.max(
    0,
    checkpoints.findIndex((c) => c.id === lit),
  );
  const litPost = checkpoints[litIndex];
  const next = POINTS[checkpoints[(litIndex + 1) % checkpoints.length]?.id] ?? focus;
  const aim = next === focus ? 0 : Math.atan2(next.y - focus.y, next.x - focus.x);
  const half = (15 * Math.PI) / 180;
  const cone = [
    '0,0',
    ...[-half, half].map((d) => `${Math.round(Math.cos(aim + d) * 220)},${Math.round(Math.sin(aim + d) * 220)}`),
  ].join(' ');
  const trail = checkpoints
    .map((c) => POINTS[c.id])
    .filter(Boolean)
    .map((p) => `${p.x},${p.y}`)
    .join(' ');
  const hit = 22 * u;
  const scale = Math.max(u, 1);

  const onKey = (id: string) => (event: KeyboardEvent<SVGGElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onPick(id);
    }
  };

  return (
    <svg
      className="night-map"
      viewBox={view.box}
      preserveAspectRatio={view.aspect}
      role="group"
      aria-label={label}
      style={{ '--bx': `${focus.x}px`, '--by': `${focus.y}px` } as CSSProperties}
    >
      <defs>
        <clipPath id="night-beam-clip">
          <circle cx="0" cy="0" r={view.ring} />
        </clipPath>
      </defs>

      <g aria-hidden="true">
        {FAR_BLOCKS.map((b, i) => (
          <rect key={i} className="map-far" x={b.x} y={b.y} width={b.w} height={b.h} />
        ))}
        {BLOCKS.map((b) => {
          const post = checkpoints.find((c) => POINTS[c.id]?.letter === b.letter);
          const on = POINTS[lit]?.letter === b.letter;
          return (
            <rect
              key={b.letter}
              className={`plan-block${on ? ' plan-block-lit' : ''}${post ? ' plan-block-pick' : ''}`}
              x={b.x}
              y={b.y}
              width={b.w}
              height={b.h}
              onClick={post ? () => onPick(post.id) : undefined}
            />
          );
        })}
      </g>

      <polyline className="map-trail" points={trail} />

      <g className="map-beam">
        <polygon className="beam-cone" points={cone} />
        <g clipPath="url(#night-beam-clip)">
          <circle className="beam-fill" cx="0" cy="0" r={view.ring} />
          <g className="map-counter">
            {FAR_ROADS.map((r, i) => (
              <rect key={i} className="beam-road" x={r.x} y={r.y} width={r.w} height={r.h} />
            ))}
          </g>
        </g>
        <circle className="beam-ring" cx="0" cy="0" r={view.ring} />
      </g>

      <circle key={lit} className="beam-land" cx={focus.x} cy={focus.y} r={view.ring} aria-hidden="true" />

      <g className="map-letters" aria-hidden="true">
        {BLOCKS.map((b) => (
          <text
            key={b.letter}
            className="plan-letter"
            x={b.x + 12}
            y={b.y + 8 + 16 * u}
            style={{ fontSize: 16 * u }}
          >
            Blok {b.letter}
          </text>
        ))}
      </g>

      {checkpoints.map((cp, i) => {
        const p = POINTS[cp.id];
        if (!p) return null;
        const on = cp.id === lit;
        const done = cp.lastChecked !== null;
        const s = (on ? 1.35 : 1) * scale;
        return (
          <g
            key={cp.id}
            className="map-post"
            role="button"
            tabIndex={0}
            aria-pressed={on}
            aria-label={`${cp.name}, jadwal ${cp.hour}, ${done ? 'sudah dicek' : 'belum dicek'}, ${cp.location}`}
            onClick={() => onPick(cp.id)}
            onKeyDown={onKey(cp.id)}
          >
            <circle className="map-hit" cx={p.x} cy={p.y} r={hit} />
            <path
              className={`pos-hut ${done ? 'pos-hut-done' : 'pos-hut-wait'}${on ? ' pos-hut-lit' : ''}`}
              d={HUT}
              transform={`translate(${p.x} ${p.y}) scale(${s})`}
            />
            <text className="pos-name-tag" x={p.x + 18 * u} y={p.y - 1 * u} style={{ fontSize: 15 * u }}>
              Pos {i + 1}
            </text>
            <text className="pos-time" x={p.x + 18 * u} y={p.y + 18 * u} style={{ fontSize: 15 * u }}>
              {cp.hour}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
