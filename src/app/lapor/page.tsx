'use client';

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { BellRing, Camera, Ellipsis, Flame, ShieldAlert } from 'lucide-react';
import PostPicker from '@/components/post-picker';
import ReportFeed from '@/components/report-feed';
import { newestFirst, useDigitalRondaStore, type Checkpoint, type ReportType } from '@/lib/store';

const placeOf = (post: Checkpoint) => `${post.location}, dekat ${post.name}`;

const types: { id: ReportType; label: string; icon: typeof ShieldAlert }[] = [
  { id: 'keamanan', label: 'Keamanan', icon: ShieldAlert },
  { id: 'kebakaran', label: 'Kebakaran', icon: Flame },
  { id: 'kecelakaan', label: 'Kecelakaan', icon: BellRing },
  { id: 'lainnya', label: 'Lainnya', icon: Ellipsis },
];

const MAX_PHOTO = 8 * 1024 * 1024;

export default function LaporPage() {
  const reports = useDigitalRondaStore((state) => state.reports);
  const submitReport = useDigitalRondaStore((state) => state.submitReport);
  const checkpoints = useDigitalRondaStore((state) => state.checkpoints);
  const [postId, setPostId] = useState('cp-3');
  const postOf = (id: string) => checkpoints.find((c) => c.id === id) ?? checkpoints[0];

  const [type, setType] = useState<ReportType | null>(null);
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState(() => placeOf(postOf('cp-3')));
  const [photoUrl, setPhotoUrl] = useState('');
  const [photoFile, setPhotoFile] = useState<{ name: string; url: string } | null>(null);
  const [photoFileError, setPhotoFileError] = useState('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState('');

  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const pos = new URLSearchParams(window.location.search).get('pos');
    const cp = checkpoints.find((c) => c.id === pos);
    if (!cp) return;
    setPostId(cp.id);
    setLocation(placeOf(cp));
  }, []);
  const locationRef = useRef<HTMLInputElement>(null);

  const latest = useMemo(() => newestFirst(reports).slice(0, 3), [reports]);

  const text = description.trim();
  const place = location.trim();
  const photo = photoUrl.trim();
  const errors = {
    jenis: type ? '' : 'Pilih jenis kejadian.',
    deskripsi: !text
      ? 'Deskripsi kejadian wajib diisi.'
      : text.length < 10
        ? `Terlalu singkat, tambah ${10 - text.length} huruf lagi.`
        : text.length > 280
          ? `Terlalu panjang, kurangi ${text.length - 280} huruf.`
          : '',
    lokasi: !place ? 'Lokasi wajib diisi.' : place.length > 80 ? 'Lokasi maksimal 80 huruf.' : '',
    foto:
      photoFileError ||
      (photo && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(photo)
        ? 'Tautan harus diawali https:// dan berupa alamat lengkap.'
        : ''),
  };
  const firstError = errors.jenis || errors.deskripsi || errors.lokasi || errors.foto;
  const fieldNames = { jenis: 'jenis kejadian', deskripsi: 'deskripsi', lokasi: 'lokasi', foto: 'tautan foto' };
  const pending = (Object.keys(fieldNames) as (keyof typeof fieldNames)[])
    .filter((field) => errors[field])
    .map((field) => fieldNames[field]);
  const pendingText =
    pending.length > 1
      ? `${pending.slice(0, -1).join(', ')}${pending.length > 2 ? ',' : ''} dan ${pending[pending.length - 1]}`
      : pending[0];
  const show = (field: keyof typeof errors, value: string) => (touched[field] || value.length > 0 ? errors[field] : '');
  const touch = (field: string) => setTouched((current) => ({ ...current, [field]: true }));
  const attempted = Object.values(touched).some(Boolean);

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoFileError('File harus berupa gambar.');
      return;
    }
    if (file.size > MAX_PHOTO) {
      setPhotoFileError('Ukuran foto maksimal 8 MB.');
      return;
    }
    setPhotoFileError('');
    setPhotoFile({ name: file.name, url: URL.createObjectURL(file) });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (firstError) {
      setTouched({ jenis: true, deskripsi: true, lokasi: true, foto: true });
      if (errors.deskripsi) descriptionRef.current?.focus();
      else if (errors.lokasi) locationRef.current?.focus();
      return;
    }

    submitReport({
      type: type as ReportType,
      description: text,
      location: place,
      reportedBy: 'Warga Digital',
      photoUrl: photoFile?.url ?? (photo || undefined),
    });

    setType(null);
    setDescription('');
    setLocation(placeOf(postOf(postId)));
    setPhotoUrl('');
    setPhotoFile(null);
    setTouched({});
    setNotice('Laporan masuk ke feed warga di halaman ini.');
    window.setTimeout(() => setNotice(''), 5000);
  };

  return (
    <div className="wrap">
      <section className="page-head">
        <h1>Laporkan kejadian</h1>
        <p className="lede">Tulis kejadian dan lokasi, laporan tercatat dengan jamnya.</p>
      </section>

      <div className="report-grid">
        <form className="panel form" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <span className="field-label" id="tipe-label">
              Jenis kejadian <span className="req">wajib</span>
              <span className="field-pick">Pilih satu</span>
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
                    onClick={() => {
                      setType(option.id);
                      touch('jenis');
                    }}
                  >
                    <Icon size={18} aria-hidden="true" />
                    {option.label}
                  </button>
                );
              })}
            </div>
            {show('jenis', type ?? '') ? (
              <span className="field-error" role="alert">
                {show('jenis', type ?? '')}
              </span>
            ) : null}
          </div>

          <label className="field">
            <span className="field-label">
              Deskripsi kejadian <span className="req">wajib</span>
            </span>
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

          <div className="field">
            <label className="field-label" htmlFor="lokasi">
              Lokasi <span className="req">wajib</span>
            </label>
            <input
              id="lokasi"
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
                Terisi dari pos yang dipilih di peta. Ubah bila ada nomor rumah yang lebih tepat.
              </span>
            )}
            <PostPicker
              label="Peta RT 04 RW 08, pilih pos terdekat dari kejadian"
              hint="Memilih pos di peta atau di deretan pos mengisi kolom lokasi. Huruf di peta adalah laporan yang sudah masuk."
              initial={postId}
              withReports
              onPick={(post) => {
                setPostId(post.id);
                setLocation(placeOf(post));
              }}
            />
          </div>

          <div className="field">
            <span className="field-label">Foto, bila ada</span>
            <div className="upload">
              <label className="btn btn-outline upload-btn">
                <Camera size={18} aria-hidden="true" />
                {photoFile ? 'Ganti foto' : 'Ambil atau pilih foto'}
                <input type="file" accept="image/*" capture="environment" className="upload-input" onChange={onFile} />
              </label>
              {photoFile ? <span className="upload-name">{photoFile.name}</span> : null}
            </div>
            <label className="field-label field-label-sub" htmlFor="foto">
              Atau tempel tautan foto
            </label>
            <input
              id="foto"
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
              <span className="field-hint">Lewati bila keadaan tidak aman untuk memotret.</span>
            )}
          </div>

          <div className="form-foot">
            <button type="submit" className="btn btn-primary" disabled={Boolean(firstError)}>
              Kirim laporan
            </button>
            <span className={attempted && firstError ? 'form-reason form-reason-bad' : 'form-reason'}>
              {firstError
                ? `Belum bisa dikirim. Lengkapi ${pendingText}.`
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
          <div className="section-head">
            <h2>Tiga laporan terakhir</h2>
            <span className="note">dari {reports.length} laporan tercatat</span>
          </div>
          <ReportFeed reports={latest} grouped={false} />
          <p className="note" style={{ marginTop: 'var(--space-md)' }}>
            Laporan yang masuk langsung terlihat di feed komunitas dan di peta beranda.
          </p>
        </section>
      </div>
    </div>
  );
}
