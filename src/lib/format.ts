export const dateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Jakarta',
});

export const timeFormatter = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Jakarta',
});

export const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
});

const NB = '\u00a0';

export const formatRelativeTime = (iso: string) => {
  const diffMinutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));

  if (diffMinutes < 1) return 'baru saja';
  if (diffMinutes < 60) return `${diffMinutes}${NB}menit${NB}lalu`;

  const hours = Math.floor(diffMinutes / 60);
  if (hours < 24) return `${hours}${NB}jam${NB}lalu`;

  const days = Math.floor(hours / 24);
  return `${days}${NB}hari${NB}lalu`;
};

export const formatAgo = formatRelativeTime;

export const formatClock = (iso: string) => timeFormatter.format(new Date(iso)).replace(':', '.');
