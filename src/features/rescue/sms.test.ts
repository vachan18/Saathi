import { describe, expect, it } from 'vitest';
import { buildSosSms, smsHref } from '@/features/rescue/sms';

describe('offline SOS SMS', () => {
  const body = buildSosSms({
    name: 'Lakshmi',
    emergencyType: 'medical',
    bystander: false,
    location: { lat: 12.9352, lng: 77.6245 },
    accuracyMeters: 8,
    address: 'Mahayogi Vemana Road',
    battery: 0.42,
    at: new Date('2026-12-03T13:00:00Z'),
  });

  it('puts a tappable map link, accuracy and battery in a single SMS', () => {
    expect(body).toContain('maps.google.com/?q=12.93520,77.62450');
    expect(body).toContain('±8m');
    expect(body).toContain('Batt 42%');
    expect(body.length).toBeLessThanOrEqual(160);
  });

  it('builds a multi-recipient sms: link', () => {
    const href = smsHref(
      [
        {
          id: 'a',
          name: 'A',
          phone: '+911',
          relationship: 'Son',
          priorityOrder: 1,
          status: 'verified',
        },
        {
          id: 'b',
          name: 'B',
          phone: '+912',
          relationship: 'Friend',
          priorityOrder: 2,
          status: 'pending',
        },
      ],
      body
    );
    expect(href.startsWith('sms:+911,+912?&body=')).toBe(true);
  });
});
