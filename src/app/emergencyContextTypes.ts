import type { ContactValidationResult } from '@/lib/validation';
import type { VoiceProvider } from '@/lib/adapters/voiceAdapter';
import type {
  AccessibilityPreferences,
  EmergencyHistoryRecord,
  EmergencyPassport,
  EmergencyType,
  IncidentSession,
  LanguageCode,
  LocationState,
  OnboardingState,
  OrbitHelperParticipant,
  OrbitParticipantStatus,
  RealtimeConnectionState,
  TrustedContact,
  TrustedContactInput,
} from '@/types/emergency';

export interface TriggerSosOptions {
  readonly immediate?: boolean;
  readonly bystanderMode?: boolean;
  readonly emergencyType?: EmergencyType;
}

export interface EmergencyContextValue {
  readonly onboarding: OnboardingState;
  readonly contacts: readonly TrustedContact[];
  readonly locationState: LocationState;
  readonly isOnline: boolean;
  readonly realtimeState: RealtimeConnectionState;
  readonly backendMode: 'supabase' | 'local';
  readonly emergencyType: EmergencyType;
  readonly bystanderMode: boolean;
  readonly silentMode: boolean;
  readonly activeIncident: IncidentSession | null;
  readonly lastResolvedIncident: IncidentSession | null;
  readonly duplicateSosNotice: string | null;
  readonly passport: EmergencyPassport | null;
  readonly passportAuthorized: boolean;
  readonly passportPersistenceMode: 'authenticated_server' | 'session_only';
  readonly accessibility: AccessibilityPreferences;
  readonly history: readonly EmergencyHistoryRecord[];
  readonly voiceProvider: VoiceProvider;
  readonly setLanguage: (language: LanguageCode) => void;
  readonly markPermissionsExplained: () => void;
  readonly completeOnboarding: () => void;
  readonly addTrustedContact: (
    input: TrustedContactInput
  ) => ContactValidationResult;
  readonly removeTrustedContact: (id: string) => void;
  readonly toggleContactVerified: (id: string) => void;
  readonly refreshLocation: () => Promise<void>;
  readonly setManualLandmark: (landmark: string) => void;
  readonly setEmergencyType: (type: EmergencyType) => void;
  readonly setBystanderMode: (enabled: boolean) => void;
  readonly setSilentMode: (enabled: boolean) => void;
  readonly triggerSos: (options?: TriggerSosOptions) => {
    readonly accepted: boolean;
  };
  readonly reportHelperUpdate: (helper: OrbitHelperParticipant) => void;
  readonly reportContactResponse: (
    contactId: string,
    status: OrbitParticipantStatus
  ) => void;
  readonly confirmSendNow: () => void;
  readonly cancelSosCountdown: () => void;
  readonly retryContactNotifications: () => Promise<void>;
  readonly markSafe: () => void;
  readonly clearResolvedIncident: () => void;
  readonly dismissDuplicateNotice: () => void;
  readonly savePassport: (passport: EmergencyPassport) => Promise<{
    readonly ok: boolean;
    readonly persistedToServer: boolean;
    readonly error?: string;
  }>;
  readonly revokePassportSharing: () => Promise<{
    readonly ok: boolean;
    readonly error?: string;
  }>;
  readonly deletePassport: () => Promise<{
    readonly ok: boolean;
    readonly error?: string;
  }>;
  readonly setPassportAuthorized: (authorized: boolean) => void;
  readonly setAccessibility: (prefs: AccessibilityPreferences) => void;
  readonly appendSilentRescueNote: (note: string) => void;
  readonly clearDeviceData: () => void;
}
