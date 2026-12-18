'use client';

import { useEffect, useRef } from 'react';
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

const postIcon = (post: Checkpoint, index: number, on: boolean, showTime: boolean) => {
  const done = Boolean(post.lastChecked);
  const time = showTime ? `<i>${done ? clock(post.lastChecked!) : 'belum'}</i>` : '';
  return L.divIcon({
    className: '',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    html: `<span class="pin-post${done ? ' is-done' : ''}${on ? ' is-on' : ''}"><b>${index + 1}</b>${time}</span>`,
  });
};

const reportIcon = (report: Report, key: string, on: boolean) =>
  L.divIcon({
    className: '',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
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
  const pick = useRef(onSelect);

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
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 19,
      subdomains: 'abcd',
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    }).addTo(m);

    const boundary = L.polygon(RT_BOUNDARY, { className: 'rt-boundary', interactive: false }).addTo(m);
    bounds.current = boundary.getBounds();
    L.tooltip({ permanent: true, direction: 'center', className: 'rt-area-label', interactive: false })
      .setLatLng([-6.21705, 106.84555])
      .setContent(`${RT_NAME}`)
      .addTo(m);

    const fit = () => m.fitBounds(boundary.getBounds(), { padding: [24, 24], animate: false });
    fit();
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    m.on('click', () => pick.current(null));

    let frame = 0;
    const refit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        m.invalidateSize({ animate: false, pan: false });
        fit();
      });
    };
    const ro = new ResizeObserver(refit);
    ro.observe(host.current);
    window.addEventListener('orientationchange', refit);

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
      checkpoints.forEach((post, index) => {
        const at = POST_AT[post.id];
        if (!at) return;
        const on = selected?.kind === 'post' && selected.id === post.id;
        L.marker(at, {
          icon: postIcon(post, index, on, showTimes),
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
  }, [checkpoints, reports, routes, selected, layers, showTimes]);

  useEffect(() => {
    const m = map.current;
    if (!m || !selected) return;
    const at =
      selected.kind === 'post'
        ? POST_AT[selected.id]
        : (() => {
            const r = reports.find((x) => x.id === selected.id);
            return r ? reportAt(r, checkpoints) : null;
          })();
    if (at && !m.getBounds().pad(-0.15).contains(at)) m.panTo(at, { animate: true });
  }, [selected, reports, checkpoints]);

  return (
    <div className="rt-map-shell">
      <div ref={host} className="rt-map" role="region" aria-label={label} />
      <button
        type="button"
        className="rt-recenter"
        onClick={() => bounds.current && map.current?.fitBounds(bounds.current, { padding: [24, 24] })}
      >
        Pusatkan {RT_NAME}
      </button>
    </div>
  );
}
