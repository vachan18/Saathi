import { describe, expect, it } from 'vitest';
import {
  applyContactDeliveryResults,
  cancelCountdown,
  lockActiveIncident,
  resolveIncidentSafe,
  startSosCountdown,
  tickCountdown,
} from '@/lib/sosStateMachine';
import type { TrustedContact } from '@/types/emergency';

const SAMPLE_CONTACT: TrustedContact = {
  id: 'cnt-1',
  name: 'Meera',
  phone: '+919876543210',
  relationship: 'Sister',
  priorityOrder: 1,
  status: 'verified',
};

describe('sosStateMachine', () => {
  it('starts a 3-second countdown and locks into active incident', () => {
    const start = startSosCountdown(null, {
      emergencyType: 'medical',
      bystanderMode: false,
      silentMode: false,
      location: null,
      contacts: [SAMPLE_CONTACT],
      isOnline: true,
      now: 1000,
    });

    expect(start.accepted).toBe(true);
    if (!start.accepted) {
      return;
    }

    expect(start.session.status).toBe('countdown');
    expect(start.session.countdownRemainingSec).toBe(3);

    const t2 = tickCountdown(start.session, 2000);
    expect(t2.status).toBe('countdown');
    expect(t2.countdownRemainingSec).toBe(2);

    const t1 = tickCountdown(t2, 3000);
    expect(t1.status).toBe('countdown');
    expect(t1.countdownRemainingSec).toBe(1);

    const active = tickCountdown(t1, 4000);
    expect(active.status).toBe('active');
    expect(active.countdownRemainingSec).toBe(0);
    expect(active.timeline.some((e) => e.type === 'SOS_TRIGGERED')).toBe(true);
    expect(active.timeline.some((e) => e.type === 'ORBIT_DISPATCHED')).toBe(
      true
    );
  });

  it('prevents duplicate emergency sessions while countdown or active', () => {
    const first = startSosCountdown(null, {
      emergencyType: 'safety',
      bystanderMode: false,
      silentMode: false,
      location: null,
      contacts: [SAMPLE_CONTACT],
      isOnline: true,
      now: 1000,
    });

    expect(first.accepted).toBe(true);
    if (!first.accepted) {
      return;
    }

    const duplicateDuringCountdown = startSosCountdown(first.session, {
      emergencyType: 'fire',
      bystanderMode: true,
      silentMode: false,
      location: null,
      contacts: [SAMPLE_CONTACT],
      isOnline: true,
      now: 1500,
    });

    expect(duplicateDuringCountdown.accepted).toBe(false);
    if (!duplicateDuringCountdown.accepted) {
      expect(duplicateDuringCountdown.reason).toBe('duplicate_session');
      expect(duplicateDuringCountdown.existingSession.id).toBe(
        first.session.id
      );
    }

    const active = lockActiveIncident(first.session, 2000);
    const duplicateDuringActive = startSosCountdown(active, {
      emergencyType: 'medical',
      bystanderMode: false,
      silentMode: false,
      location: null,
      contacts: [SAMPLE_CONTACT],
      isOnline: true,
      now: 2500,
    });

    expect(duplicateDuringActive.accepted).toBe(false);
  });

  it('aborts countdown cleanly on accidental activation recovery', () => {
    const first = startSosCountdown(null, {
      emergencyType: 'medical',
      bystanderMode: false,
      silentMode: false,
      location: null,
      contacts: [SAMPLE_CONTACT],
      isOnline: true,
      now: 1000,
    });

    expect(first.accepted).toBe(true);
    if (!first.accepted) {
      return;
    }

    const cancelled = cancelCountdown(first.session);
    expect(cancelled).toBeNull();
  });

  it('never logs CONTACTS_NOTIFIED when offline or all deliveries fail', () => {
    const first = startSosCountdown(null, {
      emergencyType: 'accident',
      bystanderMode: true,
      silentMode: false,
      location: null,
      contacts: [SAMPLE_CONTACT],
      isOnline: false,
      now: 1000,
      countdownSeconds: 0,
    });

    expect(first.accepted).toBe(true);
    if (!first.accepted) {
      return;
    }

    const active = lockActiveIncident(first.session, 1000);
    const updated = applyContactDeliveryResults(
      active,
      [
        {
          contactId: SAMPLE_CONTACT.id,
          contactName: SAMPLE_CONTACT.name,
          contactPhone: SAMPLE_CONTACT.phone,
          status: 'queued_offline',
          updatedAt: 1001,
          errorReason: 'Offline',
        },
      ],
      false,
      1001
    );

    expect(updated.timeline.some((e) => e.type === 'CONTACTS_NOTIFIED')).toBe(
      false
    );
    expect(updated.timeline.some((e) => e.type === 'OFFLINE_QUEUED')).toBe(
      true
    );

    const resolved = resolveIncidentSafe(updated, 5000);
    expect(resolved.status).toBe('resolved_safe');
    expect(resolved.timeline.some((e) => e.type === 'RESOLVED_SAFE')).toBe(
      true
    );
  });
});
