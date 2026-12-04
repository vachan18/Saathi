import { describe, expect, it } from 'vitest';
import {
  computeResponderState,
  planResponders,
} from '@/features/rescue/rescueNetwork';
import { DEMO_ORIGIN, PLACES_SNAPSHOT } from '@/lib/geo/bengaluru';
import type { RouteResult } from '@/lib/geo/routing';
import type { TrustedContact } from '@/types/emergency';

const contacts: TrustedContact[] = [
  {
    id: 'c1',
    name: 'Arjun Rao',
    phone: '+919000000001',
    relationship: 'Son',
    priorityOrder: 1,
    status: 'verified',
  },
];

const route: RouteResult = {
  path: [
    { lat: 12.93, lng: 77.61 },
    { lat: 12.9352, lng: 77.6245 },
  ],
  distanceMeters: 1800,
  durationSeconds: 300,
  source: 'estimate',
};

describe('rescue network', () => {
  it('plans a volunteer, the nearest ER ambulance, police and family', () => {
    const plans = planResponders(DEMO_ORIGIN, PLACES_SNAPSHOT, contacts);
    expect(plans.map((p) => p.kind)).toEqual([
      'volunteer',
      'ambulance',
      'police',
      'family',
    ]);
    expect(plans.find((p) => p.kind === 'family')?.contactId).toBe('c1');
    // Every responder is reached well inside the 30-second promise.
    expect(Math.max(...plans.map((p) => p.acceptAfterMs))).toBeLessThan(30_000);
  });

  it('moves a responder from notified → en route → arrived with a falling real-world ETA', () => {
    const [plan] = planResponders(
      DEMO_ORIGIN,
      PLACES_SNAPSHOT,
      contacts
    ).filter((p) => p.kind === 'ambulance');
    if (!plan) throw new Error('no ambulance planned');
    expect(computeResponderState(plan, route, 3_000, 1).status).toBe(
      'notified'
    );
    const moving = computeResponderState(
      plan,
      route,
      plan.acceptAfterMs + 60_000,
      1
    );
    expect(moving.status).toBe('en_route');
    expect(moving.etaSeconds).toBeCloseTo(240, 0);
    expect(
      computeResponderState(plan, route, plan.acceptAfterMs + 400_000, 1).status
    ).toBe('arrived');
  });

  it('plays travel back faster in demo mode without changing the real ETA scale', () => {
    const [plan] = planResponders(
      DEMO_ORIGIN,
      PLACES_SNAPSHOT,
      contacts
    ).filter((p) => p.kind === 'ambulance');
    if (!plan) throw new Error('no ambulance planned');
    const fast = computeResponderState(
      plan,
      route,
      plan.acceptAfterMs + 10_000,
      6
    );
    expect(fast.etaSeconds).toBeCloseTo(240, 0);
  });
});
