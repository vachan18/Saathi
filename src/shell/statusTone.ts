import { useEffect, useSyncExternalStore } from 'react';

/** Which way the (simulated) status bar should render: dark text or light text. */
export type StatusTone = 'dark-text' | 'light-text';

let tone: StatusTone = 'dark-text';
const listeners = new Set<() => void>();

function setTone(next: StatusTone) {
  if (tone === next) return;
  tone = next;
  listeners.forEach((l) => {
    l();
  });
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute('content', next === 'light-text' ? '#0B0D12' : '#F6F5F1');
}

export function useStatusTone(): StatusTone {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    () => tone,
    () => tone
  );
}

/** Screens with dark backgrounds call this to flip the status bar. */
export function useDarkStatusBar(dark: boolean): void {
  useEffect(() => {
    setTone(dark ? 'light-text' : 'dark-text');
    return () => {
      setTone('dark-text');
    };
  }, [dark]);
}
