export interface LatLng {
  readonly lat: number;
  readonly lng: number;
}

const EARTH_RADIUS_M = 6_371_000;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance in metres. */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Initial bearing in degrees (0 = north, clockwise). */
export function bearingDegrees(a: LatLng, b: LatLng): number {
  const y = Math.sin(toRad(b.lng - a.lng)) * Math.cos(toRad(b.lat));
  const x =
    Math.cos(toRad(a.lat)) * Math.sin(toRad(b.lat)) -
    Math.sin(toRad(a.lat)) *
      Math.cos(toRad(b.lat)) *
      Math.cos(toRad(b.lng - a.lng));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/** Point at a distance (m) and bearing (deg) from origin. */
export function offsetPoint(
  origin: LatLng,
  meters: number,
  bearing: number
): LatLng {
  const d = meters / EARTH_RADIUS_M;
  const b = toRad(bearing);
  const lat1 = toRad(origin.lat);
  const lng1 = toRad(origin.lng);
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(b)
  );
  const lng2 =
    lng1 +
    Math.atan2(
      Math.sin(b) * Math.sin(d) * Math.cos(lat1),
      Math.cos(d) - Math.sin(lat1) * Math.sin(lat2)
    );
  return { lat: (lat2 * 180) / Math.PI, lng: (lng2 * 180) / Math.PI };
}

export function pathLengthMeters(path: readonly LatLng[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i += 1) {
    const prev = path[i - 1];
    const cur = path[i];
    if (prev && cur) {
      total += distanceMeters(prev, cur);
    }
  }
  return total;
}

/** Position along a polyline at fraction t ∈ [0, 1], plus heading. */
export function pointAlongPath(
  path: readonly LatLng[],
  t: number
): { readonly point: LatLng; readonly heading: number } {
  const first = path[0];
  if (!first) {
    throw new Error('pointAlongPath requires a non-empty path');
  }
  if (path.length === 1) {
    return { point: first, heading: 0 };
  }
  const clamped = Math.min(1, Math.max(0, t));
  const target = pathLengthMeters(path) * clamped;
  let walked = 0;
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1];
    const b = path[i];
    if (!a || !b) {
      continue;
    }
    const seg = distanceMeters(a, b);
    if (walked + seg >= target || i === path.length - 1) {
      const f = seg === 0 ? 0 : Math.min(1, (target - walked) / seg);
      return {
        point: {
          lat: a.lat + (b.lat - a.lat) * f,
          lng: a.lng + (b.lng - a.lng) * f,
        },
        heading: bearingDegrees(a, b),
      };
    }
    walked += seg;
  }
  const last = path[path.length - 1] ?? first;
  return { point: last, heading: 0 };
}

export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${String(Math.max(10, Math.round(meters / 10) * 10))} m`;
  }
  return `${(meters / 1000).toFixed(meters < 10_000 ? 1 : 0)} km`;
}

export function formatEta(seconds: number): string {
  if (seconds < 60) {
    return '<1 min';
  }
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return `${String(minutes)} min`;
  }
  return `${String(Math.floor(minutes / 60))} h ${String(minutes % 60)} min`;
}

export function googleMapsLink(point: LatLng): string {
  return `https://maps.google.com/?q=${point.lat.toFixed(5)},${point.lng.toFixed(5)}`;
}

export function directionsLink(to: LatLng): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${to.lat.toFixed(5)},${to.lng.toFixed(5)}`;
}
