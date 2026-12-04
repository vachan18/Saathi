import { useSyncExternalStore } from 'react';

/** Safe-walk check-in: "check on me if I don't arrive in N minutes". */
export interface CheckIn {
  readonly id: number;
  readonly startedAt: number;
  readonly endsAt: number;
  readonly label: string;
}

let current: CheckIn | null = null;
let prompting = false;
let promptedAt: number | null = null;
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => {
  listeners.forEach((l) => {
    l();
  });
};
let snapshot: {
  checkIn: CheckIn | null;
  prompting: boolean;
  promptedAt: number | null;
} = { checkIn: null, prompting: false, promptedAt: null };
const refresh = () => {
  snapshot = { checkIn: current, prompting, promptedAt };
  emit();
};

export function startCheckIn(minutes: number, label: string): void {
  seq += 1;
  const now = Date.now();
  current = { id: seq, startedAt: now, endsAt: now + minutes * 60_000, label };
  prompting = false;
  refresh();
}
export function extendCheckIn(minutes: number): void {
  if (!current) return;
  current = {
    ...current,
    endsAt: Math.max(Date.now(), current.endsAt) + minutes * 60_000,
  };
  prompting = false;
  refresh();
}
export function endCheckIn(): void {
  current = null;
  prompting = false;
  promptedAt = null;
  refresh();
}
export function promptCheckIn(): void {
  if (!current || prompting) return;
  prompting = true;
  promptedAt = Date.now();
  refresh();
}

export function useCheckIn(): {
  readonly checkIn: CheckIn | null;
  readonly prompting: boolean;
  readonly promptedAt: number | null;
} {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    () => snapshot,
    () => snapshot
  );
}
