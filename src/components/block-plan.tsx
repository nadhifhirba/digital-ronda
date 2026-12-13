import type { CSSProperties } from 'react';
import type { Checkpoint } from '@/lib/store';

export const POINTS: Record<string, { x: number; y: number; letter: string }> = {
  'cp-1': { x: 104, y: 120, letter: 'A' },
  'cp-2': { x: 318, y: 112, letter: 'B' },
  'cp-3': { x: 494, y: 190, letter: 'C' },
  'cp-4': { x: 116, y: 300, letter: 'D' },
  'cp-5': { x: 336, y: 508, letter: 'G' },
};

export const BLOCKS = [
  { x: 32, y: 48, w: 196, h: 140, letter: 'A' },
  { x: 264, y: 32, w: 176, h: 156, letter: 'B' },
  { x: 472, y: 32, w: 136, h: 280, letter: 'C' },
  { x: 32, y: 224, w: 196, h: 152, letter: 'D' },
  { x: 264, y: 224, w: 176, h: 152, letter: 'E' },
  { x: 32, y: 412, w: 196, h: 196, letter: 'F' },
  { x: 264, y: 412, w: 344, h: 196, letter: 'G' },
];

// The gaps between blocks are the streets; inside the beam they read as dark lanes on lamp light.
export const ROADS = [
  { x: 228, y: 0, w: 36, h: 640 },
  { x: 440, y: 0, w: 32, h: 640 },
  { x: 0, y: 188, w: 640, h: 36 },
  { x: 0, y: 376, w: 640, h: 36 },
];

const BEAM_R = 88;
const CONE_LEN = 260;
const CONE_HALF = (22 * Math.PI) / 180;

const keyed = (id: string) => ({ key: id });

type Props = {
  checkpoints: Checkpoint[];
  lit?: string;
  path?: string[];
  label: string;
};

export default function BlockPlan({ checkpoints, lit, path, label }: Props) {
  const layer = `plan-${(label || 'blok').replace(/[^a-z0-9]+/gi, '').toLowerCase()}`;
  const clip = `${layer}-clip`;
  const focus = lit ? POINTS[lit] : null;
  const stops = (path ?? []).map((id) => POINTS[id]).filter(Boolean);
  const aim = focus ? Math.atan2(320 - focus.y, 320 - focus.x) : 0;
  const cone = [0, 1, 2]
    .map((k) => {
      if (k === 0) return '0,0';
      const a = aim + (k === 1 ? -CONE_HALF : CONE_HALF);
      return `${Math.round(Math.cos(a) * CONE_LEN)},${Math.round(Math.sin(a) * CONE_LEN)}`;
    })
    .join(' ');
  const line = stops.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <svg
      className="plan"
      viewBox="0 0 640 640"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={label}
      style={
        {
          '--bx': `${focus ? focus.x : 0}px`,
          '--by': `${focus ? focus.y : 0}px`,
        } as CSSProperties
      }
    >
      <defs>
        <g id={layer}>
          {BLOCKS.map((b) => (
            <g {...keyed(b.letter)}>
              <rect
                className={focus && POINTS[lit ?? '']?.letter === b.letter ? 'plan-block plan-block-lit' : 'plan-block'}
                x={b.x}
                y={b.y}
                width={b.w}
                height={b.h}
              />
              <text className="plan-letter" x={b.x + 12} y={b.y + 32}>
                Blok {b.letter}
              </text>
            </g>
          ))}
        </g>
        <clipPath id={clip}>
          <circle cx="0" cy="0" r={BEAM_R} />
        </clipPath>
      </defs>

      <use href={`#${layer}`} className="plan-dim" />

      {focus ? (
        <g className="plan-beam">
          <polygon className="beam-cone" points={cone} />
          <g clipPath={`url(#${clip})`}>
            <circle className="beam-fill" cx="0" cy="0" r={BEAM_R} />
            {ROADS.map((r, i) => (
              <rect
                {...keyed(`road-${i}`)}
                className="beam-road"
                x={r.x}
                y={r.y}
                width={r.w}
                height={r.h}
              />
            ))}
          </g>
          <circle className="beam-ring" cx="0" cy="0" r={BEAM_R} />
        </g>
      ) : null}

      {line ? <polyline className="route-path route-path-on" points={line} /> : null}

      {checkpoints.map((cp, i) => {
        const p = POINTS[cp.id];
        if (!p) return null;
        const on = cp.id === lit;
        return (
          <g {...keyed(cp.id)}>
            <circle
              className="pos-mark"
              cx={p.x}
              cy={p.y}
              r={on ? 9 : 6}
            />
            <text className="pos-num" x={p.x + 16} y={p.y - 6}>
              {i + 1}
            </text>
            <text className="pos-time" x={p.x + 16} y={p.y + 28}>
              {cp.hour}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
