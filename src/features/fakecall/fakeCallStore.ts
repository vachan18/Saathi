import { useSyncExternalStore } from 'react';

export interface FakeCall {
  readonly caller: string;
  readonly ringAt: number;
}

let current: FakeCall | null = null;
const listeners = new Set<() => void>();
const emit = () => {
  listeners.forEach((l) => {
    l();
  });
};

export function scheduleFakeCall(caller: string, delaySeconds: number): void {
  current = { caller, ringAt: Date.now() + delaySeconds * 1000 };
  emit();
}
export function endFakeCall(): void {
  current = null;
  emit();
}
export function useFakeCall(): FakeCall | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    () => current,
    () => null
  );
}
