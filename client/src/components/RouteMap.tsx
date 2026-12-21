import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext';
import type { LatLng } from '../types';

export interface MapPolyline {
  id: string;
  coordinates: LatLng[];
  color: string;
  weight?: number;
  dashArray?: string;
  opacity?: number;
  label?: string;
}

export interface MapMarker {
  id: string;
  position: LatLng;
  label: string;
  sublabel?: string;
  kind?: 'origin' | 'destination' | 'interchange' | 'stop';
}

export function RouteMap({
  polylines,
  markers,
  height = 360,
  className = '',
}: {
  polylines: MapPolyline[];
  markers: MapMarker[];
  height?: number;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const { theme } = useTheme();

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [23.5, 82.0],
      zoom: 5,
      zoomControl: true,
      scrollWheelZoom: false,
    });
    mapRef.current = map;
    layerGroupRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  // Swap Carto Positron / Dark Matter basemap on theme switch
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const tileUrl =
      theme === 'dark'
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';

    tileLayerRef.current = L.tileLayer(tileUrl, {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 18,
      subdomains: 'abcd',
    }).addTo(map);
  }, [theme]);

  // Draw polylines and markers whenever inputs change
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds = L.latLngBounds([]);

    // Draw secondary/dashed polylines first so primary sits cleanly on top
    const ordered = [...polylines].sort((a, b) => (b.dashArray ? 1 : 0) - (a.dashArray ? 1 : 0));

    for (const pl of ordered) {
      if (pl.coordinates.length < 2) continue;
      const latlngs: L.LatLngExpression[] = pl.coordinates.map((c) => [c.lat, c.lng]);
      const line = L.polyline(latlngs, {
        color: pl.color,
        weight: pl.weight ?? 4,
        opacity: pl.opacity ?? 0.9,
        dashArray: pl.dashArray,
        lineCap: 'round',
        lineJoin: 'round',
      });
      if (pl.label) {
        line.bindTooltip(pl.label, { sticky: true, className: 'yatra-map-label' });
      }
      line.addTo(group);
      latlngs.forEach((pt) => bounds.extend(pt));
    }

    for (const m of markers) {
      const style =
        m.kind === 'origin'
          ? { fillColor: '#10b981', color: '#ffffff', radius: 7, weight: 2.5 }
          : m.kind === 'destination'
            ? { fillColor: '#2563eb', color: '#ffffff', radius: 7, weight: 2.5 }
            : m.kind === 'interchange'
              ? { fillColor: '#f59e0b', color: '#ffffff', radius: 8, weight: 2.5 }
              : { fillColor: '#71717a', color: '#ffffff', radius: 4.5, weight: 1.5 };

      const marker = L.circleMarker([m.position.lat, m.position.lng], {
        ...style,
        fillOpacity: 1,
      });

      marker.bindTooltip(m.sublabel ? `${m.label} · ${m.sublabel}` : m.label, {
        permanent: m.kind !== 'stop',
        direction: 'top',
        offset: [0, -8],
        className: 'yatra-map-label',
      });

      marker.addTo(group);
      bounds.extend([m.position.lat, m.position.lng]);
    }

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [44, 44], maxZoom: 12 });
    }
    setTimeout(() => map.invalidateSize(), 120);
  }, [polylines, markers]);

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] ${className}`}
      style={{ height }}
    >
      <div ref={containerRef} className="h-full w-full" />
      <div className="pointer-events-none absolute bottom-2 left-2 z-[400] rounded-md border border-[var(--border)] bg-[var(--surface)]/90 px-2 py-0.5 text-[10px] font-medium text-zinc-500 backdrop-blur-sm dark:text-zinc-400">
        Interactive OSM Map · Demo overlays
      </div>
    </div>
  );
}
