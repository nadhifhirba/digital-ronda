'use client';

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Checkpoint, Report } from '@/lib/store';
import { POST_AT, RT_BOUNDARY, RT_NAME, reportAt, reportKey, typeLabel, type LatLng } from '@/lib/rt-area';

export type MapPick = { kind: 'post' | 'report'; id: string } | null;
export type MapLayers = { posts: boolean; reports: boolean; routes: boolean };

type Props = {
  checkpoints: Checkpoint[];
  reports: Report[];
  routes: { id: string; name: string; stops: string[]; active: boolean; picked?: boolean }[];
  selected: MapPick;
  onSelect: (pick: MapPick) => void;
  label: string;
  layers?: MapLayers;
  showTimes?: boolean;
};

const ALL: MapLayers = { posts: true, reports: true, routes: true };

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

const clock = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).replace(':', '.');
};

const postIcon = (post: Checkpoint, index: number, on: boolean, showTime: boolean, flip: boolean) => {
  const done = Boolean(post.lastChecked);
  const time = showTime ? `<i>${done ? clock(post.lastChecked!) : 'belum'}</i>` : '';
  return L.divIcon({
    className: '',
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    html: `<span class="pin-post${done ? ' is-done' : ''}${on ? ' is-on' : ''}${flip ? ' is-flip' : ''}"><b>${index + 1}</b>${time}</span>`,
  });
};

const reportIcon = (report: Report, key: string, on: boolean) =>
  L.divIcon({
    className: '',
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    html: `<span class="pin-report is-${report.status}${on ? ' is-on' : ''}">${key}</span>`,
  });

