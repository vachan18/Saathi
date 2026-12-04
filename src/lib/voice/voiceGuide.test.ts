import { describe, expect, it } from 'vitest';
import { PHRASES } from '@/lib/voice/phrases';
import { pickBestVoice } from '@/lib/voice/voiceGuide';

const v = (name: string, lang: string, localService = false) =>
  ({
    name,
    lang,
    localService,
    default: false,
    voiceURI: name,
  }) as SpeechSynthesisVoice;

describe('calm voice selection', () => {
  const voices = [
    v('Rishi', 'en-IN', true),
    v('Microsoft Neerja Online (Natural) - English (India)', 'en-IN'),
    v('Google हिन्दी', 'hi-IN'),
    v('Lekha', 'hi-IN', true),
    v('Microsoft Sapna Online (Natural) - Kannada (India)', 'kn-IN'),
    v('Samantha', 'en-US', true),
  ];

  it('prefers natural/neural voices in the exact Indian locale', () => {
    expect(pickBestVoice(voices, 'en')?.name).toContain('Neerja');
    expect(pickBestVoice(voices, 'kn')?.name).toContain('Sapna');
    expect(pickBestVoice(voices, 'hi')?.name).toBe('Google हिन्दी');
  });

  it('returns null rather than speaking Tamil with an English voice', () => {
    expect(pickBestVoice(voices, 'ta')).toBeNull();
  });

  it('has every guidance phrase recorded in all six languages', () => {
    const keys = Object.keys(PHRASES.en);
    for (const lang of ['hi', 'kn', 'ta', 'bn', 'mr'] as const) {
      expect(Object.keys(PHRASES[lang]).sort()).toEqual([...keys].sort());
    }
  });
});
