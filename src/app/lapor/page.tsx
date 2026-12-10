'use client';

import { useMemo, useRef, useState, type FormEvent } from 'react';
import { BellRing, Flame, ShieldAlert, TriangleAlert } from 'lucide-react';
import PostPicker from '@/components/post-picker';
import { useDigitalRondaStore, type ReportType } from '@/lib/store';
import { formatAgo } from '@/lib/format';

const types: { id: ReportType; label: string; icon: typeof ShieldAlert }[] = [
  { id: 'keamanan', label: 'Keamanan', icon: ShieldAlert },
  { id: 'kebakaran', label: 'Kebakaran', icon: Flame },
  { id: 'kecelakaan', label: 'Kecelakaan', icon: BellRing },
  { id: 'lainnya', label: 'Lainnya', icon: TriangleAlert },
];

const label: Record<ReportType, string> = {
  keamanan: 'Keamanan',
  kebakaran: 'Kebakaran',
  kecelakaan: 'Kecelakaan',
  lainnya: 'Lainnya',
};

const stateClass: Record<string, string> = {
  baru: 'state state-new',
  diproses: 'state state-progress',
  selesai: 'state state-closed',
};

const stateLabel: Record<string, string> = {
  baru: 'Baru',
  diproses: 'Diproses',
  selesai: 'Selesai',
};

