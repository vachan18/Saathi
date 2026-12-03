import type {
  LocationConfidenceTier,
  LocationSnapshot,
  LocationSource,
} from '@/types/emergency';

/**
 * Location fixes older than 60 seconds are treated as stale and low-confidence
 * per AC-06 in docs/ACCEPTANCE-CRITERIA.md.
 */
export const LOCATION_STALE_THRESHOLD_MS = 60_000;
export const HIGH_ACCURACY_MAX_METERS = 15;
export const MEDIUM_ACCURACY_MAX_METERS = 50;

export interface ComputedLocationQuality {
  readonly confidence: LocationConfidenceTier;
  readonly isApproximate: boolean;
  readonly isStale: boolean;
}

export function computeLocationConfidence(
  accuracyMeters: number,
  timestamp: number,
  now: number = Date.now(),
  source: LocationSource = 'gps'
): ComputedLocationQuality {
  const safeAccuracy = Number.isFinite(accuracyMeters)
    ? Math.max(0, accuracyMeters)
    : 9999;
  const ageMs = Math.max(0, now - timestamp);
  const isStale = ageMs > LOCATION_STALE_THRESHOLD_MS;

  if (source === 'manual') {
    return {
      confidence: 'low',
      isApproximate: true,
      isStale,
    };
  }

  if (isStale) {
    return {
      confidence: 'low',
      isApproximate: true,
      isStale: true,
    };
  }

  if (safeAccuracy <= HIGH_ACCURACY_MAX_METERS && source === 'gps') {
    return {
      confidence: 'high',
      isApproximate: false,
      isStale: false,
    };
  }

  if (safeAccuracy <= MEDIUM_ACCURACY_MAX_METERS && source === 'gps') {
    return {
      confidence: 'medium',
      isApproximate: false,
      isStale: false,
    };
  }

  return {
    confidence: 'low',
    isApproximate: true,
    isStale: false,
  };
}

export function refreshLocationSnapshot(
  snapshot: LocationSnapshot,
  now: number = Date.now()
): LocationSnapshot {
  const quality = computeLocationConfidence(
    snapshot.accuracyMeters,
    snapshot.timestamp,
    now,
    snapshot.source
  );

  return {
    ...snapshot,
    confidence: quality.confidence,
    isApproximate: quality.isApproximate,
    isStale: quality.isStale,
  };
}

export function buildLocationSnapshotFromCoords(
  coords: {
    readonly latitude: number;
    readonly longitude: number;
    readonly accuracy: number;
  },
  timestamp: number,
  now: number = Date.now(),
  source: LocationSource = 'gps'
): LocationSnapshot {
  const accuracyMeters = Math.round(
    Number.isFinite(coords.accuracy) ? Math.max(0, coords.accuracy) : 100
  );
  const quality = computeLocationConfidence(
    accuracyMeters,
    timestamp,
    now,
    source
  );

  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
    accuracyMeters,
    timestamp,
    isApproximate: quality.isApproximate,
    isStale: quality.isStale,
    confidence: quality.confidence,
    source,
  };
}

export function formatCoordinates(latitude: number, longitude: number): string {
  const latDir = latitude >= 0 ? 'N' : 'S';
  const lngDir = longitude >= 0 ? 'E' : 'W';
  return `${Math.abs(latitude).toFixed(5)}° ${latDir}, ${Math.abs(longitude).toFixed(5)}° ${lngDir}`;
}

export function formatRelativeTimestamp(
  timestamp: number,
  now: number = Date.now()
): string {
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSec < 5) {
    return 'Just now';
  }
  if (diffSec < 60) {
    return `${String(diffSec)}s ago`;
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return `${String(diffMin)}m ago`;
  }
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}
