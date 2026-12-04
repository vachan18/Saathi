import { useCallback, useEffect, useRef, useState } from 'react';
import { useEmergency } from '@/app/useEmergency';
import {
  matchVoiceTriggerPhrase,
  type SpeechRecognitionLike,
} from '@/lib/adapters/voiceAdapter';
import { speechTargetFor } from '@/lib/copy';
import type { EmergencyType } from '@/types/emergency';

export type VoiceState =
  'idle' | 'listening' | 'heard' | 'no-match' | 'unsupported' | 'error';

/**
 * Voice-first SOS: listens for "help", "bachao", "sahaya", "accident",
 * "ambulance"… in the user's language (Web Speech API, en-IN / hi-IN / kn-IN).
 */
export function useVoiceCommand(onMatch: (type: EmergencyType) => void) {
  const { voiceProvider, onboarding } = useEmergency();
  const [state, setState] = useState<VoiceState>('idle');
  const [transcript, setTranscript] = useState('');
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const onMatchRef = useRef(onMatch);
  useEffect(() => {
    onMatchRef.current = onMatch;
  }, [onMatch]);

  const stop = useCallback(() => {
    recRef.current?.stop();
    recRef.current = null;
    setState((s) => (s === 'listening' ? 'idle' : s));
  }, []);

  const start = useCallback(() => {
    const rec = voiceProvider.createRecognition();
    if (!rec) {
      setState('unsupported');
      return;
    }
    recRef.current?.stop();
    recRef.current = rec;
    rec.lang = speechTargetFor(onboarding.language);
    rec.interimResults = true;
    rec.maxAlternatives = 3;
    setTranscript('');
    setState('listening');
    let matched = false;
    rec.onresult = (event) => {
      const parts: string[] = [];
      for (let i = 0; ; i += 1) {
        const result = event.results[i];
        if (!result) break;
        const alt = result[0];
        if (alt) parts.push(alt.transcript);
      }
      const text = parts.join(' ').trim();
      setTranscript(text);
      const match = matchVoiceTriggerPhrase(text);
      if (match.matched && !matched) {
        matched = true;
        setState('heard');
        rec.stop();
        onMatchRef.current(match.emergencyType);
      }
    };
    rec.onerror = () => {
      setState('error');
    };
    rec.onend = () => {
      if (!matched) setState((s) => (s === 'listening' ? 'no-match' : s));
    };
    try {
      rec.start();
    } catch {
      setState('error');
    }
  }, [voiceProvider, onboarding.language]);

  useEffect(() => () => recRef.current?.stop(), []);

  return {
    state,
    transcript,
    start,
    stop,
    supported: voiceProvider.getCompatibility().recognitionSupported,
  };
}
