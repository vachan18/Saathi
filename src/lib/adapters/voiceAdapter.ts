import type {
  EmergencyType,
  LanguageCode,
  VoicePermissionState,
} from '@/types/emergency';

export type VoiceLanguageTarget = 'en-IN' | 'hi-IN' | 'kn-IN';

export const VOICE_LANGUAGE_TARGETS: Record<
  'en' | 'hi' | 'kn',
  { readonly bcp47: VoiceLanguageTarget; readonly label: string }
> = {
  en: { bcp47: 'en-IN', label: 'English (en-IN)' },
  hi: { bcp47: 'hi-IN', label: 'हिन्दी (hi-IN)' },
  kn: { bcp47: 'kn-IN', label: 'ಕನ್ನಡ (kn-IN)' },
};

export interface VoiceCompatibility {
  readonly recognitionSupported: boolean;
  readonly synthesisSupported: boolean;
}

export interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onerror: ((event: { readonly error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export interface SpeechRecognitionResultEventLike {
  readonly results: Record<
    number,
    Record<number, { readonly transcript: string } | undefined> | undefined
  >;
}

export interface VoiceProvider {
  readonly getCompatibility: () => VoiceCompatibility;
  readonly queryMicPermission: () => Promise<VoicePermissionState>;
  readonly createRecognition: () => SpeechRecognitionLike | null;
  readonly speak: (text: string, lang: VoiceLanguageTarget) => boolean;
  readonly cancelSpeech: () => void;
}

type WindowWithSpeech = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

export const browserVoiceProvider: VoiceProvider = {
  getCompatibility: () => {
    if (typeof window === 'undefined') {
      return { recognitionSupported: false, synthesisSupported: false };
    }
    const win = window as WindowWithSpeech;
    const recognitionSupported = Boolean(
      win.SpeechRecognition ?? win.webkitSpeechRecognition
    );
    const synthesisSupported =
      'speechSynthesis' in window &&
      typeof window.SpeechSynthesisUtterance !== 'undefined';
    return { recognitionSupported, synthesisSupported };
  },
  queryMicPermission: async () => {
    if (typeof window === 'undefined') {
      return 'unsupported';
    }
    const compat = browserVoiceProvider.getCompatibility();
    if (!compat.recognitionSupported) {
      return 'unsupported';
    }
    if (typeof navigator === 'undefined' || !('permissions' in navigator)) {
      return 'prompt';
    }
    try {
      const status = await navigator.permissions.query({
        name: 'microphone',
      });
      if (status.state === 'granted' || status.state === 'denied') {
        return status.state;
      }
      return 'prompt';
    } catch {
      return 'prompt';
    }
  },
  createRecognition: () => {
    if (typeof window === 'undefined') {
      return null;
    }
    const win = window as WindowWithSpeech;
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    return Ctor ? new Ctor() : null;
  },
  speak: (text, lang) => {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof window.SpeechSynthesisUtterance === 'undefined'
    ) {
      return false;
    }
    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
    return true;
  },
  cancelSpeech: () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  },
};

export function resolveVoiceLanguageTarget(
  language: LanguageCode
): VoiceLanguageTarget {
  if (language === 'hi') {
    return 'hi-IN';
  }
  if (language === 'kn') {
    return 'kn-IN';
  }
  return 'en-IN';
}

export function speakFeedbackIfAllowed(
  text: string,
  language: LanguageCode,
  silentMode: boolean,
  provider: VoiceProvider = browserVoiceProvider
): boolean {
  if (silentMode) {
    provider.cancelSpeech();
    return false;
  }
  return provider.speak(text, resolveVoiceLanguageTarget(language));
}

export interface VoiceTriggerMatch {
  readonly matched: boolean;
  readonly emergencyType: EmergencyType;
}

export function matchVoiceTriggerPhrase(transcript: string): VoiceTriggerMatch {
  const normalized = transcript.toLowerCase().trim();
  if (!normalized) {
    return { matched: false, emergencyType: 'other' };
  }

  if (
    normalized.includes('medical') ||
    normalized.includes('doctor') ||
    normalized.includes('ambulance') ||
    normalized.includes('चिकित्सा') ||
    normalized.includes('ವೈದ್ಯಕೀಯ')
  ) {
    return { matched: true, emergencyType: 'medical' };
  }

  if (
    normalized.includes('accident') ||
    normalized.includes('crash') ||
    normalized.includes('दुर्घटना') ||
    normalized.includes('ಅಪಘಾತ')
  ) {
    return { matched: true, emergencyType: 'accident' };
  }

  if (
    normalized.includes('help') ||
    normalized.includes('sos') ||
    normalized.includes('emergency') ||
    normalized.includes('madad') ||
    normalized.includes('bachao') ||
    normalized.includes('मदद') ||
    normalized.includes('बचाओ') ||
    normalized.includes('sahaya') ||
    normalized.includes('ಸಹಾಯ') ||
    normalized.includes('ರಕ್ಷಿಸಿ')
  ) {
    return { matched: true, emergencyType: 'safety' };
  }

  return { matched: false, emergencyType: 'other' };
}
