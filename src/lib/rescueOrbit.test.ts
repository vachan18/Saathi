import { describe, expect, it } from 'vitest';
import { buildRescueOrbitModel } from '@/lib/rescueOrbit';
import {
  lockActiveIncident,
  startSosCountdown,
  updateContactResponseStatus,
  upsertHelperParticipant,
} from '@/lib/sosStateMachine';
import type { LocationState, TrustedContact } from '@/types/emergency';

const DEFAULT_LOCATION_STATE: LocationState = {
  permission: 'granted',
  snapshot: {
    latitude: 12.9716,
    longitude: 77.5946,
    accuracyMeters: 10,
    timestamp: 100_000,
    isApproximate: false,
    isStale: false,
    confidence: 'high',
    source: 'gps',
  },
  manualLandmark: '',
  isCapturing: false,
  errorCode: null,
  errorMessage: null,
};

function createActiveIncident(contacts: readonly TrustedContact[]) {
  const start = startSosCountdown(null, {
    emergencyType: 'medical',
    bystanderMode: false,
    silentMode: false,
    location: DEFAULT_LOCATION_STATE.snapshot,
    contacts,
    isOnline: true,
    now: 100_000,
    countdownSeconds: 0,
  });
  if (!start.accepted) {
    throw new Error('Expected session start to be accepted');
  }
  return lockActiveIncident(start.session, 100_000);
}

describe('buildRescueOrbitModel', () => {
  it('handles zero participants without inventing any nodes', () => {
    const incident = createActiveIncident([]);
    const model = buildRescueOrbitModel(
      incident,
      DEFAULT_LOCATION_STATE,
      'connected'
    );

    expect(model.totalCount).toBe(0);
    expect(model.nodes).toHaveLength(0);
    expect(model.activeResponderCount).toBe(0);
    expect(model.completedCount).toBe(0);
  });

  it('never marks unconfirmed/notified helpers as active responders', () => {
    let incident = createActiveIncident([]);
    incident = upsertHelperParticipant(
      incident,
      {
        id: 'h-1',
        name: 'Rohan',
        status: 'notified',
        orbitTier: 2,
        distanceMeters: 420,
        updatedAt: 101_000,
      },
      101_000
    );

    const model = buildRescueOrbitModel(
      incident,
      DEFAULT_LOCATION_STATE,
      'connected'
    );

    expect(model.totalCount).toBe(1);
    expect(model.activeResponderCount).toBe(0);
    expect(model.unconfirmedCount).toBe(1);
    expect(model.nodes[0]?.participant.isActiveResponder).toBe(false);
  });

  it('tracks participant acceptance and completion accurately across contacts and helpers', () => {
    const contact: TrustedContact = {
      id: 'c-1',
      name: 'Meera',
      phone: '+919876543210',
      relationship: 'Sister',
      priorityOrder: 1,
      status: 'verified',
    };

    let incident = createActiveIncident([contact]);
    incident = updateContactResponseStatus(
      incident,
      'c-1',
      'accepted',
      102_000
    );
    incident = upsertHelperParticipant(
      incident,
      {
        id: 'h-1',
        name: 'Dr. Kavita',
        status: 'completed',
        orbitTier: 1,
        distanceMeters: 180,
        updatedAt: 105_000,
      },
      105_000
    );

    const model = buildRescueOrbitModel(
      incident,
      DEFAULT_LOCATION_STATE,
      'connected'
    );

    expect(model.totalCount).toBe(2);
    expect(model.activeResponderCount).toBe(1);
    expect(model.completedCount).toBe(1);
    expect(model.nodes.every((n) => n.x >= 0 && n.x <= 400)).toBe(true);
  });
});
