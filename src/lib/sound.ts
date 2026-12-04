/**
 * Sound design. Emergencies already have enough noise: Saathi never uses
 * alarm tones. Every cue is a soft, synthesized two- or three-note chime
 * (sine waves, gentle attack, long release) — reassuring, not startling.
 */
type WindowWithWebkitAudio = Window & {
  webkitAudioContext?: typeof AudioContext;
};

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!ctx) {
      const Ctor =
        (window.AudioContext as typeof AudioContext | undefined) ??
        (window as WindowWithWebkitAudio).webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, start: number, duration: number, gain = 0.12) {
  const c = audio();
  if (!c) return;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  const t0 = c.currentTime + start;
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

export type Cue = 'tick' | 'sent' | 'accepted' | 'arrived' | 'safe' | 'tap';

const CUES: Record<Cue, readonly [number, number, number][]> = {
  tap: [[1320, 0, 0.08]],
  tick: [[660, 0, 0.18]],
  sent: [
    [523.25, 0, 0.5],
    [783.99, 0.12, 0.7],
  ],
  accepted: [
    [659.25, 0, 0.45],
    [880, 0.1, 0.6],
  ],
  arrived: [
    [523.25, 0, 0.4],
    [659.25, 0.1, 0.4],
    [783.99, 0.2, 0.8],
  ],
  safe: [
    [392, 0, 0.6],
    [523.25, 0.15, 0.6],
    [659.25, 0.3, 0.6],
    [783.99, 0.45, 1.2],
  ],
};

let soundMuted = false;
export function setSoundMuted(muted: boolean): void {
  soundMuted = muted;
}

export function playCue(cue: Cue): void {
  if (soundMuted) return;
  for (const [f, s, d] of CUES[cue]) tone(f, s, d, cue === 'tap' ? 0.05 : 0.12);
}
