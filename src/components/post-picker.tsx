'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useDigitalRondaStore, type Checkpoint } from '@/lib/store';
import type { MapPick } from '@/components/rt-map';

const RtMap = dynamic(() => import('@/components/rt-map'), {
  ssr: false,
  loading: () => <div className="rt-map-shell rt-map-wait" aria-hidden="true" />,
});

type Props = {
  label: string;
  hint: string;
  initial?: string;
  withReports?: boolean;
  onPick?: (post: Checkpoint) => void;
};

const NO_ROUTES: { id: string; name: string; stops: string[]; active: boolean }[] = [];

export default function PostPicker({ label, hint, initial = 'cp-3', withReports = false, onPick }: Props) {
  const checkpoints = useDigitalRondaStore((state) => state.checkpoints);
  const reports = useDigitalRondaStore((state) => state.reports);
  const [lit, setLit] = useState(initial);
  const post = checkpoints.find((c) => c.id === lit) ?? checkpoints[0];
  const index = checkpoints.indexOf(post) + 1;

  useEffect(() => setLit(initial), [initial]);

  const choose = (cp: Checkpoint) => {
    setLit(cp.id);
    onPick?.(cp);
  };

  return (
    <div className="plan-pick">
      <RtMap
        checkpoints={checkpoints}
        reports={withReports ? reports : []}
        routes={NO_ROUTES}
        selected={{ kind: 'post', id: lit }}
        onSelect={(pick: MapPick) => {
          if (pick?.kind !== 'post') return;
          const cp = checkpoints.find((c) => c.id === pick.id);
          if (cp) choose(cp);
        }}
        layers={{ posts: true, reports: withReports, routes: false }}
        label={label}
      />
      <p className="readout" aria-live="polite">
        <span className="badge badge-post is-on">{index}</span>
        <span>
          <strong>{post.location}</strong>
          {', '}jadwal {post.hour}, {post.lastChecked ? `dicek ${post.checkedBy}` : `belum dicek, giliran ${post.checkedBy}`}
        </span>
      </p>
      <div className="pos-rail" role="group" aria-label="Pilih pos ronda">
        {checkpoints.map((cp, i) => (
          <button key={cp.id} type="button" className="pos-chip" aria-pressed={lit === cp.id} onClick={() => choose(cp)}>
            <span className="pos-idx">Pos {i + 1}</span>
            <span className="pos-hour">{cp.hour}</span>
          </button>
        ))}
      </div>
      <p className="note">{hint}</p>
    </div>
  );
}
