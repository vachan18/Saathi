import { useSyncExternalStore } from 'react';

/**
 * App preferences + demo controls (non-sensitive, per device).
 * Demo controls exist so a walkthrough can show the low-network fallback
 * and live tracking on cue without unplugging the router.
 */
export interface AppPrefs {
  /** Pin location to Koramangala, Bengaluru instead of device GPS. */
  readonly demoLocation: boolean;
  /** 'auto' follows the real network; others simulate degraded conditions. */
  readonly network: 'auto' | 'weak' | 'offline';
  /** Responder playback speed (1 = real time). */
  readonly playbackSpeed: 1 | 6 | 12;
  /** Elder-friendly home: one giant SOS + two call buttons, nothing else. */
  readonly simpleMode: boolean;
  /** Spoken status updates during an emergency. */
  readonly voiceGuidance: boolean;
  /** Shake the phone firmly three times to start SOS. */
  readonly shakeToSos: boolean;
  /** Detect a crash / hard fall (high-g impact then stillness) and ask "Are you OK?". */
  readonly crashDetection: boolean;
  readonly userName: string;
}

const KEY = 'saathi.v2.prefs';

export const DEFAULT_PREFS: AppPrefs = {
  demoLocation: true,
  network: 'auto',
  playbackSpeed: 6,
  simpleMode: false,
  voiceGuidance: true,
  shakeToSos: false,
  crashDetection: true,
  userName: 'Lakshmi',
};

function load(): AppPrefs {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<AppPrefs>;
    return { ...DEFAULT_PREFS, ...parsed };
  } catch {
    return DEFAULT_PREFS;
  }
}

let state: AppPrefs = typeof window === 'undefined' ? DEFAULT_PREFS : load();
const listeners = new Set<() => void>();

export function getPrefs(): AppPrefs {
  return state;
}

export function setPrefs(patch: Partial<AppPrefs>): void {
  state = { ...state, ...patch };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // storage unavailable — keep in memory
  }
  listeners.forEach((l) => {
    l();
  });
}

// Keep phones in the two-phone demo (same origin, separate frames) in sync.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    state = load();
    listeners.forEach((l) => {
      l();
    });
  });
}

export function subscribePrefs(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function usePrefs(): AppPrefs {
  return useSyncExternalStore(subscribePrefs, getPrefs, getPrefs);
}

/** Test helper. */
export function resetPrefs(next: AppPrefs = DEFAULT_PREFS): void {
  state = next;
  listeners.forEach((l) => {
    l();
  });
}
