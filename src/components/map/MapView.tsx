import { useEffect, useRef, useState } from 'react';
import type {
  GeoJSONSource,
  Map as MlMap,
  Marker as MlMarker,
} from 'maplibre-gl';
import type { LatLng } from '@/lib/geo/geoMath';
import { pointAlongPath } from '@/lib/geo/geoMath';
import { cn } from '@/utils/cn';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';

export type MarkerKind =
  | 'self'
  | 'victim'
  | 'ambulance'
  | 'police'
  | 'volunteer'
  | 'family'
  | 'hospital'
  | 'fire'
  | 'station'
  | 'puck';

export interface MapMarker {
  readonly id: string;
  readonly position: LatLng;
  readonly kind: MarkerKind;
  readonly heading?: number;
  readonly label?: string;
  readonly dim?: boolean;
  /** Highlighted (selected) marker — larger, with label. */
  readonly selected?: boolean;
}

export interface MapRoute {
  readonly id: string;
  readonly path: readonly LatLng[];
  readonly color: string;
  /** 0..1 — travelled part is drawn faded. */
  readonly progress?: number;
}

interface MapViewProps {
  readonly center: LatLng;
  readonly zoom?: number;
  readonly theme: 'light' | 'dark';
  readonly markers?: readonly MapMarker[];
  readonly routes?: readonly MapRoute[];
  /** Fit the camera to these points (re-fits when the key changes). */
  readonly fit?: { readonly key: string; readonly points: readonly LatLng[] };
  readonly padding?: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
  readonly className?: string;
  readonly onMarkerClick?: (id: string) => void;
  readonly pitch?: number;
  /** Extruded 3D buildings + tilted camera (emergency mode). */
  readonly cinematic?: boolean;
  /** Gentle 3D tilt with extruded buildings (calm mode). */
  readonly tilt?: number;
}

const STYLE_URL = {
  light: 'https://tiles.openfreemap.org/styles/positron',
  dark: 'https://tiles.openfreemap.org/styles/dark',
} as const;

const ICONS: Record<MarkerKind, string> = {
  puck: '',
  self: '',
  victim: '',
  ambulance:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 10H6"/><path d="M8 8v4"/><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.28a1 1 0 0 0-.684-.948l-1.923-.641a1 1 0 0 1-.578-.502l-1.539-3.076A1 1 0 0 0 16.382 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>',
  police:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>',
  volunteer:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
  family:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  hospital:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 6v12M6 12h12"/></svg>',
  fire: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>',
  station:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>',
};

const MARKER_COLOR: Record<MarkerKind, string> = {
  puck: '#0066ff',
  self: '#ef3b2d',
  victim: '#ef3b2d',
  ambulance: '#fcc32c',
  police: '#fcc32c',
  volunteer: '#fcc32c',
  family: '#fcc32c',
  hospital: '#2c2f3a',
  fire: '#2c2f3a',
  station: '#2c2f3a',
};

