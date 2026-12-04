import { useSyncExternalStore } from 'react';

export interface Toast {
  readonly id: number;
  readonly text: string;
  readonly tone: 'success' | 'info';
  readonly action?: { readonly label: string; readonly run: () => void };
}

let current: Toast | null = null;
let seq = 0;
let timer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();
const emit = () => {
  listeners.forEach((l) => {
    l();
  });
};

/** Lightweight confirmation toast (with optional Undo). */
export function showToast(
  text: string,
  opts: { tone?: Toast['tone']; action?: Toast['action'] } = {}
): void {
  seq += 1;
  current = {
    id: seq,
    text,
    tone: opts.tone ?? 'success',
    action: opts.action,
  };
  emit();
  if (timer) clearTimeout(timer);
  timer = setTimeout(
    () => {
      current = null;
      emit();
    },
    opts.action ? 4500 : 2600
  );
}

export function dismissToast(): void {
  current = null;
  emit();
}

export function useToast(): Toast | null {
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
