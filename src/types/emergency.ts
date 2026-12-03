export type LanguageCode = 'en' | 'hi' | 'kn' | 'ta' | 'bn' | 'mr';

export type SmsFallbackState =
  'prepared' | 'handed_off' | 'confirmed' | 'failed' | 'simulated';

export type VoicePermissionState =
  'prompt' | 'granted' | 'denied' | 'unsupported';

export interface AccessibilityPreferences {
  readonly largeText: boolean;
  readonly highContrast: boolean;
  readonly reducedMotion: boolean;
}

export interface EmergencyPassport {
  readonly fullName: string;
  readonly bloodGroup: string;
  readonly emergencyContactName: string;
  readonly emergencyContactPhone: string;
  readonly allergies: string;
  readonly medicalInfo: string;
  readonly preferredLanguage: LanguageCode;
  readonly shareDuringSos: boolean;
  readonly updatedAt: number;
}

export interface EmergencyHistoryRecord {
  readonly id: string;
  readonly emergencyType: EmergencyType;
  readonly status: 'resolved_safe';
  readonly triggeredAt: number;
  readonly resolvedAt: number;
  readonly bystanderMode: boolean;
  readonly silentMode: boolean;
  readonly resolutionSummary: string;
}

export type EmergencyType =
  'medical' | 'safety' | 'accident' | 'fire' | 'natural_disaster' | 'other';

export type LocationPermissionState =
  'prompt' | 'granted' | 'denied' | 'unsupported';

export type LocationConfidenceTier = 'high' | 'medium' | 'low' | 'unavailable';

export type LocationSource = 'gps' | 'cached' | 'manual';

export interface LocationSnapshot {
  readonly latitude: number;
  readonly longitude: number;
  readonly accuracyMeters: number;
  readonly timestamp: number;
  readonly isApproximate: boolean;
  readonly isStale: boolean;
  readonly confidence: LocationConfidenceTier;
  readonly source: LocationSource;
  readonly manualLandmark?: string;
}

export interface LocationState {
  readonly permission: LocationPermissionState;
  readonly snapshot: LocationSnapshot | null;
  readonly manualLandmark: string;
  readonly isCapturing: boolean;
  readonly errorCode:
    | 'permission_denied'
    | 'position_unavailable'
    | 'timeout'
    | 'unsupported'
    | null;
  readonly errorMessage: string | null;
}

export type TrustedContactStatus = 'pending' | 'verified';

export interface TrustedContact {
  readonly id: string;
  readonly name: string;
  readonly phone: string;
  readonly relationship: string;
  readonly priorityOrder: number;
  readonly status: TrustedContactStatus;
}

export interface TrustedContactInput {
  readonly name: string;
  readonly phone: string;
  readonly relationship: string;
}

export type ContactNotificationStatus =
  'queued_offline' | 'sending' | 'notified' | 'failed';

export interface ContactDeliveryRecord {
  readonly contactId: string;
  readonly contactName: string;
  readonly contactPhone: string;
  readonly status: ContactNotificationStatus;
  readonly updatedAt: number;
  readonly errorReason?: string;
}

export type IncidentStatus = 'idle' | 'countdown' | 'active' | 'resolved_safe';

export type OrbitTier = 1 | 2 | 3;

export type OrbitParticipantRole = 'trusted_contact' | 'helper';

export type OrbitParticipantStatus =
  | 'pending'
  | 'notified'
  | 'accepted'
  | 'en_route'
  | 'arrived'
  | 'completed'
  | 'inactive'
  | 'failed'
  | 'queued_offline';

export type RealtimeConnectionState =
  'connected' | 'reconnecting' | 'disconnected';

export interface OrbitHelperParticipant {
  readonly id: string;
  readonly name: string;
  readonly status: OrbitParticipantStatus;
  readonly orbitTier: OrbitTier;
  readonly distanceMeters?: number;
  readonly etaSeconds?: number;
  readonly detail?: string;
  readonly updatedAt: number;
}

export interface OrbitParticipant {
  readonly id: string;
  readonly name: string;
  readonly role: OrbitParticipantRole;
  readonly status: OrbitParticipantStatus;
  readonly isActiveResponder: boolean;
  readonly isCompleted: boolean;
  readonly orbitTier: OrbitTier;
  readonly distanceMeters?: number;
  readonly etaSeconds?: number;
  readonly phone?: string;
  readonly detail?: string;
  readonly updatedAt: number;
}

export type TimelineEventType =
  | 'SOS_COUNTDOWN_STARTED'
  | 'SOS_CANCELLED'
  | 'SOS_TRIGGERED'
  | 'LOCATION_LOCKED'
  | 'LOCATION_UNAVAILABLE'
  | 'CONTACTS_NOTIFIED'
  | 'CONTACTS_DELIVERY_FAILED'
  | 'OFFLINE_QUEUED'
  | 'ORBIT_DISPATCHED'
  | 'HELPER_ACCEPTED'
  | 'HELPER_ARRIVED'
  | 'CONTACT_ACKNOWLEDGED'
  | 'ASSISTANCE_COMPLETED'
  | 'SILENT_RESCUE_NOTE'
  | 'BYSTANDER_MODE_TOGGLED'
  | 'RESOLVED_SAFE';

export type TimelineActorRole = 'victim' | 'bystander' | 'system' | 'network';

export interface TimelineEvent {
  readonly id: string;
  readonly type: TimelineEventType;
  readonly label: string;
  readonly detail?: string;
  readonly timestamp: number;
  readonly actor: TimelineActorRole;
}

export interface IncidentSession {
  readonly id: string;
  readonly remoteSessionId?: string;
  readonly clientSessionKey: string;
  readonly status: IncidentStatus;
  readonly emergencyType: EmergencyType;
  readonly bystanderMode: boolean;
  readonly silentMode: boolean;
  readonly triggeredAt: number;
  readonly countdownRemainingSec: number;
  readonly currentOrbit: OrbitTier;
  readonly location: LocationSnapshot | null;
  readonly manualLandmark?: string;
  readonly contactDeliveries: readonly ContactDeliveryRecord[];
  readonly contactResponses?: Readonly<Record<string, OrbitParticipantStatus>>;
  readonly helpers?: readonly OrbitHelperParticipant[];
  readonly timeline: readonly TimelineEvent[];
  readonly isOfflineAtTrigger: boolean;
  readonly resolvedAt?: number;
}

export interface OnboardingState {
  readonly completed: boolean;
  readonly language: LanguageCode;
  readonly permissionsExplained: boolean;
}
