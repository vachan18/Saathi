import { useEffect, useRef } from 'react';

/** Three firm shakes within 1.6 s → callback. Uses DeviceMotion (Android Chrome; iOS after permission). */
export function useShake(enabled: boolean, onShake: () => void): void {
  const cb = useRef(onShake);
  useEffect(() => {
    cb.current = onShake;
  }, [onShake]);

  useEffect(() => {
    if (
      !enabled ||
      typeof window === 'undefined' ||
      !('DeviceMotionEvent' in window)
    )
      return;
    let hits: number[] = [];
    let last = 0;
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a) return;
      const mag = Math.sqrt(
        (a.x ?? 0) ** 2 + (a.y ?? 0) ** 2 + (a.z ?? 0) ** 2
      );
      const now = Date.now();
      if (mag > 28 && now - last > 250) {
        last = now;
        hits = [...hits.filter((t) => now - t < 1600), now];
        if (hits.length >= 3) {
          hits = [];
          cb.current();
        }
      }
    };
    window.addEventListener('devicemotion', onMotion);
    return () => {
      window.removeEventListener('devicemotion', onMotion);
    };
  }, [enabled]);
}
