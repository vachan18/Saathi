import { describe, expect, it } from 'vitest';
import {
  endCheckIn,
  extendCheckIn,
  promptCheckIn,
  startCheckIn,
} from '@/features/checkin/checkinStore';
import { helpCodeFor } from '@/features/safety/helpCode';
import { describeLocation } from '@/features/safety/speakLocation';
import { DEMO_ORIGIN } from '@/lib/geo/bengaluru';
import { snapshotNearby } from '@/lib/geo/places';

describe('help code (responder verification)', () => {
  it('is a stable 4-digit code per incident', () => {
    const a = helpCodeFor('INC-123456');
    expect(a).toMatch(/^\d{4}$/);
    expect(helpCodeFor('INC-123456')).toBe(a);
    expect(helpCodeFor('INC-654321')).not.toBe(a);
  });
});

describe('read my location aloud', () => {
  it('describes street, nearest landmark and GPS for a 112 operator', () => {
    const text = describeLocation(
      'Mahayogi Vemana Road, Koramangala 4th Block',
      DEMO_ORIGIN,
      snapshotNearby(DEMO_ORIGIN).places
    );
    expect(text).toContain('Mahayogi Vemana Road');
    expect(text).toMatch(/Near .+ about \d+ metres away/);
    expect(text).toContain('GPS 12.9352 north');
  });
});

describe('safe-walk check-in', () => {
  it('starts, extends, prompts and ends', async () => {
    const { useCheckIn } = await import('@/features/checkin/checkinStore');
    expect(typeof useCheckIn).toBe('function');
    startCheckIn(15, 'Home');
    extendCheckIn(15);
    promptCheckIn();
    endCheckIn();
  });
});
