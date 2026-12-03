import { beforeEach, describe, expect, it } from 'vitest';
import {
  ACTIVE_INCIDENT_TTL_MS,
  clearSensitiveDeviceData,
  EMERGENCY_HISTORY_MAX_RECORDS,
  EMERGENCY_HISTORY_RETENTION_MS,
  loadActiveIncident,
  loadEmergencyHistory,
  saveActiveIncident,
  saveEmergencyHistory,
  saveOnboardingState,
  saveTrustedContacts,
} from '@/lib/storage';
import type {
  EmergencyHistoryRecord,
  IncidentSession,
} from '@/types/emergency';

function makeActiveIncident(triggeredAt: number): IncidentSession {
  return {
    id: 'INC-1',
    clientSessionKey: 'key-1',
    status: 'active',
    emergencyType: 'medical',
    bystanderMode: false,
    silentMode: false,
    triggeredAt,
    countdownRemainingSec: 0,
    currentOrbit: 1,
    location: {
      latitude: 12.9716,
      longitude: 77.5946,
      accuracyMeters: 10,
      timestamp: triggeredAt,
      isApproximate: false,
      isStale: false,
      confidence: 'high',
      source: 'gps',
    },
    contactDeliveries: [],
    timeline: [],
    isOfflineAtTrigger: false,
  };
}

function makeHistoryRecord(
  id: string,
  triggeredAt: number
): EmergencyHistoryRecord {
  return {
    id,
    emergencyType: 'medical',
    status: 'resolved_safe',
    triggeredAt,
    resolvedAt: triggeredAt + 60_000,
    bystanderMode: false,
    silentMode: false,
    resolutionSummary: 'Marked safe by user',
  };
}

describe('SEC-03 Sensitive Location & Incident Retention', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('stores active incidents in sessionStorage only and purges legacy localStorage', () => {
    const now = 1_700_000_000_000;
    window.localStorage.setItem(
      'saathi30.v1.active_incident',
      JSON.stringify(makeActiveIncident(now))
    );

    const incident = makeActiveIncident(now);
    saveActiveIncident(incident, now);

    expect(
      window.localStorage.getItem('saathi30.v1.active_incident')
    ).toBeNull();
    expect(
      window.sessionStorage.getItem('saathi30.v1.active_incident')
    ).not.toBeNull();
    expect(loadActiveIncident(now + 5_000)?.location?.latitude).toBe(12.9716);
  });

  it('expires and deletes active incidents with coordinates after the 2-hour TTL', () => {
    const triggeredAt = 1_700_000_000_000;
    saveActiveIncident(makeActiveIncident(triggeredAt), triggeredAt);

    const expiredAt = triggeredAt + ACTIVE_INCIDENT_TTL_MS + 1;
    expect(loadActiveIncident(expiredAt)).toBeNull();
    expect(
      window.sessionStorage.getItem('saathi30.v1.active_incident')
    ).toBeNull();
  });

  it('immediately removes active incident coordinates when resolved safe', () => {
    const now = 1_700_000_000_000;
    const active = makeActiveIncident(now);
    saveActiveIncident(active, now);

    saveActiveIncident(
      { ...active, status: 'resolved_safe', resolvedAt: now + 1000 },
      now + 1000
    );
    expect(
      window.sessionStorage.getItem('saathi30.v1.active_incident')
    ).toBeNull();
    expect(
      window.localStorage.getItem('saathi30.v1.active_incident')
    ).toBeNull();
  });

  it('prunes emergency history older than 30 days and caps at 25 records', () => {
    const now = 1_700_000_000_000;
    const stale = makeHistoryRecord(
      'stale-1',
      now - EMERGENCY_HISTORY_RETENTION_MS - 10_000
    );
    const freshRecords = Array.from({ length: 30 }, (_, idx) =>
      makeHistoryRecord(`fresh-${String(idx)}`, now - idx * 60_000)
    );

    saveEmergencyHistory([stale, ...freshRecords], now);
    const loaded = loadEmergencyHistory(now);

    expect(loaded).toHaveLength(EMERGENCY_HISTORY_MAX_RECORDS);
    expect(loaded.some((r) => r.id === 'stale-1')).toBe(false);
  });

  it('clearSensitiveDeviceData purges incident, contacts, history, and passport across all stores', () => {
    const now = 1_700_000_000_000;
    saveOnboardingState({
      completed: true,
      language: 'en',
      permissionsExplained: true,
    });
    saveActiveIncident(makeActiveIncident(now), now);
    saveTrustedContacts([
      {
        id: 'c1',
        name: 'Meera',
        phone: '+919876543210',
        relationship: 'Sister',
        priorityOrder: 1,
        status: 'verified',
      },
    ]);
    saveEmergencyHistory([makeHistoryRecord('h1', now)], now);
    window.localStorage.setItem('saathi30.v1.passport', '{"fullName":"Leak"}');

    clearSensitiveDeviceData();

    expect(
      window.sessionStorage.getItem('saathi30.v1.active_incident')
    ).toBeNull();
    expect(
      window.localStorage.getItem('saathi30.v1.active_incident')
    ).toBeNull();
    expect(window.localStorage.getItem('saathi30.v1.contacts')).toBeNull();
    expect(window.localStorage.getItem('saathi30.v1.history')).toBeNull();
    expect(window.localStorage.getItem('saathi30.v1.passport')).toBeNull();
    expect(
      window.localStorage.getItem('saathi30.v1.onboarding')
    ).not.toBeNull();
  });
});