export default function LaporPage() {
  const reports = useDigitalRondaStore((state) => state.reports);
  const submitReport = useDigitalRondaStore((state) => state.submitReport);

  const [type, setType] = useState<ReportType>('keamanan');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState('');

  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const locationRef = useRef<HTMLInputElement>(null);

  const latest = useMemo(
    () =>
      [...reports]
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, 3),
    [reports],
  );

  const text = description.trim();
  const place = location.trim();
  const photo = photoUrl.trim();
  const errors = {
    deskripsi: !text
      ? 'Deskripsi kejadian wajib diisi.'
      : text.length < 10
        ? `Terlalu singkat, tambah ${10 - text.length} huruf lagi.`
        : text.length > 280
          ? `Terlalu panjang, kurangi ${text.length - 280} huruf.`
          : '',
    lokasi: !place ? 'Lokasi wajib diisi.' : place.length > 80 ? 'Lokasi maksimal 80 huruf.' : '',
    foto: photo && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(photo) ? 'Tautan harus diawali https:// dan berupa alamat lengkap.' : '',
  };
  const firstError = errors.deskripsi || errors.lokasi || errors.foto;
  const show = (field: keyof typeof errors, value: string) => (touched[field] || value.length > 0 ? errors[field] : '');
  const touch = (field: string) => setTouched((current) => ({ ...current, [field]: true }));

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (firstError) {
      setTouched({ deskripsi: true, lokasi: true, foto: true });
      if (errors.deskripsi) descriptionRef.current?.focus();
      else if (errors.lokasi) locationRef.current?.focus();
      return;
    }

    submitReport({
      type,
      description: text,
      location: place,
      reportedBy: 'Warga Digital',
      photoUrl: photo || undefined,
    });

    setDescription('');
    setLocation('');
    setPhotoUrl('');
    setTouched({});
    setNotice('Laporan masuk ke feed warga di halaman ini.');
    window.setTimeout(() => setNotice(''), 5000);
  };

  return (
    <div className="wrap">
      <section className="page-head">
        <h1>Laporkan kejadian</h1>
        <p className="lede">
          Tulis kejadian dan lokasi; laporan tercatat dengan jamnya.
        </p>
      </section>

      <div className="report-grid">
        <form className="panel form" onSubmit={handleSubmit}>
          <div className="field">
            <span className="field-label" id="tipe-label">
              Jenis kejadian
            </span>
            <div className="choices" role="group" aria-labelledby="tipe-label">
              {types.map((option) => {
                const Icon = option.icon;
                return (
                  <button
                    key={option.id}
                    type="button"
                    className="choice"
                    aria-pressed={type === option.id}
                    onClick={() => setType(option.id)}
                  >
                    <Icon size={16} aria-hidden="true" />
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="field">
            <span className="field-label">Deskripsi kejadian</span>
            <textarea
              ref={descriptionRef}
              className="textarea"
              name="deskripsi"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              onBlur={() => touch('deskripsi')}
              aria-invalid={Boolean(show('deskripsi', description))}
              aria-describedby="deskripsi-hint"
              placeholder="Contoh: dua orang membuka pagar kosong di Blok C sekitar pukul 01.30."
            />
            {show('deskripsi', description) ? (
              <span className="field-error" id="deskripsi-hint" role="alert">
                {show('deskripsi', description)}
              </span>
            ) : (
              <span className="field-hint" id="deskripsi-hint">
                Sebutkan apa yang terjadi dan kapan. Satu atau dua kalimat cukup.
              </span>
            )}
          </label>

          <label className="field">
            <span className="field-label">Lokasi</span>
            <input
              ref={locationRef}
              className="input"
              name="lokasi"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              onBlur={() => touch('lokasi')}
              aria-invalid={Boolean(show('lokasi', location))}
              aria-describedby="lokasi-hint"
              placeholder="Blok C, dekat Pos 3"
            />
            {show('lokasi', location) ? (
              <span className="field-error" id="lokasi-hint" role="alert">
                {show('lokasi', location)}
              </span>
            ) : (
              <span className="field-hint" id="lokasi-hint">
                Nama blok, nomor rumah, atau pos terdekat.
              </span>
            )}
          </label>

          <label className="field">
            <span className="field-label">Tautan foto, bila ada</span>
            <input
              className="input"
              name="foto"
              type="url"
              inputMode="url"
              placeholder="https://contoh.id/foto.jpg"
              value={photoUrl}
              onChange={(event) => setPhotoUrl(event.target.value)}
              onBlur={() => touch('foto')}
              aria-invalid={Boolean(show('foto', photoUrl))}
            />
            {show('foto', photoUrl) ? (
              <span className="field-error" role="alert">
                {show('foto', photoUrl)}
              </span>
            ) : (
              <span className="field-hint">Kosongkan bila keadaan tidak aman untuk memotret.</span>
            )}
          </label>

          <div className="form-foot">
            <button type="submit" className="btn btn-primary" disabled={Boolean(firstError)}>
              Kirim laporan
            </button>
            <span className="form-reason">
              {firstError
                ? `Belum bisa dikirim: ${firstError.charAt(0).toLowerCase()}${firstError.slice(1)}`
                : 'Masuk ke feed di halaman ini, belum terkirim ke pos.'}
            </span>
          </div>

          {notice ? (
            <p className="notice" role="status">
              {notice}
            </p>
          ) : null}
        </form>

        <section>
          <PostPicker
            label="Peta blok RW 08, pilih pos terdekat dari kejadian"
            hint="Pilih pos terdekat; kolom lokasi terisi otomatis."
            onPick={(post) => setLocation(`${post.location}, dekat ${post.name}`)}
          />
          <div className="section-head">
            <h2>Tiga laporan terakhir</h2>
            <span className="note">dari {reports.length} laporan tercatat</span>
          </div>
          <ol className="feed">
            {latest.map((report) => (
              <li key={report.id} className="feed-row">
                <span className="feed-time" suppressHydrationWarning>{formatAgo(report.timestamp)}</span>
                <div>
                  <p className="feed-title">{report.description}</p>
                  <p className="feed-sub">
                    {label[report.type]}, {report.location}, oleh {report.reportedBy}
                  </p>
                </div>
                <span className={`feed-state ${stateClass[report.status]}`}>
                  {stateLabel[report.status]}
                </span>
              </li>
            ))}
          </ol>
          <p className="note" style={{ marginTop: 'var(--space-md)' }}>
            Laporan yang masuk langsung terlihat di feed komunitas dan di dasbor pos.
          </p>
        </section>
      </div>
    </div>
  );
}
