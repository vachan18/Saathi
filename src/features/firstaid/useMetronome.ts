import { useEffect, useRef, useState } from 'react';

type WindowWithWebkitAudio = Window & {
  webkitAudioContext?: typeof AudioContext;
};

/**
 * CPR metronome. Hands-only CPR: 100–120 compressions/min (we use 110).
 * Each beat: a short click (Web Audio) + a haptic tick, so it works even when
 * the helper can't look at the screen.
 */
export function useMetronome(active: boolean, bpm = 110, sound = true) {
  const [beat, setBeat] = useState(0);
  const ctxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (!active) return;
    const interval = 60_000 / bpm;
    const id = window.setInterval(() => {
      setBeat((b) => b + 1);
      try {
        if ('vibrate' in navigator) navigator.vibrate(25);
      } catch {
        // unsupported
      }
      if (!sound) return;
      try {
        if (!ctxRef.current) {
          const Ctor =
            (window.AudioContext as typeof AudioContext | undefined) ??
            (window as WindowWithWebkitAudio).webkitAudioContext;
          if (!Ctor) return;
          ctxRef.current = new Ctor();
        }
        const ctx = ctxRef.current;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.25, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);
        osc.connect(gain).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.08);
      } catch {
        // audio blocked — haptics + visuals still work
      }
    }, interval);
    return () => {
      window.clearInterval(id);
    };
  }, [active, bpm, sound]);

  useEffect(
    () => () => {
      void ctxRef.current?.close();
    },
    []
  );

  return beat;
}
