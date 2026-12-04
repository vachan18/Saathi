import { useSyncExternalStore } from 'react';

/** Practice drill: a zero-consequence rehearsal of the SOS flow. */
let open = false;
const listeners = new Set<() => void>();
export function setDrillOpen(next: boolean): void {
  open = next;
  listeners.forEach((l) => {
    l();
  });
}
export function useDrillOpen(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    () => open,
    () => open
  );
}
