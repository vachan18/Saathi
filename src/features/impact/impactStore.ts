import { useSyncExternalStore } from 'react';

/** Pending "Are you OK?" check after a detected impact. */
export interface ImpactCheck {
  readonly id: number;
  readonly startedAt: number;
  readonly source: 'sensor' | 'demo';
  readonly peakG: number;
}

let current: ImpactCheck | null = null;
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => {
  listeners.forEach((l) => {
    l();
  });
};

export function raiseImpact(
  source: ImpactCheck['source'],
  peakG: number
): void {
  if (current) return;
  seq += 1;
  current = { id: seq, startedAt: Date.now(), source, peakG };
  emit();
}

export function resolveImpact(): void {
  current = null;
  emit();
}

export function useImpactCheck(): ImpactCheck | null {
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

/** Cross-frame demo control (e.g. "Simulate crash" on the /demo stage). */
const CONTROL_CHANNEL = 'saathi-control-v1';
export function sendDemoControl(msg: {
  readonly type: 'simulate_impact';
}): void {
  if (typeof BroadcastChannel === 'undefined') return;
  const c = new BroadcastChannel(CONTROL_CHANNEL);
  c.postMessage(msg);
  c.close();
}
export function listenDemoControl(onImpact: () => void): () => void {
  if (typeof BroadcastChannel === 'undefined') return () => undefined;
  const c = new BroadcastChannel(CONTROL_CHANNEL);
  c.onmessage = (e: MessageEvent<{ type?: string }>) => {
    if (e.data.type === 'simulate_impact') onImpact();
  };
  return () => {
    c.close();
  };
}
