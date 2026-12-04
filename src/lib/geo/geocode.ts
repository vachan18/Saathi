import { DEMO_ORIGIN } from '@/lib/geo/bengaluru';
import { distanceMeters, type LatLng } from '@/lib/geo/geoMath';

export interface AddressLabel {
  /** Short, human label: "Mahayogi Vemana Road, Koramangala 4th Block" */
  readonly short: string;
  /** Area + city: "Koramangala, Bengaluru" */
  readonly area: string;
  readonly source: 'nominatim' | 'fallback';
}

const cache = new Map<string, AddressLabel>();

function pick(
  obj: Readonly<Record<string, unknown>>,
  keys: readonly string[]
): string | undefined {
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return undefined;
}

export function fallbackAddress(point: LatLng): AddressLabel {
  if (distanceMeters(point, DEMO_ORIGIN) < 400) {
    return {
      short: DEMO_ORIGIN.label,
      area: 'Koramangala, Bengaluru',
      source: 'fallback',
    };
  }
  return {
    short: `${point.lat.toFixed(4)}°N, ${point.lng.toFixed(4)}°E`,
    area: 'GPS coordinates',
    source: 'fallback',
  };
}

/** Reverse geocode via OpenStreetMap Nominatim (free; cached, ≤1 req/s). */
export async function reverseGeocode(
  point: LatLng,
  timeoutMs = 5000
): Promise<AddressLabel> {
  const key = `${point.lat.toFixed(4)},${point.lng.toFixed(4)}`;
  const cached = cache.get(key);
  if (cached) return cached;
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${point.lat.toFixed(5)}&lon=${point.lng.toFixed(5)}&format=jsonv2&zoom=17&accept-language=en`,
      { signal: AbortSignal.timeout(timeoutMs) }
    );
    if (!res.ok) return fallbackAddress(point);
    const json: unknown = await res.json();
    if (typeof json !== 'object' || json === null || !('address' in json)) {
      return fallbackAddress(point);
    }
    const address = json.address as Readonly<Record<string, unknown>>;
    const road = pick(address, ['road', 'pedestrian', 'amenity', 'building']);
    const locality = pick(address, [
      'neighbourhood',
      'suburb',
      'quarter',
      'city_district',
    ]);
    const city = pick(address, ['city', 'town', 'state_district']) ?? '';
    const suburb = pick(address, ['suburb', 'city_district']) ?? locality ?? '';
    const shortParts = [road, locality].filter((p): p is string => Boolean(p));
    const label: AddressLabel = {
      short:
        shortParts.length > 0
          ? shortParts.join(', ')
          : fallbackAddress(point).short,
      area: [
        suburb.replace(/ \d+(st|nd|rd|th) Block$/i, ''),
        city.replace('Bangalore', 'Bengaluru'),
      ]
        .filter(Boolean)
        .join(', '),
      source: 'nominatim',
    };
    cache.set(key, label);
    return label;
  } catch {
    return fallbackAddress(point);
  }
}
