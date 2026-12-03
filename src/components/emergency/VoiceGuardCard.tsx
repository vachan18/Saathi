import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, ShieldAlert, Volume2, VolumeX } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SelectField } from '@/components/ui/FormField';
import {
  matchVoiceTriggerPhrase,
  speakFeedbackIfAllowed,
  VOICE_LANGUAGE_TARGETS,
  type SpeechRecognitionLike,
  type VoiceProvider,
} from '@/lib/adapters/voiceAdapter';
import type {
  EmergencyType,
  LanguageCode,
  VoicePermissionState,
} from '@/types/emergency';

export interface VoiceGuardCardProps {
  readonly language: LanguageCode;
  readonly silentMode: boolean;
  readonly voiceProvider: VoiceProvider;
  readonly onChangeLanguage: (lang: LanguageCode) => void;
  readonly onVoiceSosTrigger: (type: EmergencyType) => void;
}

const VOICE_LANG_OPTIONS = [
  { value: 'en', label: VOICE_LANGUAGE_TARGETS.en.label },
  { value: 'hi', label: VOICE_LANGUAGE_TARGETS.hi.label },
  { value: 'kn', label: VOICE_LANGUAGE_TARGETS.kn.label },
];

export function VoiceGuardCard({
  language,
  silentMode,
  voiceProvider,
  onChangeLanguage,
  onVoiceSosTrigger,
}: VoiceGuardCardProps) {
  const compat = voiceProvider.getCompatibility();
  const [micPermission, setMicPermission] = useState<VoicePermissionState>(
    compat.recognitionSupported ? 'prompt' : 'unsupported'
  );
  const [isListening, setIsListening] = useState(false);
  const [lastTranscript, setLastTranscript] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    let active = true;
    void voiceProvider.queryMicPermission().then((perm) => {
      if (active) {
        setMicPermission(perm);
      }
    });
    return () => {
      active = false;
      recognitionRef.current?.stop();
    };
  }, [voiceProvider]);

  const voiceTargetLang: 'en' | 'hi' | 'kn' =
    language === 'hi' || language === 'kn' ? language : 'en';

  const handleToggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    setVoiceError(null);
    const recognition = voiceProvider.createRecognition();
    if (!recognition) {
      setMicPermission('unsupported');
      setVoiceError(
        'Voice recognition is not supported in this browser. Use the text SOS alternatives below.'
      );
      return;
    }

    recognition.lang = VOICE_LANGUAGE_TARGETS[voiceTargetLang].bcp47;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      setLastTranscript(transcript);
      const match = matchVoiceTriggerPhrase(transcript);
      if (match.matched) {
        speakFeedbackIfAllowed(
          'SOS countdown started.',
          voiceTargetLang,
          silentMode,
          voiceProvider
        );
        onVoiceSosTrigger(match.emergencyType);
      }
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      if (
        event.error === 'not-allowed' ||
        event.error === 'service-not-allowed'
      ) {
        setMicPermission('denied');
        setVoiceError(
          'Microphone permission was denied. All tap and text SOS alternatives remain active.'
        );
      } else {
        setVoiceError(
          'Voice recognition could not hear clearly. Use tap or text alternatives below.'
        );
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
      speakFeedbackIfAllowed(
        'Voice Guard listening.',
        voiceTargetLang,
        silentMode,
        voiceProvider
      );
    } catch {
      setIsListening(false);
      setVoiceError(
        'Unable to start microphone. Use tap or text SOS alternatives below.'
      );
    }
  };

  return (
    <Card role="region" aria-label="Voice-First Experience">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {compat.recognitionSupported && micPermission !== 'denied' ? (
            <Mic className="h-5 w-5 text-navy" aria-hidden="true" />
          ) : (
            <MicOff className="h-5 w-5 text-warning-amber" aria-hidden="true" />
          )}
          <h2 className="text-base font-semibold text-navy">
            Voice-First Assistant (Optional)
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" aria-live="polite">
          {isListening ? (
            <Badge
              tone="emergency"
              className={!silentMode ? 'animate-saathi-pulse' : undefined}
              icon={<Mic className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Listening…
            </Badge>
          ) : null}
          {silentMode ? (
            <Badge
              tone="info"
              icon={<VolumeX className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Spoken Feedback Muted
            </Badge>
          ) : (
            <Badge
              tone={compat.synthesisSupported ? 'success' : 'neutral'}
              icon={<Volume2 className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {compat.synthesisSupported ? 'Voice Ready' : 'Speech N/A'}
            </Badge>
          )}
        </div>
      </div>

      <p className="mt-1 text-sm text-secondary-accessible">
        Speak &ldquo;Help&rdquo;, &ldquo;Madad / मदद&rdquo;, or &ldquo;Sahaya /
        ಸಹಾಯ&rdquo; — or use any text alternative below.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-[220px_auto] sm:items-end">
        <SelectField
          label="Voice Language Target"
          options={VOICE_LANG_OPTIONS}
          value={voiceTargetLang}
          onChange={(event) => {
            onChangeLanguage(event.target.value as LanguageCode);
          }}
        />

        <Button
          variant={isListening ? 'emergency' : 'primary'}
          size="md"
          disabled={!compat.recognitionSupported || micPermission === 'denied'}
          onClick={handleToggleListening}
          leftIcon={<Mic className="h-4 w-4" aria-hidden="true" />}
        >
          {isListening ? 'Stop Voice Listening' : 'Start Voice Listening'}
        </Button>
      </div>

      {!compat.recognitionSupported ? (
        <p
          role="status"
          className="mt-3 rounded-[var(--radius-sm)] bg-warning-amber-tint px-3 py-2 text-xs font-medium text-warning-amber"
        >
          Browser speech recognition is unavailable. Use the text SOS triggers
          below.
        </p>
      ) : null}

      {voiceError ? (
        <p
          role="alert"
          className="animate-saathi-fade-up mt-3 rounded-[var(--radius-sm)] bg-emergency-red-tint px-3 py-2 text-xs font-medium text-emergency-red-hover"
        >
          {voiceError}
        </p>
      ) : null}

      {lastTranscript ? (
        <p
          aria-live="polite"
          className="animate-saathi-fade-up mt-2 text-xs text-secondary-accessible"
        >
          Heard:{' '}
          <span className="font-semibold text-navy">{lastTranscript}</span>
        </p>
      ) : null}

      {/* Text Alternative for Every Voice Action */}
      <div className="mt-4 border-t border-border-light pt-3">
        <p className="text-xs font-semibold text-navy">
          Text Alternatives (Always Available):
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              onVoiceSosTrigger('safety');
            }}
            leftIcon={<ShieldAlert className="h-4 w-4 text-emergency-red" />}
          >
            Text Trigger: Safety SOS
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              onVoiceSosTrigger('medical');
            }}
          >
            Text Trigger: Medical SOS
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              onVoiceSosTrigger('accident');
            }}
          >
            Text Trigger: Accident SOS
          </Button>
        </div>
      </div>
    </Card>
  );
}
