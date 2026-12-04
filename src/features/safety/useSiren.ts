import { useCallback, useEffect, useRef, useState } from 'react';

type WindowWithWebkitAudio = Window & {
  webkitAudioContext?: typeof AudioContext;
};

/**
 * Deterrent siren — draws attention or scares off a threat. A loud two-tone
 * wail synthesized with Web Audio — no asset, works offline.
 */
export function useSiren() {
  const [on, setOn] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const nodes = useRef<{
    osc: OscillatorNode;
    lfo: OscillatorNode;
    gain: GainNode;
  } | null>(null);

  const stop = useCallback(() => {
    if (nodes.current) {
      try {
        nodes.current.osc.stop();
        nodes.current.lfo.stop();
      } catch {
        // already stopped
      }
      nodes.current = null;
    }
    setOn(false);
  }, []);

  const start = useCallback(() => {
    try {
      const Ctor =
        (window.AudioContext as typeof AudioContext | undefined) ??
        (window as WindowWithWebkitAudio).webkitAudioContext;
      if (!Ctor) return;
      ctxRef.current ??= new Ctor();
      const ctx = ctxRef.current;
      void ctx.resume();
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 1050;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.6; // wail period
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 420;
      lfo.connect(lfoGain).connect(osc.frequency);
      const gain = ctx.createGain();
      gain.gain.value = 0.35;
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      lfo.start();
      nodes.current = { osc, lfo, gain };
      setOn(true);
      if ('vibrate' in navigator) navigator.vibrate([400, 200, 400, 200, 400]);
    } catch {
      setOn(false);
    }
  }, []);

  useEffect(() => stop, [stop]);
  return {
    on,
    toggle: () => {
      if (on) stop();
      else start();
    },
  };
}
