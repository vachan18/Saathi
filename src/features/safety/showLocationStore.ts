import { useSyncExternalStore } from 'react';

let open = false;
const listeners = new Set<() => void>();
export function setShowLocation(next: boolean): void {
  open = next;
  listeners.forEach((l) => {
    l();
  });
}
export function useShowLocationOpen(): boolean {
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