function buildMarkerElement(
  m: MapMarker,
  onClick?: (id: string) => void
): HTMLElement {
  const el = document.createElement('div');
  el.className = 'saathi-marker';
  // MapLibre positions markers absolutely via its own class — never override `position` here.
  el.style.cssText = 'display:grid;place-items:center;width:max-content;';
  if (m.kind === 'self' || m.kind === 'victim') {
    const halo = document.createElement('span');
    halo.style.cssText =
      'position:absolute;width:22px;height:22px;border-radius:999px;background:#ef3b2d;animation:var(--animate-pulse-dot);';
    const halo2 = document.createElement('span');
    halo2.style.cssText =
      'position:absolute;width:22px;height:22px;border-radius:999px;background:#ef3b2d;animation:var(--animate-pulse-dot);animation-delay:.9s;';
    const dot = document.createElement('span');
    dot.style.cssText =
      'position:relative;width:20px;height:20px;border-radius:999px;background:#ef3b2d;border:3.5px solid #fff;box-shadow:0 2px 10px rgba(239,59,45,.6);';
    const sonar = document.createElement('span');
    sonar.style.cssText =
      'position:absolute;width:220px;height:220px;border-radius:999px;border:2px solid rgba(239,59,45,.55);background:radial-gradient(circle, rgba(239,59,45,.18), rgba(239,59,45,0) 70%);animation:var(--animate-sonar);pointer-events:none;';
    const sonar2 = sonar.cloneNode() as HTMLSpanElement;
    sonar2.style.animationDelay = '1.3s';
    el.append(sonar, sonar2, halo, halo2, dot);
    return el;
  }
  if (m.kind === 'puck') {
    // "You are here": accuracy halo + heading cone + blue dot (maps convention; red is reserved for SOS)
    const halo = document.createElement('span');
    halo.style.cssText =
      'position:absolute;width:86px;height:86px;border-radius:999px;background:rgba(0,102,255,.12);border:1px solid rgba(0,102,255,.25);';
    const cone = document.createElement('span');
    cone.style.cssText =
      'position:absolute;width:64px;height:64px;transform:translateY(-22px);background:conic-gradient(from -28deg at 50% 100%, rgba(0,102,255,.38), rgba(0,102,255,0) 56deg);clip-path:polygon(50% 100%, 10% 0, 90% 0);border-radius:12px;';
    const ring = document.createElement('span');
    ring.style.cssText =
      'position:absolute;width:22px;height:22px;border-radius:999px;background:#0066ff;animation:var(--animate-pulse-dot);';
    const dot = document.createElement('span');
    dot.style.cssText =
      'position:relative;width:22px;height:22px;border-radius:999px;background:#0066ff;border:4px solid #fff;box-shadow:0 2px 10px rgba(0,60,160,.45);';
    el.append(halo, cone, ring, dot);
    return el;
  }
  const isPoi =
    m.kind === 'hospital' || m.kind === 'fire' || m.kind === 'station';
  if (isPoi) {
    // Teardrop pin, anchored at its tip
    const big = m.selected === true;
    const size = big ? 44 : 34;
    const pin = document.createElement('span');
    pin.style.cssText = `width:${String(size)}px;height:${String(size)}px;border-radius:50% 50% 50% 0;transform:rotate(-45deg) translate(${String(size * 0.18)}px, ${String(-size * 0.18)}px);background:${big ? '#fcc32c' : MARKER_COLOR[m.kind]};display:grid;place-items:center;border:3px solid #fff;box-shadow:0 6px 16px rgba(14,17,22,.3);transition:all .3s cubic-bezier(.1,.4,.4,.9);`;
    const icon = document.createElement('span');
    icon.style.cssText = `width:${String(big ? 20 : 15)}px;height:${String(big ? 20 : 15)}px;display:block;color:${big ? '#2c2f3a' : '#fcc32c'};transform:rotate(45deg);`;
    icon.innerHTML = ICONS[m.kind];
    pin.append(icon);
    el.append(pin);
    if (big) el.style.zIndex = '5';
  } else {
    const size = 34;
    const pin = document.createElement('span');
    pin.style.cssText = `width:${String(size)}px;height:${String(size)}px;border-radius:999px;background:${MARKER_COLOR[m.kind]};color:#2c2f3a;display:grid;place-items:center;border:2.5px solid #2c2f3a;box-shadow:0 4px 14px rgba(14,17,22,.28);transition:transform .3s;`;
    const icon = document.createElement('span');
    icon.style.cssText = 'width:17px;height:17px;display:block;';
    icon.innerHTML = ICONS[m.kind];
    pin.append(icon);
    el.append(pin);
  }
  if (m.label) {
    const label = document.createElement('span');
    label.textContent = m.label;
    label.style.cssText =
      'position:absolute;top:100%;margin-top:6px;white-space:nowrap;font:700 12px/1.2 var(--font-sans);padding:4px 9px;border-radius:999px;background:#2c2f3a;color:#fcc32c;box-shadow:0 4px 12px rgba(14,17,22,.25);';
    el.append(label);
  }
  if (m.dim) el.style.opacity = '0.55';
  if (onClick) {
    el.style.cursor = 'pointer';
    el.addEventListener('click', () => {
      onClick(m.id);
    });
  }
  return el;
}

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

interface LineFeature {
  readonly type: 'Feature';
  readonly properties: { readonly color: string };
  readonly geometry: {
    readonly type: 'LineString';
    readonly coordinates: number[][];
  };
}

interface LineCollection {
  readonly type: 'FeatureCollection';
  readonly features: LineFeature[];
}

