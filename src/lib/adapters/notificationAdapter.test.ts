import { describe, expect, it } from 'vitest';
import {
  buildOfflineSmsMessage,
  dispatchTrustedContactAlerts,
} from '@/lib/adapters/notificationAdapter';
import type { TrustedContact } from '@/types/emergency';

const CONTACTS: readonly TrustedContact[] = [
  {
    id: 'c1',
    name: 'Meera',
    phone: '+919876543210',
    relationship: 'Sister',
    priorityOrder: 1,
    status: 'verified',
  },
];

describe('notificationAdapter', () => {
  it('never claims delivered when offline', async () => {
    const result = await dispatchTrustedContactAlerts({
      incidentId: 'INC-1',
      emergencyType: 'medical',
      bystanderMode: false,
      contacts: CONTACTS,
      location: null,
      isOnline: false,
    });

    expect(result.anyDelivered).toBe(false);
    expect(result.allFailedOrQueued).toBe(true);
    expect(result.deliveries[0]?.status).toBe('queued_offline');
  });

  it('handles asynchronous transport failures without throwing or faking delivery', async () => {
    const result = await dispatchTrustedContactAlerts(
      {
        incidentId: 'INC-2',
        emergencyType: 'safety',
        bystanderMode: true,
        contacts: CONTACTS,
        location: null,
        isOnline: true,
      },
      {
        sendToContact: () => Promise.reject(new Error('Gateway 503')),
      }
    );

    expect(result.anyDelivered).toBe(false);
    expect(result.deliveries[0]?.status).toBe('failed');
    expect(result.deliveries[0]?.errorReason).toContain('Gateway 503');
  });

  it('builds informative offline SMS fallback payload', () => {
    const msg = buildOfflineSmsMessage({
      emergencyType: 'accident',
      bystanderMode: true,
      location: null,
      manualLandmark: 'Near Gate 4',
    });

    expect(msg).toContain('SAATHI 30 BYSTANDER SOS');
    expect(msg).toContain('Road Accident');
    expect(msg).toContain('GPS unavailable');
    expect(msg).toContain('Near Gate 4');
  });
});
