import { describe, expect, it } from 'vitest';
import { DEMO_ORIGIN } from '@/lib/geo/bengaluru';
import { fetchNearbyPlaces, parseOverpassPlaces } from '@/lib/geo/places';

describe('nearby places', () => {
  it('keeps emergency-capable facilities and drops clinics that cannot take a casualty', () => {
    const places = parseOverpassPlaces({
      elements: [
        {
          id: 1,
          lat: 12.93,
          lon: 77.61,
          tags: {
            amenity: 'hospital',
            name: "St. John's",
            emergency: 'yes',
            phone: '080 2206 5000',
          },
        },
        {
          id: 2,
          lat: 12.93,
          lon: 77.61,
          tags: { amenity: 'hospital', name: 'Smile Dental Clinic' },
        },
        {
          id: 3,
          center: { lat: 12.94, lon: 77.62 },
          tags: { amenity: 'police', name: 'Koramangala Police Station' },
        },
        {
          id: 4,
          lat: 12.94,
          lon: 77.62,
          tags: { amenity: 'police', name: 'Koramangala Police Station' },
        },
        {
          id: 5,
          lat: 12.9,
          lon: 77.6,
          tags: { amenity: 'cafe', name: 'Not help' },
        },
      ],
    });
    expect(places.map((p) => p.name)).toEqual([
      "St. John's",
      'Koramangala Police Station',
    ]);
    expect(places[0]?.emergency).toBe(true);
    expect(places[0]?.phone).toBe('08022065000');
  });

  it('falls back to the bundled Bengaluru snapshot when the network is down', async () => {
    const result = await fetchNearbyPlaces(DEMO_ORIGIN, 50);
    expect(result.source).toBe('snapshot');
    expect(result.places.length).toBeGreaterThan(10);
    const distances = result.places.map((p) => p.distanceMeters);
    expect([...distances].sort((a, b) => a - b)).toEqual(distances);
  });
});
