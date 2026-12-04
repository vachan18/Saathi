import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';
import { resetPrefs } from '@/lib/prefs';

// Tests never touch the network: every live API (Overpass, OSRM, Nominatim)
// must fall back to the bundled Bengaluru data — which is exactly the
// low-network behaviour we want to guarantee.
vi.stubGlobal(
  'fetch',
  vi.fn(() => Promise.reject(new Error('network disabled in tests')))
);

afterEach(() => {
  resetPrefs();
});