function routeCollections(routes: readonly MapRoute[]): {
  ahead: LineCollection;
  behind: LineCollection;
} {
  const ahead: LineFeature[] = [];
  const behind: LineFeature[] = [];
  for (const r of routes) {
    if (r.path.length < 2) continue;
    const progress = r.progress ?? 0;
    const coords = r.path.map((p) => [p.lng, p.lat]);
    if (progress <= 0) {
      ahead.push({
        type: 'Feature',
        properties: { color: r.color },
        geometry: { type: 'LineString', coordinates: coords },
      });
      continue;
    }
    // split path at progress
    const { point } = pointAlongPath(r.path, progress);
    const total = r.path.length;
    const cutIndex = Math.max(
      1,
      Math.min(total - 1, Math.round(progress * (total - 1)))
    );
    const behindCoords = [...coords.slice(0, cutIndex), [point.lng, point.lat]];
    const aheadCoords = [[point.lng, point.lat], ...coords.slice(cutIndex)];
    behind.push({
      type: 'Feature',
      properties: { color: r.color },
      geometry: { type: 'LineString', coordinates: behindCoords },
    });
    if (progress < 1) {
      ahead.push({
        type: 'Feature',
        properties: { color: r.color },
        geometry: { type: 'LineString', coordinates: aheadCoords },
      });
    }
  }
  return {
    ahead: { type: 'FeatureCollection', features: ahead },
    behind: { type: 'FeatureCollection', features: behind },
  };
}

function tuneStyle(map: MlMap, theme: 'light' | 'dark') {
  const set = (
    layer: string,
    prop: Parameters<MlMap['setPaintProperty']>[1],
    value: string
  ) => {
    if (map.getLayer(layer)) {
      try {
        map.setPaintProperty(layer, prop, value);
      } catch {
        // style differences between versions — ignore
      }
    }
  };
  if (theme === 'light') {
    set('background', 'background-color', '#f3f1ec');
    set('water', 'fill-color', '#cfe0ea');
    set('park', 'fill-color', '#e3eddc');
    set('building', 'fill-color', '#e8e5de');
  } else {
    set('background', 'background-color', '#0b0d12');
    set('water', 'fill-color', '#0f1b2a');
    set('building', 'fill-color', '#161a22');
    set('landuse_park', 'fill-color', '#0f1712');
  }
}

/**
 * Vector map (MapLibre GL + OpenFreeMap tiles — free, no API key).
 * Loaded lazily so the SOS screen never waits on the map bundle.
 */