export default function RtMap({
  checkpoints,
  reports,
  routes,
  selected,
  onSelect,
  label,
  layers = ALL,
  showTimes = true,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const bounds = useRef<L.LatLngBounds | null>(null);
  const fitRef = useRef<() => void>(() => {});
  const pick = useRef(onSelect);
  const [away, setAway] = useState(false);
  const [flips, setFlips] = useState('');

  useEffect(() => {
    pick.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    if (!host.current || map.current) return;
    const m = L.map(host.current, {
      scrollWheelZoom: false,
      zoomSnap: 0.25,
      attributionControl: true,
    });
    m.attributionControl.setPrefix(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      className: 'rt-tiles',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);

    const boundary = L.polygon(RT_BOUNDARY, { className: 'rt-boundary', interactive: false }).addTo(m);
    bounds.current = boundary.getBounds();
    L.tooltip({ permanent: true, direction: 'center', className: 'rt-area-label', interactive: false })
      .setLatLng([-6.21705, 106.84555])
      .setContent(`${RT_NAME}`)
      .addTo(m);

    const padding = () => {
      const box = host.current!.getBoundingClientRect();
      const below = box.top + window.scrollY + box.height - window.innerHeight;
      const hidden = below > 0 && below < box.height * 0.4 ? below : 0;
      const chips = host.current!.closest('.board-map') && window.matchMedia('(max-width: 46rem)').matches ? 56 : 0;
      return { paddingTopLeft: L.point(24, 24 + chips), paddingBottomRight: L.point(24, 24 + hidden) };
    };
    let fitting = false;
    let touched = false;
    const fit = () => {
      fitting = true;
      m.fitBounds(boundary.getBounds(), { ...padding(), animate: false });
      fitting = false;
    };
    fitRef.current = () => {
      touched = false;
      m.fitBounds(boundary.getBounds(), { ...padding(), animate: true });
    };
    fit();
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    m.on('click', () => pick.current(null));
    m.on('dragstart', () => {
      touched = true;
    });
    m.on('zoomstart', () => {
      if (!fitting) touched = true;
    });

    const inner = boundary.getBounds().pad(-0.04);
    const outside = () => !m.getBounds().contains(inner);
    m.on('moveend', () => setAway(outside()));
    const edge = () =>
      Object.entries(POST_AT)
        .filter(([, at]) => m.latLngToContainerPoint(at as LatLng).x > m.getSize().x - 96)
        .map(([id]) => id)
        .join(',');
    setFlips(edge());
    m.on('moveend zoomend resize', () => setFlips(edge()));

    let frame = 0;
    let size = { w: host.current.clientWidth, h: host.current.clientHeight };
    const refit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!host.current) return;
        const next = { w: host.current.clientWidth, h: host.current.clientHeight };
        if (next.w === size.w && next.h === size.h) return;
        size = next;
        m.invalidateSize({ animate: false, pan: false });
        touched = false;
        fit();
      });
    };
    const ro = new ResizeObserver(refit);
    ro.observe(host.current);
    window.addEventListener('orientationchange', refit);
    document.fonts?.ready.then(() => {
      if (map.current === m && !touched) fit();
    });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('orientationchange', refit);
      ro.disconnect();
      m.remove();
      map.current = null;
      layer.current = null;
    };
  }, []);

  useEffect(() => {
    const group = layer.current;
    if (!group) return;
    group.clearLayers();

    if (layers.routes) {
      routes.forEach((route) => {
        const line = route.stops.map((id) => POST_AT[id]).filter(Boolean) as LatLng[];
        if (line.length < 2) return;
        const cls = route.active ? 'rt-route is-active' : route.picked ? 'rt-route is-picked' : 'rt-route';
        L.polyline(line, { className: cls, interactive: false }).addTo(group);
      });
    }

    if (layers.reports) {
      reports.forEach((report) => {
        const at = reportAt(report, checkpoints);
        if (!at) return;
        const on = selected?.kind === 'report' && selected.id === report.id;
        const key = reportKey(report, reports);
        L.marker(at, {
          icon: reportIcon(report, key, on),
          keyboard: true,
          title: `${key}: ${typeLabel[report.type]}, ${report.location}`,
          alt: `${typeLabel[report.type]}, ${report.location}`,
          zIndexOffset: on ? 800 : report.status === 'selesai' ? 0 : 300,
        })
          .bindTooltip(`${key}. ${escape(typeLabel[report.type])}, ${escape(report.location)}`, {
            direction: 'top',
            offset: [0, -16],
            className: 'rt-tip',
          })
          .on('click', (e) => {
            L.DomEvent.stopPropagation(e);
            pick.current({ kind: 'report', id: report.id });
          })
          .addTo(group);
      });
    }

    if (layers.posts) {
      const atEdge = flips.split(',');
      checkpoints.forEach((post, index) => {
        const at = POST_AT[post.id];
        if (!at) return;
        const on = selected?.kind === 'post' && selected.id === post.id;
        const flip = atEdge.includes(post.id);
        L.marker(at, {
          icon: postIcon(post, index, on, showTimes, flip),
          keyboard: true,
          title: `Pos ${index + 1}, ${post.location}`,
          alt: `Pos ${index + 1}`,
          zIndexOffset: on ? 900 : 500,
        })
          .on('click', (e) => {
            L.DomEvent.stopPropagation(e);
            pick.current({ kind: 'post', id: post.id });
          })
          .addTo(group);
      });
    }
  }, [checkpoints, reports, routes, selected, layers, showTimes, flips]);

  const pickKind = selected?.kind;
  const pickId = selected?.id;
  const data = useRef({ reports, checkpoints });
  data.current = { reports, checkpoints };

  useEffect(() => {
    const m = map.current;
    if (!m || !pickKind || !pickId) return;
    const { reports: all, checkpoints: posts } = data.current;
    const at =
      pickKind === 'post'
        ? POST_AT[pickId]
        : (() => {
            const r = all.find((x) => x.id === pickId);
            return r ? reportAt(r, posts) : null;
          })();
    if (at && !m.getBounds().pad(-0.15).contains(at)) m.panTo(at, { animate: true });
  }, [pickKind, pickId]);

  return (
    <div className="rt-map-shell">
      <div ref={host} className="rt-map" role="region" aria-label={label} />
      <button
        type="button"
        className="rt-recenter"
        hidden={!away}
        onClick={() => fitRef.current()}
      >
        Pusatkan {RT_NAME}
      </button>
    </div>
  );
}
