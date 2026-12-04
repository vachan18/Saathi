import { distanceMeters, type LatLng } from '@/lib/geo/geoMath';

export interface RouteResult {
  readonly path: readonly LatLng[];
  readonly distanceMeters: number;
  /** Real-world travel time for this mode. */
  readonly durationSeconds: number;
  readonly source: 'osrm' | 'estimate';
}

export type TravelMode = 'drive' | 'walk' | 'emergency';

/** Average Bengaluru speeds (m/s): city traffic, walking, ambulance with siren. */
const SPEED: Record<TravelMode, number> = {
  drive: 5.5, // ~20 km/h peak-hour average
  walk: 1.35,
  emergency: 8.3, // ~30 km/h with right of way
};

function estimateRoute(
  from: LatLng,
  to: LatLng,
  mode: TravelMode
): RouteResult {
  const straight = distanceMeters(from, to);
  // Gentle curve so estimated routes don't read as fake straight lines.
  const mid: LatLng = {
    lat: (from.lat + to.lat) / 2 + (to.lng - from.lng) * 0.12,
    lng: (from.lng + to.lng) / 2 - (to.lat - from.lat) * 0.12,
  };
  const road = straight * 1.35;
  return {
    path: [from, mid, to],
    distanceMeters: road,
    durationSeconds: road / SPEED[mode],
    source: 'estimate',
  };
}

function isOsrmResponse(value: unknown): value is {
  readonly code: string;
  readonly routes: readonly {
    readonly distance: number;
    readonly duration: number;
    readonly geometry: { readonly coordinates: readonly (readonly number[])[] };
  }[];
} {
  return (
    typeof value === 'object' &&
    value !== null &&
    'routes' in value &&
    Array.isArray(value.routes)
  );
}

/**
 * Road route via the public OSRM server (free, no key). Travel time is
 * re-derived per mode because OSRM's demo server only exposes driving.
 */
export async function fetchRoute(
  from: LatLng,
  to: LatLng,
  mode: TravelMode,
  timeoutMs = 6000
): Promise<RouteResult> {
  const coords = `${from.lng.toFixed(5)},${from.lat.toFixed(5)};${to.lng.toFixed(5)},${to.lat.toFixed(5)}`;
  try {
    const res = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`,
      { signal: AbortSignal.timeout(timeoutMs) }
    );
    if (!res.ok) return estimateRoute(from, to, mode);
    const json: unknown = await res.json();
    if (!isOsrmResponse(json)) return estimateRoute(from, to, mode);
    const route = json.routes[0];
    if (!route) return estimateRoute(from, to, mode);
    const path: LatLng[] = [];
    for (const c of route.geometry.coordinates) {
      const [lng, lat] = c;
      if (lng !== undefined && lat !== undefined) path.push({ lat, lng });
    }
    if (path.length < 2) return estimateRoute(from, to, mode);
    // Pedestrians ignore one-ways and cut through lanes: cap walking distance.
    const travelDistance =
      mode === 'walk'
        ? Math.min(route.distance, distanceMeters(from, to) * 1.3)
        : route.distance;
    const durationSeconds =
      mode === 'drive' ? route.duration * 1.6 : travelDistance / SPEED[mode];
    return {
      path,
      distanceMeters: travelDistance,
      durationSeconds,
      source: 'osrm',
    };
  } catch {
    return estimateRoute(from, to, mode);
  }
}
