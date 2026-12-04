import {
  browserConnectivityProvider,
  type ConnectivityProvider,
} from '@/lib/adapters/connectivityAdapter';
import {
  browserGeolocationProvider,
  type GeolocationProvider,
} from '@/lib/adapters/geolocationAdapter';
import { DEMO_ORIGIN } from '@/lib/geo/bengaluru';
import { getPrefs, subscribePrefs } from '@/lib/prefs';

/** Connectivity = real browser state, unless the demo forces "offline". */
export const demoAwareConnectivityProvider: ConnectivityProvider = {
  isOnline: () =>
    getPrefs().network !== 'offline' && browserConnectivityProvider.isOnline(),
  subscribe: (listener) => {
    const emit = () => {
      listener(
        getPrefs().network !== 'offline' &&
          browserConnectivityProvider.isOnline()
      );
    };
    const offBrowser = browserConnectivityProvider.subscribe(emit);
    const offPrefs = subscribePrefs(emit);
    return () => {
      offBrowser();
      offPrefs();
    };
  },
};

function demoPosition(): GeolocationPosition {
  const coords = {
    latitude: DEMO_ORIGIN.lat,
    longitude: DEMO_ORIGIN.lng,
    accuracy: 8,
    altitude: null,
    altitudeAccuracy: null,
    heading: null,
    speed: null,
  };
  return {
    coords: { ...coords, toJSON: () => coords },
    timestamp: Date.now(),
    toJSON: () => ({ coords, timestamp: Date.now() }),
  };
}

/** GPS = real device fix, unless the demo pins Koramangala, Bengaluru. */
export const demoAwareGeolocationProvider: GeolocationProvider = {
  isSupported: () =>
    getPrefs().demoLocation || browserGeolocationProvider.isSupported(),
  queryPermission: async () =>
    getPrefs().demoLocation
      ? 'granted'
      : browserGeolocationProvider.queryPermission(),
  getCurrentPosition: async (options) => {
    if (getPrefs().demoLocation) {
      await new Promise((r) => setTimeout(r, 350));
      return demoPosition();
    }
    return browserGeolocationProvider.getCurrentPosition(options);
  },
};
