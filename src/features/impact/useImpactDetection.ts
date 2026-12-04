import { useEffect } from 'react';
import { listenDemoControl, raiseImpact } from '@/features/impact/impactStore';

const G = 9.81;

/**
 * Crash / fall detection (same principle as phone crash- and fall-detection):
 * a sharp acceleration spike (> 4 g) followed by ~2 s of near-stillness.
 * Only arms the check — the person always gets 15 s to say "I'm OK".
 */
export function useImpactDetection(enabled: boolean): void {
  useEffect(
    () =>
      listenDemoControl(() => {
        raiseImpact('demo', 6.2);
      }),
    []
  );

  useEffect(() => {
    if (
      !enabled ||
      typeof window === 'undefined' ||
      !('DeviceMotionEvent' in window)
    )
      return;
    let spikeAt = 0;
    let peak = 0;
    let stillSince = 0;
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a) return;
      const g =
        Math.sqrt((a.x ?? 0) ** 2 + (a.y ?? 0) ** 2 + (a.z ?? 0) ** 2) / G;
      const now = Date.now();
      if (g > 4) {
        spikeAt = now;
        peak = Math.max(peak, g);
        stillSince = 0;
        return;
      }
      if (spikeAt && now - spikeAt < 6000) {
        if (Math.abs(g - 1) < 0.15) {
          stillSince ||= now;
          if (now - stillSince > 2000) {
            raiseImpact('sensor', peak);
            spikeAt = 0;
            peak = 0;
            stillSince = 0;
          }
        } else {
          stillSince = 0;
        }
      } else {
        spikeAt = 0;
        peak = 0;
      }
    };
    window.addEventListener('devicemotion', onMotion);
    return () => {
      window.removeEventListener('devicemotion', onMotion);
    };
  }, [enabled]);
}
