'use client';

import { useState } from 'react';
import BlockPlan from '@/components/block-plan';
import { useDigitalRondaStore, type Checkpoint } from '@/lib/store';

type Props = {
  label: string;
  hint: string;
  onPick?: (post: Checkpoint) => void;
};

export default function PostPicker({ label, hint, onPick }: Props) {
  const checkpoints = useDigitalRondaStore((state) => state.checkpoints);
  const [lit, setLit] = useState('cp-3');
  const post = checkpoints.find((c) => c.id === lit) ?? checkpoints[0];

  return (
    <div className="plan-pick">
      <div className="plan-frame">
        <BlockPlan checkpoints={checkpoints} lit={lit} label={label} />
      </div>
      <p className="readout" aria-live="polite">
        <strong>{post.name}</strong>
        <span>
          {post.location}, jadwal {post.hour},{' '}
          {post.lastChecked ? `dicek ${post.checkedBy}` : `belum dicek, giliran ${post.checkedBy}`}
        </span>
      </p>
      <div className="plan-rail" role="group" aria-label="Pilih pos ronda">
        {checkpoints.map((cp, i) => (
          <button
            key={cp.id}
            type="button"
            className="pos-row"
            aria-pressed={lit === cp.id}
            onClick={() => {
              setLit(cp.id);
              onPick?.(cp);
            }}
          >
            <span className="pos-idx">{i + 1}</span>
            <span className="pos-name">{cp.name}</span>
            <span className="pos-hour">{cp.hour}</span>
          </button>
        ))}
      </div>
      <p className="note">{hint}</p>
    </div>
  );
}