export function MapView({
  center,
  zoom = 14.5,
  theme,
  markers = [],
  routes = [],
  fit,
  padding = { top: 80, bottom: 80, left: 40, right: 40 },
  className,
  onMarkerClick,
  pitch = 0,
  cinematic = false,
  tilt = 0,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const markerRefs = useRef(
    new Map<string, { marker: MlMarker; sig: string }>()
  );
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(() => !hasWebGL());
  const libRef = useRef<typeof import('maplibre-gl') | null>(null);
  const initial = useRef({
    tilt,
    center,
    zoom: cinematic ? zoom - 3 : zoom,
    pitch,
    theme,
    cinematic,
  });

  useEffect(() => {
    if (!containerRef.current || !hasWebGL()) return;
    let disposed = false;
    const markerStore = markerRefs.current;
    void import('maplibre-gl')
      .then((lib) => {
        if (disposed || !containerRef.current) return;
        libRef.current = lib;
        lib.setWorkerUrl(maplibreWorkerUrl);
        const map = new lib.Map({
          container: containerRef.current,
          style: STYLE_URL[initial.current.theme],
          center: [initial.current.center.lng, initial.current.center.lat],
          zoom: initial.current.zoom,
          pitch: initial.current.pitch,
          attributionControl: { compact: true },
          fadeDuration: 150,
        });
        mapRef.current = map;
        map.on('load', () => {
          tuneStyle(map, initial.current.theme);
          if (
            (initial.current.cinematic || initial.current.tilt > 0) &&
            map.getSource('openmaptiles')
          ) {
            const dark = initial.current.theme === 'dark';
            map.addLayer({
              id: 'building-3d',
              type: 'fill-extrusion',
              source: 'openmaptiles',
              'source-layer': 'building',
              minzoom: 12.5,
              paint: {
                'fill-extrusion-color': dark ? '#1b2130' : '#ece9e2',
                'fill-extrusion-height': [
                  'coalesce',
                  ['get', 'render_height'],
                  8,
                ],
                'fill-extrusion-base': [
                  'coalesce',
                  ['get', 'render_min_height'],
                  0,
                ],
                'fill-extrusion-opacity': dark ? 0.9 : 0.8,
              },
            });
          }
          map.addSource('routes-behind', {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: [] },
          });
          map.addSource('routes-ahead', {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: [] },
          });
          map.addLayer({
            id: 'routes-behind',
            type: 'line',
            source: 'routes-behind',
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: {
              'line-color': ['get', 'color'],
              'line-width': 4,
              'line-opacity': 0.25,
            },
          });
          map.addLayer({
            id: 'routes-ahead-glow',
            type: 'line',
            source: 'routes-ahead',
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: {
              'line-color': ['get', 'color'],
              'line-width': 16,
              'line-blur': 10,
              'line-opacity': initial.current.theme === 'dark' ? 0.55 : 0.25,
            },
          });
          map.addLayer({
            id: 'routes-ahead-casing',
            type: 'line',
            source: 'routes-ahead',
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: {
              'line-color':
                initial.current.theme === 'dark' ? '#0b0d12' : '#ffffff',
              'line-width': 8,
            },
          });
          map.addLayer({
            id: 'routes-ahead',
            type: 'line',
            source: 'routes-ahead',
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: { 'line-color': ['get', 'color'], 'line-width': 4.5 },
          });
          setReady(true);
        });
        map.on('error', () => undefined);
      })
      .catch(() => {
        setUnavailable(true);
      });
    return () => {
      disposed = true;
      markerStore.forEach(({ marker }) => marker.remove());
      markerStore.clear();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Routes
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const { ahead, behind } = routeCollections(routes);
    void map.getSource<GeoJSONSource>('routes-ahead')?.setData(ahead);
    void map.getSource<GeoJSONSource>('routes-behind')?.setData(behind);
  }, [routes, ready]);

  // Markers (diffed by id; element rebuilt only when its visual signature changes)
  useEffect(() => {
    const map = mapRef.current;
    const lib = libRef.current;
    if (!ready || !map || !lib) return;
    const store = markerRefs.current;
    const seen = new Set<string>();
    for (const m of markers) {
      seen.add(m.id);
      const sig = `${m.kind}|${m.label ?? ''}|${m.dim ? 'dim' : 'on'}|${m.selected ? 'sel' : ''}`;
      const existing = store.get(m.id);
      if (existing?.sig === sig) {
        existing.marker.setLngLat([m.position.lng, m.position.lat]);
        continue;
      }
      existing?.marker.remove();
      const marker = new lib.Marker({
        element: buildMarkerElement(m, onMarkerClick),
        anchor:
          m.kind === 'hospital' || m.kind === 'fire' || m.kind === 'station'
            ? 'bottom'
            : 'center',
      })
        .setLngLat([m.position.lng, m.position.lat])
        .addTo(map);
      store.set(m.id, { marker, sig });
    }
    for (const [id, entry] of store) {
      if (!seen.has(id)) {
        entry.marker.remove();
        store.delete(id);
      }
    }
  }, [markers, ready, onMarkerClick]);

  // Camera — re-fits only when the fit key changes, reading the latest props.
  const latestCamera = useRef({ fit, center, padding });
  useEffect(() => {
    latestCamera.current = { fit, center, padding };
  });
  const fitKey = fit?.key;
  useEffect(() => {
    const map = mapRef.current;
    const lib = libRef.current;
    if (!ready || !map || !lib) return;
    const cam = latestCamera.current;
    const pts = cam.fit?.points ?? [];
    if (pts.length >= 2) {
      const bounds = new lib.LngLatBounds();
      pts.forEach((p) => bounds.extend([p.lng, p.lat]));
      map.fitBounds(bounds, {
        padding: cam.padding,
        maxZoom: 16,
        duration: initial.current.cinematic ? 2600 : 1400,
        pitch: initial.current.cinematic ? 52 : initial.current.tilt,
        bearing: initial.current.cinematic
          ? -16
          : initial.current.tilt > 0
            ? -12
            : 0,
        essential: true,
      });
    } else {
      map.easeTo({
        center: [cam.center.lng, cam.center.lat],
        // Padding = area covered by overlays (sheets / headers), so "centre" is the visible map
        padding: cam.padding,
        zoom: initial.current.cinematic ? initial.current.zoom + 3 : undefined,
        pitch: initial.current.cinematic
          ? 52
          : initial.current.tilt > 0
            ? initial.current.tilt
            : undefined,
        bearing: initial.current.cinematic
          ? -16
          : initial.current.tilt > 0
            ? -12
            : undefined,
        duration: initial.current.cinematic ? 2600 : 900,
      });
    }
  }, [fitKey, ready]);

  if (unavailable) {
    return (
      <div
        className={cn(
          'relative grid place-items-center overflow-hidden',
          theme === 'dark' ? 'bg-night-2' : 'bg-sunken',
          className
        )}
        data-testid="map-fallback"
      >
        <div
          className="absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgb(127 127 127 / .12) 1px, transparent 1px), linear-gradient(to bottom, rgb(127 127 127 / .12) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <span className="relative size-5 rounded-full border-[3.5px] border-white bg-sos shadow-lg" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        theme === 'dark' && 'saathi-map-dark',
        'overflow-hidden',
        className
      )}
      aria-label="Map"
      role="region"
    >
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
