import { useSyncExternalStore } from 'react';
import { PHRASES, type PhraseKey } from '@/lib/voice/phrases';
import type { LanguageCode } from '@/types/emergency';

/**
 * Saathi's calm voice.
 *
 * 1. Pre-rendered neural clips (/voice/<lang>/<key>.mp3) — warm female voices,
 *    slowed 12% and lowered slightly in pitch. Instant, consistent, offline.
 * 2. Fallback: the best on-device voice for the language (prefers "Natural",
 *    "Neural", "Google" voices) at a calm rate.
 *
 * The current utterance is published so the UI can show live captions.
 */

export interface Utterance {
  readonly key: PhraseKey;
  readonly text: string;
  readonly lang: LanguageCode;
  readonly at: number;
}

let current: Utterance | null = null;
const listeners = new Set<() => void>();
let audio: HTMLAudioElement | null = null;
let clearTimer: number | null = null;
let muted = false;

function emit(next: Utterance | null) {
  current = next;
  listeners.forEach((l) => {
    l();
  });
}

const BCP47: Record<LanguageCode, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
  ta: 'ta-IN',
  bn: 'bn-IN',
  mr: 'mr-IN',
};

/** Scores on-device voices so the calmest, most natural one wins. */
export function pickBestVoice(
  voices: readonly SpeechSynthesisVoice[],
  lang: LanguageCode
): SpeechSynthesisVoice | null {
  const target = BCP47[lang];
  const base = target.slice(0, 2);
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;
  for (const v of voices) {
    const vl = v.lang.replace('_', '-');
    let score = 0;
    if (vl === target) score += 10;
    else if (vl.startsWith(base)) score += 6;
    else continue;
    if (/natural|neural|online/i.test(v.name)) score += 5;
    if (/google/i.test(v.name)) score += 3;
    if (
      /neerja|swara|sapna|pallavi|tanishaa|aarohi|lekha|veena|kalpana|heera/i.test(
        v.name
      )
    )
      score += 2;
    if (v.localService) score += 1;
    if (score > bestScore) {
      best = v;
      bestScore = score;
    }
  }
  return best;
}

function speakWithDevice(text: string, lang: LanguageCode) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = BCP47[lang];
  u.rate = 0.86;
  u.pitch = 0.95;
  const voice = pickBestVoice(window.speechSynthesis.getVoices(), lang);
  if (voice) u.voice = voice;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

export function stopVoice(): void {
  audio?.pause();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  emit(null);
}

export function setVoiceMuted(next: boolean): void {
  muted = next;
  if (next) stopVoice();
}

export function speakPhrase(key: PhraseKey, lang: LanguageCode): void {
  if (muted || typeof window === 'undefined') return;
  const text = PHRASES[lang][key].replace('S O S', 'SOS');
  emit({ key, text, lang, at: Date.now() });
  if (clearTimer !== null) window.clearTimeout(clearTimer);
  const done = () => {
    clearTimer = window.setTimeout(() => {
      if (current?.key === key) emit(null);
    }, 900);
  };
  try {
    audio ??= new Audio();
    audio.pause();
    audio.src = `/voice/${lang}/${key}.mp3`;
    audio.onended = done;
    audio.onerror = () => {
      speakWithDevice(text, lang);
      clearTimer = window.setTimeout(() => {
        emit(null);
      }, 4500);
    };
    void audio.play().catch(() => {
      speakWithDevice(text, lang);
      clearTimer = window.setTimeout(() => {
        emit(null);
      }, 4500);
    });
  } catch {
    speakWithDevice(text, lang);
  }
}

export function useCurrentUtterance(): Utterance | null {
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
