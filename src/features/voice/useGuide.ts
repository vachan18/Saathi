import { useCallback } from 'react';
import { useEmergency } from '@/app/useEmergency';
import { usePrefs } from '@/lib/prefs';
import type { PhraseKey } from '@/lib/voice/phrases';
import { speakPhrase } from '@/lib/voice/voiceGuide';

/** Speak a calm, pre-recorded phrase in the user's language (respects Silent mode + settings). */
export function useGuide(): (key: PhraseKey) => void {
  const { onboarding, silentMode } = useEmergency();
  const { voiceGuidance } = usePrefs();
  return useCallback(
    (key: PhraseKey) => {
      if (!voiceGuidance || silentMode) return;
      speakPhrase(key, onboarding.language);
    },
    [voiceGuidance, silentMode, onboarding.language]
  );
}
