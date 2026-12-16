'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Checkpoint, Report } from '@/lib/store';
import { POST_AT, RT_BOUNDARY, RT_NAME, reportAt, typeLabel, type LatLng } from '@/lib/rt-area';

type Props = {
  checkpoints: Checkpoint[];
  reports: Report[];
  routes: { name: string; stops: string[]; active: boolean }[];
  selected: string;
  onSelect: (id: string) => void;
  label: string;
};

const HOUSE = 'M12 2 L22 11 V22 H2 V11 Z';

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

const postIcon = (post: Checkpoint, index: number, selected: boolean) =>
  L.divIcon({
    className: '',
    iconSize: [36, 36],
    iconAnchor: [18, 30],
    html: `<span class="rt-post${post.lastChecked ? ' rt-post-done' : ''}${selected ? ' rt-post-on' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HOUSE}"/></svg><b>${index + 1}</b></span>`,
  });

export default function RtMap({ checkpoints, reports, routes, selected, onSelect, label }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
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
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);

    const boundary = L.polygon(RT_BOUNDARY, { className: 'rt-boundary', interactive: false }).addTo(m);
    L.tooltip({ permanent: true, direction: 'center', className: 'rt-area-label', interactive: false })
      .setLatLng([-6.21705, 106.84555])
      .setContent(`${RT_NAME}`)
      .addTo(m);

    const fit = () => m.fitBounds(boundary.getBounds(), { padding: [28, 28], animate: false });
    fit();
    layer.current = L.layerGroup().addTo(m);
    map.current = m;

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
    window.addEventListener('resize', refit);
    window.addEventListener('orientationchange', refit);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', refit);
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

    routes.forEach((route) => {
      const line = route.stops.map((id) => POST_AT[id]).filter(Boolean) as LatLng[];
      if (line.length > 1) {
        L.polyline(line, {
          className: route.active ? 'rt-route' : 'rt-route rt-route-plan',
          interactive: false,
        }).addTo(group);
      }
    });

    reports.forEach((report) => {
      const at = reportAt(report, checkpoints);
      if (!at) return;
      const open = report.status !== 'selesai';
      L.circleMarker(at, {
        radius: open ? 9 : 7,
        className: `rt-report rt-report-${report.type}${open ? '' : ' rt-report-closed'}`,
      })
        .bindTooltip(`${escape(typeLabel[report.type])}, ${escape(report.location)}`, {
          direction: 'top',
          offset: [0, -8],
          className: 'rt-tip',
        })
        .addTo(group);
    });

    checkpoints.forEach((post, index) => {
      const at = POST_AT[post.id];
      if (!at) return;
      L.marker(at, {
        icon: postIcon(post, index, post.id === selected),
        keyboard: true,
        title: `${post.name}, ${post.location}`,
        alt: post.name,
        riseOnHover: true,
        zIndexOffset: post.id === selected ? 500 : 0,
      })
        .on('click', () => pick.current(post.id))
        .addTo(group);
    });
  }, [checkpoints, reports, routes, selected]);

  return <div ref={host} className="rt-map" role="region" aria-label={label} />;
}
