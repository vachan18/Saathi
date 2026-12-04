import {
  PLACES_SNAPSHOT,
  type Place,
  type PlaceKind,
} from '@/lib/geo/bengaluru';
import { distanceMeters, type LatLng } from '@/lib/geo/geoMath';

export interface PlaceWithDistance extends Place {
  readonly distanceMeters: number;
}

export interface NearbyPlacesResult {
  readonly places: readonly PlaceWithDistance[];
  readonly source: 'live' | 'snapshot';
}

const OVERPASS_ENDPOINTS = [
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass-api.de/api/interpreter',
] as const;

/** Facilities that are tagged "hospital" in OSM but cannot take an emergency. */
const NON_EMERGENCY_NAME =
  /dental|eye|vision|ayurve|diagnos|\blab\b|fertility|physio|hydrotherapy|wellness|oncology|radiation|mr-pet|screening|\bopd\b|siddha|skin|hair|ivf/i;

interface OverpassElement {
  readonly id: number;
  readonly lat?: number;
  readonly lon?: number;
  readonly center?: { readonly lat: number; readonly lon: number };
  readonly tags?: Readonly<Record<string, string | undefined>>;
}

function isOverpassResponse(
  value: unknown
): value is { readonly elements: readonly OverpassElement[] } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'elements' in value &&
    Array.isArray(value.elements)
  );
}

function kindFromAmenity(amenity: string | undefined): PlaceKind | null {
  if (amenity === 'hospital') return 'hospital';
  if (amenity === 'police') return 'police';
  if (amenity === 'fire_station') return 'fire';
  return null;
}

export function parseOverpassPlaces(payload: unknown): Place[] {
  if (!isOverpassResponse(payload)) {
    return [];
  }
  const seen = new Set<string>();
  const out: Place[] = [];
  for (const el of payload.elements) {
    const tags = el.tags ?? {};
    const kind = kindFromAmenity(tags.amenity);
    const name = tags.name?.trim();
    const lat = el.center?.lat ?? el.lat;
    const lng = el.center?.lon ?? el.lon;
    if (!kind || !name || lat === undefined || lng === undefined) continue;
    if (kind === 'hospital' && NON_EMERGENCY_NAME.test(name)) continue;
    const key = `${kind}:${name.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const phone = (tags.phone ?? tags['contact:phone'])
      ?.split(';')[0]
      ?.replace(/[^\d+]/g, '');
    out.push({
      id: `osm-${String(el.id)}`,
      name,
      kind,
      lat,
      lng,
      phone: phone && phone.length >= 8 ? phone : undefined,
      emergency: tags.emergency === 'yes' || kind !== 'hospital',
    });
  }
  return out;
}

export function rankByDistance(
  places: readonly Place[],
  origin: LatLng
): PlaceWithDistance[] {
  return places
    .map((p) => ({ ...p, distanceMeters: distanceMeters(origin, p) }))
    .sort((a, b) => a.distanceMeters - b.distanceMeters);
}

function buildQuery(origin: LatLng): string {
  const { lat, lng } = origin;
  const around = (r: number) =>
    `(around:${String(r)},${String(lat)},${String(lng)})`;
  return `[out:json][timeout:12];(nwr["amenity"="hospital"]${around(4000)};nwr["amenity"="police"]${around(4000)};nwr["amenity"="fire_station"]${around(8000)};);out center tags;`;
}

const cache = new Map<string, NearbyPlacesResult>();

/**
 * Live nearby emergency facilities from OpenStreetMap (Overpass API, free,
 * no key). Falls back to the bundled Bengaluru snapshot when the network is
 * slow or down, so the screen is never empty during an emergency.
 */
export async function fetchNearbyPlaces(
  origin: LatLng,
  timeoutMs = 7000
): Promise<NearbyPlacesResult> {
  const key = `${origin.lat.toFixed(3)},${origin.lng.toFixed(3)}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const body = new URLSearchParams({ data: buildQuery(origin) });
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        body,
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) continue;
      const places = parseOverpassPlaces(await res.json());
      if (places.length === 0) continue;
      const result: NearbyPlacesResult = {
        places: rankByDistance(places, origin),
        source: 'live',
      };
      cache.set(key, result);
      return result;
    } catch {
      // try next mirror, then fall back to snapshot
    }
  }
  return {
    places: rankByDistance(PLACES_SNAPSHOT, origin),
    source: 'snapshot',
  };
}

export function snapshotNearby(origin: LatLng): NearbyPlacesResult {
  return {
    places: rankByDistance(PLACES_SNAPSHOT, origin),
    source: 'snapshot',
  };
}
