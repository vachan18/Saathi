import { useSyncExternalStore } from 'react';
import type { IconType } from '@/ui/icons';

/**
 * Dynamic-Island style live events ("Ambulance accepted · 6 min").
 * Screens push; the status bar island expands, shows it, and folds back.
 */
export interface IslandEvent {
  readonly id: number;
  readonly title: string;
  readonly detail?: string;
  readonly tone: 'sos' | 'help' | 'safe' | 'warn' | 'family';
  readonly Icon: IconType;
}

let current: IslandEvent | null = null;
let seq = 0;
let timer: ReturnType<typeof setTimeout> | null = null;
const queue: Omit<IslandEvent, 'id'>[] = [];
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => {
    l();
  });
}

function showNext() {
  timer = null;
  const next = queue.shift();
  if (!next) {
    current = null;
    emit();
    return;
  }
  seq += 1;
  current = { ...next, id: seq };
  emit();
  timer = setTimeout(() => {
    current = null;
    emit();
    timer = setTimeout(showNext, 450);
  }, 3400);
}

export function pushIsland(event: Omit<IslandEvent, 'id'>): void {
  queue.push(event);
  if (!current && timer === null) showNext();
}

export function clearIsland(): void {
  queue.length = 0;
  if (timer) clearTimeout(timer);
  timer = null;
  current = null;
  emit();
}

export function useIsland(): IslandEvent | null {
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
