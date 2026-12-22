import { formatClock } from '@/lib/format';
import { jadwalJaga, members, onShift, overdueMinutes, routeOf, shiftState, type Checkpoint, type Patrol, type Report } from '@/lib/store';

const HOUR = 60 * 60 * 1000;
const WIB = 7 * HOUR;

const dayLabel = new Intl.DateTimeFormat('id-ID', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'Asia/Jakarta',
});
const dayShort = new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric', timeZone: 'Asia/Jakarta' });

const clean = (text: string) => text.replace(/,/g, '').replace(/\.$/, '');

const shiftStart = (at: number) => {
  const local = at + WIB;
  const dayStart = Math.floor(local / (24 * HOUR)) * 24 * HOUR - WIB;
  const tonight = dayStart + 23 * HOUR;
  return tonight <= at ? tonight : tonight - 24 * HOUR;
};

const clockOf = (hhmm: string) => {
  const [h, m] = hhmm.split(/[.:]/).map(Number);
  const minutes = h * 60 + m;
  return minutes < 12 * 60 ? minutes + 24 * 60 : minutes;
};

const reguSlots = (officer: string) => {
  const names = officer.split(/\s*(?:&|,|\bdan\b)\s*/i).filter(Boolean);
  const slots = new Set<number>();
  names.forEach((name) => {
    const member = members.find((m) => m.name.split(' ')[0].toLowerCase() === name.split(' ')[0].toLowerCase());
    if (member?.slot) slots.add(member.slot);
  });
  return [...slots].sort((a, b) => a - b);
};

const reguOf = (officer: string) => {
  const names = officer.split(/\s*(?:&|,|\bdan\b)\s*/i).filter(Boolean);
  const slots = new Set<number>();
  let standby = false;
  names.forEach((name) => {
    const member = members.find((m) => m.name.split(' ')[0].toLowerCase() === name.split(' ')[0].toLowerCase());
    if (member?.slot) slots.add(member.slot);
    else if (member) standby = true;
  });
  const nums = [...slots].sort((a, b) => a - b);
  const parts = [nums.length ? `Regu ${nums.join(nums.length > 2 ? ', ' : ' dan ')}` : '', standby ? 'siaga' : ''].filter(Boolean);
  return parts.length ? parts.join(' dan ') : '';
};

const routeLabel = (patrol: Patrol) => {
  const name = routeOf(patrol)?.name ?? patrol.route;
  const regu = reguOf(patrol.officer);
  return regu ? `${name}, ${regu}` : name;
};

export const nightOf = (at: number) => clean(dayShort.format(shiftStart(at)));

export const passedBy = (checkpoint: Checkpoint, patrols: Patrol[], at: number) => {
  const since = shiftStart(at);
  const walked = patrols
    .filter((p) => p.status === 'selesai' && new Date(p.startTime).getTime() >= since)
    .filter((p) => routeOf(p)?.stops.includes(checkpoint.id))
    .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
  return walked[0] ? formatClock(walked[0].startTime) : null;
};

export const lastNightRegu = (routeName: string, planned: string, patrols: Patrol[], at: number) => {
  const since = shiftStart(at);
  const walked = patrols.find(
    (p) => p.route.startsWith(routeName) && new Date(p.startTime).getTime() >= since && onShift(new Date(p.startTime).getTime()),
  );
  if (!walked) return null;
  const slots = reguSlots(walked.officer);
  if (!slots.length || `Regu ${slots.join(' dan ')}` === planned) return null;
  return `Regu ${slots.join(' dan ')}`;
};

export type Mutasi = { title: string; lines: { label: string; text: string; items?: string[]; tone?: 'warn' }[]; stamp: string };

