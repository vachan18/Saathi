import { buildLocationSnapshotFromCoords } from '@/lib/location';
import type {
  LocationPermissionState,
  LocationSnapshot,
  LocationState,
} from '@/types/emergency';

export interface GeolocationResult {
  readonly ok: boolean;
  readonly permission: LocationPermissionState;
  readonly snapshot: LocationSnapshot | null;
  readonly errorCode: LocationState['errorCode'];
  readonly errorMessage: string | null;
}

export interface GeolocationProvider {
  readonly isSupported: () => boolean;
  readonly queryPermission: () => Promise<LocationPermissionState>;
  readonly getCurrentPosition: (
    options?: PositionOptions
  ) => Promise<GeolocationPosition>;
}

const DEFAULT_POSITION_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 8000,
  maximumAge: 15000,
};

function isGeolocationPositionError(
  error: unknown
): error is { readonly code: number } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'number'
  );
}

export const browserGeolocationProvider: GeolocationProvider = {
  isSupported: () =>
    typeof navigator !== 'undefined' && 'geolocation' in navigator,
  queryPermission: async () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      return 'unsupported';
    }
    if (!('permissions' in navigator)) {
      return 'prompt';
    }
    try {
      const status = await navigator.permissions.query({
        name: 'geolocation',
      });
      if (status.state === 'granted' || status.state === 'denied') {
        return status.state;
      }
      return 'prompt';
    } catch {
      return 'prompt';
    }
  },
  getCurrentPosition: (options = DEFAULT_POSITION_OPTIONS) =>
    new Promise<GeolocationPosition>((resolve, reject) => {
      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
        reject(new Error('Geolocation is not supported in this browser.'));
        return;
      }
      navigator.geolocation.getCurrentPosition(resolve, reject, options);
    }),
};

export async function captureLocationOnce(
  provider: GeolocationProvider = browserGeolocationProvider,
  now: () => number = () => Date.now()
): Promise<GeolocationResult> {
  if (!provider.isSupported()) {
    return {
      ok: false,
      permission: 'unsupported',
      snapshot: null,
      errorCode: 'unsupported',
      errorMessage:
        'GPS geolocation is not supported on this device/browser. Enter a nearby landmark instead.',
    };
  }

  try {
    const position = await provider.getCurrentPosition(
      DEFAULT_POSITION_OPTIONS
    );
    const currentNow = now();
    const fixTimestamp =
      Number.isFinite(position.timestamp) && position.timestamp > 0
        ? position.timestamp
        : currentNow;

    const snapshot = buildLocationSnapshotFromCoords(
      {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
      },
      fixTimestamp,
      currentNow,
      'gps'
    );

    return {
      ok: true,
      permission: 'granted',
      snapshot,
      errorCode: null,
      errorMessage: null,
    };
  } catch (error: unknown) {
    if (isGeolocationPositionError(error)) {
      if (error.code === 1) {
        return {
          ok: false,
          permission: 'denied',
          snapshot: null,
          errorCode: 'permission_denied',
          errorMessage:
            'Location permission was denied. You can still trigger SOS and enter a landmark manually.',
        };
      }
      if (error.code === 2) {
        return {
          ok: false,
          permission: 'granted',
          snapshot: null,
          errorCode: 'position_unavailable',
          errorMessage:
            'GPS signal is currently unavailable. Try moving near a window or enter a landmark.',
        };
      }
      if (error.code === 3) {
        return {
          ok: false,
          permission: 'granted',
          snapshot: null,
          errorCode: 'timeout',
          errorMessage:
            'Location request timed out. Retry GPS or provide a nearby landmark.',
        };
      }
    }

    return {
      ok: false,
      permission: 'prompt',
      snapshot: null,
      errorCode: 'position_unavailable',
      errorMessage:
        'Unable to read GPS location right now. You can still activate SOS and share a landmark.',
    };
  }
}
