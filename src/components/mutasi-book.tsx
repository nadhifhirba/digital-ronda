'use client';

import { useState } from 'react';
import { Copy, Send } from 'lucide-react';
import { buildMutasi, mutasiText } from '@/lib/mutasi';
import { useDigitalRondaStore } from '@/lib/store';

export default function MutasiBook({ now }: { now: number }) {
  const checkpoints = useDigitalRondaStore((state) => state.checkpoints);
  const patrols = useDigitalRondaStore((state) => state.patrols);
  const reports = useDigitalRondaStore((state) => state.reports);
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null);

  const entry = buildMutasi({ checkpoints, patrols, reports }, now);
  const text = mutasiText(entry);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied('ok');
    } catch {
      setCopied('fail');
    }
  };

  return (
    <article className="mutasi" aria-labelledby="mutasi-title">
      <header className="mutasi-head">
        <p className="mutasi-kicker">Buku mutasi</p>
        <h3 id="mutasi-title" className="mutasi-title">
          {entry.title}
        </h3>
      </header>
      <dl className="mutasi-lines">
        {entry.lines.map((line) => (
          <div key={line.label} className="mutasi-line" data-tone={line.tone}>
            <dt>{line.label}</dt>
            <dd>
              {line.items ? (
                <ul className="mutasi-items">
                  {line.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : (
                line.text
              )}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mutasi-stamp">{entry.stamp}</p>
      <div className="mutasi-actions">
        <button type="button" className="btn btn-outline" onClick={copy}>
          <Copy size={18} aria-hidden="true" />
          Salin untuk grup
        </button>
        <a
          className="btn btn-outline"
          href={`https://wa.me/?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Send size={18} aria-hidden="true" />
          Kirim ke WhatsApp
        </a>
        <p className="mutasi-status" role="status">
          {copied === 'ok'
            ? 'Tersalin. Tempel di grup RW atau grup regu berikutnya.'
            : copied === 'fail'
              ? 'Peramban menolak menyalin. Pakai tombol WhatsApp atau tekan lama teksnya.'
              : ''}
        </p>
      </div>
    </article>
  );
}
