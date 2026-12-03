import { describe, expect, it } from 'vitest';
import {
  buildLocationSnapshotFromCoords,
  computeLocationConfidence,
  LOCATION_STALE_THRESHOLD_MS,
} from '@/lib/location';

describe('location confidence & staleness', () => {
  it('classifies <= 15m fresh fix as high confidence', () => {
    const now = 100_000;
    const quality = computeLocationConfidence(10, now - 5_000, now, 'gps');
    expect(quality.confidence).toBe('high');
    expect(quality.isApproximate).toBe(false);
    expect(quality.isStale).toBe(false);
  });

  it('classifies 16-50m fresh fix as medium confidence', () => {
    const now = 100_000;
    const quality = computeLocationConfidence(35, now - 5_000, now, 'gps');
    expect(quality.confidence).toBe('medium');
    expect(quality.isApproximate).toBe(false);
    expect(quality.isStale).toBe(false);
  });

  it('classifies > 50m fix as low confidence & approximate', () => {
    const now = 100_000;
    const snapshot = buildLocationSnapshotFromCoords(
      { latitude: 12.9716, longitude: 77.5946, accuracy: 180 },
      now - 2_000,
      now
    );
    expect(snapshot.confidence).toBe('low');
    expect(snapshot.isApproximate).toBe(true);
    expect(snapshot.isStale).toBe(false);
  });

  it('marks location older than 60s as stale and low confidence', () => {
    const now = 200_000;
    const snapshot = buildLocationSnapshotFromCoords(
      { latitude: 12.9716, longitude: 77.5946, accuracy: 8 },
      now - (LOCATION_STALE_THRESHOLD_MS + 1000),
      now
    );
    expect(snapshot.isStale).toBe(true);
    expect(snapshot.isApproximate).toBe(true);
    expect(snapshot.confidence).toBe('low');
  });
});