export function buildMutasi(
  { checkpoints, patrols, reports }: { checkpoints: Checkpoint[]; patrols: Patrol[]; reports: Report[] },
  at: number,
): Mutasi {
  const shift = shiftState(at);
  const since = shiftStart(at);
  const sinceShift = patrols.filter((p) => new Date(p.startTime).getTime() >= since);
  const nightPatrols = sinceShift.filter((p) => onShift(new Date(p.startTime).getTime()));
  const offPatrols = sinceShift.filter((p) => !nightPatrols.includes(p));
  const lines: Mutasi['lines'] = [];

  const title =
    shift.kind === 'jaga'
      ? `Mutasi jaga RW 08, ${clean(dayLabel.format(at))}, ${shift.slot.label} (${shift.slot.from} sampai ${shift.slot.to})`
      : `Rekap ronda RW 08, malam ${clean(dayShort.format(since))} ke ${clean(dayLabel.format(at))}`;

  const checked = checkpoints.filter((c) => c.lastChecked && new Date(c.lastChecked).getTime() >= since - 2 * HOUR);
  const waiting = checkpoints.filter((c) => !checked.includes(c));
  lines.push({
    label: 'Pos',
    text:
      `${checked.length} dari ${checkpoints.length} sudah dicek` +
      (checked.length ? `: ${checked.map((c) => `${c.name} (${c.checkedBy}, ${formatClock(c.lastChecked!)})`).join(', ')}` : '') +
      '.',
  });
  if (waiting.length) {
    lines.push({
      label: 'Belum',
      text: `${waiting
        .map((c) => {
          const passed = passedBy(c, patrols, at);
          return passed
            ? `${c.name} (dilewati patroli ${passed}, cek pos jadwal ${c.hour}, giliran ${c.checkedBy})`
            : `${c.name} (giliran ${c.checkedBy}, jadwal ${c.hour})`;
        })
        .join('; ')}.`,
      tone: shift.kind === 'siang' ? 'warn' : undefined,
    });
  }

  const running = nightPatrols.filter((p) => p.status === 'aktif');
  const finished = nightPatrols.filter((p) => p.status === 'selesai');
  if (running.length) {
    lines.push({
      label: 'Patroli',
      text: `${running
        .map((p) => {
          const late = overdueMinutes(p, at);
          return `${routeLabel(p)}, oleh ${p.officer} sejak ${formatClock(p.startTime)}${late > 0 ? `, lewat ${late} menit dari jadwal` : ''}`;
        })
        .join('; ')}.`,
      tone: running.some((p) => overdueMinutes(p, at) > 0) ? 'warn' : undefined,
    });
  }
  lines.push({
    label: running.length ? 'Selesai' : 'Patroli',
    text: finished.length
      ? `${finished.map((p) => `${routeLabel(p)} (${p.officer}, ${formatClock(p.startTime)})`).join('; ')}.`
      : running.length
        ? 'Belum ada rute yang selesai.'
        : 'Belum ada patroli tercatat sejak pukul 23.00.',
  });

  if (offPatrols.length) {
    lines.push({
      label: 'Luar jam',
      text: `${offPatrols
        .map((p) => `${routeLabel(p)} (${p.officer}, ${formatClock(p.startTime)})`)
        .join('; ')}, tidak dihitung sebagai ronda.`,
    });
  }

  const firstName = (name: string) => name.split(' ')[0];
  const mentions = (text: string, name: string) => new RegExp(`\\b${name}\\b`, 'i').test(text);
  const slotOf = (id: number | null) => jadwalJaga.putaran.find((p) => p.id === id);
  const crew = members.map((member) => {
        const name = firstName(member.name);
        const slot = slotOf(member.slot);
        const parts = [
          ...checked.filter((c) => c.checkedBy === name).map((c) => `cek ${c.name} ${formatClock(c.lastChecked!)}`),
          ...waiting.filter((c) => c.checkedBy === name).map((c) => `${c.name} belum dicek`),
          ...nightPatrols
            .filter((p) => mentions(p.officer, name))
            .map((p) => `${routeOf(p)?.name ?? 'patroli'} ${p.status === 'aktif' ? 'berjalan' : 'selesai'}`),
        ];
        if (!parts.length) {
          const later = shift.kind === 'jaga' && slot && clockOf(slot.from) > clockOf(shift.slot.from);
          if (shift.kind === 'jaga' && slot?.id === shift.slot.id) parts.push('sedang jaga, belum ada catatan');
          else if (later) parts.push(`giliran ${slot.from}`);
          else parts.push(slot ? 'tidak ada catatan' : 'siaga, tidak ada catatan');
        }
        return `${name} (${slot ? slot.regu : 'siaga'}): ${parts.join(', ')}`;
      });
  lines.push({
    label: 'Regu',
    text: `${crew.join('; ')}.`,
    items: crew,
    tone: shift.kind === 'siang' && members.some((m) => !hasActivity(m.name)) ? 'warn' : undefined,
  });

  function hasActivity(full: string) {
    const name = firstName(full);
    return checked.some((c) => c.checkedBy === name) || nightPatrols.some((p) => mentions(p.officer, name));
  }

  const fresh = reports.filter((r) => r.status === 'baru');
  const panic = reports.filter((r) => r.id.startsWith('panic') && new Date(r.timestamp).getTime() >= since);
  if (panic.length) {
    lines.push({
      label: 'Darurat',
      text: `Tombol darurat ditekan ${panic.length} kali, terakhir ${formatClock(panic[0].timestamp)} di ${panic[0].location}.`,
      tone: 'warn',
    });
  }
  lines.push({
    label: 'Laporan',
    text: fresh.length
      ? `${fresh.length} belum ditangani: ${fresh
          .slice(0, 3)
          .map((r) => `${r.location} (${formatClock(r.timestamp)})`)
          .join(', ')}${fresh.length > 3 ? `, dan ${fresh.length - 3} lagi` : ''}.`
      : 'Tidak ada laporan yang menunggu.',
    tone: fresh.length ? 'warn' : undefined,
  });

  lines.push({
    label: 'Serah',
    text:
      shift.kind === 'jaga'
        ? shift.next
          ? `Diserahkan ke ${shift.next.regu}, mulai ${shift.next.from} WIB.`
          : `Putaran terakhir, pos ditutup ${jadwalJaga.to} WIB.`
        : `Ronda berikutnya dibuka ${shift.first.regu}, pukul ${shift.first.from} WIB.`,
  });

  return { title, lines, stamp: `Dicatat ${formatClock(new Date(at).toISOString())} WIB` };
}

export const mutasiText = (m: Mutasi) =>
  [`*${m.title}*`, ...m.lines.map((l) => (l.items ? [`${l.label}:`, ...l.items.map((item) => `- ${item}`)].join('\n') : `${l.label}: ${l.text}`)), m.stamp].join('\n');
