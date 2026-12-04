import { describe, expect, it } from 'vitest';
import {
  distanceMeters,
  formatDistance,
  formatEta,
  offsetPoint,
  pathLengthMeters,
  pointAlongPath,
} from '@/lib/geo/geoMath';

const KORAMANGALA = { lat: 12.9352, lng: 77.6245 };
const ST_JOHNS = { lat: 12.92965, lng: 77.61859 };

describe('geoMath', () => {
  it('measures real Bengaluru distances', () => {
    const d = distanceMeters(KORAMANGALA, ST_JOHNS);
    expect(d).toBeGreaterThan(850);
    expect(d).toBeLessThan(950);
  });

  it('offsets a point by distance and bearing', () => {
    const p = offsetPoint(KORAMANGALA, 500, 90);
    expect(distanceMeters(KORAMANGALA, p)).toBeCloseTo(500, 0);
    expect(p.lng).toBeGreaterThan(KORAMANGALA.lng);
  });

  it('interpolates along a path', () => {
    const path = [KORAMANGALA, ST_JOHNS];
    const mid = pointAlongPath(path, 0.5).point;
    expect(distanceMeters(KORAMANGALA, mid)).toBeCloseTo(
      pathLengthMeters(path) / 2,
      -1
    );
    expect(pointAlongPath(path, 2).point).toEqual(ST_JOHNS);
  });

  it('formats distances and ETAs for humans', () => {
    expect(formatDistance(234)).toBe('230 m');
    expect(formatDistance(1640)).toBe('1.6 km');
    expect(formatEta(30)).toBe('<1 min');
    expect(formatEta(372)).toBe('6 min');
  });
});
