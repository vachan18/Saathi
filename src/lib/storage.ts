import type {
  AccessibilityPreferences,
  EmergencyHistoryRecord,
  EmergencyPassport,
  IncidentSession,
  OnboardingState,
  TrustedContact,
} from '@/types/emergency';

const STORAGE_KEYS = {
  onboarding: 'saathi30.v1.onboarding',
  contacts: 'saathi30.v1.contacts',
  incident: 'saathi30.v1.active_incident',
  passport: 'saathi30.v1.passport',
  accessibility: 'saathi30.v1.accessibility',
  history: 'saathi30.v1.history',
} as const;

const DEFAULT_ONBOARDING: OnboardingState = {
  completed: false,
  language: 'en',
  permissionsExplained: false,
};

function safeReadJson(key: string): unknown {
  if (typeof window === 'undefined' || !('localStorage' in window)) {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  if (typeof window === 'undefined' || !('localStorage' in window)) {
    return;
  }
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-browsing write errors without crashing SOS flow.
  }
}

export function loadOnboardingState(): OnboardingState {
  const parsed = safeReadJson(
    STORAGE_KEYS.onboarding
  ) as Partial<OnboardingState> | null;
  if (!parsed || typeof parsed !== 'object') {
    return DEFAULT_ONBOARDING;
  }
  const language =
    parsed.language === 'en' ||
    parsed.language === 'hi' ||
    parsed.language === 'kn' ||
    parsed.language === 'ta' ||
    parsed.language === 'bn' ||
    parsed.language === 'mr'
      ? parsed.language
      : 'en';

  return {
    completed: Boolean(parsed.completed),
    language,
    permissionsExplained: Boolean(parsed.permissionsExplained),
  };
}

export function saveOnboardingState(state: OnboardingState): void {
  safeWriteJson(STORAGE_KEYS.onboarding, state);
}

export function loadTrustedContacts(): TrustedContact[] {
  const parsed = safeReadJson(STORAGE_KEYS.contacts);
  if (!Array.isArray(parsed)) {
    return [];
  }
  return parsed.filter(
    (item): item is TrustedContact =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as { id?: unknown }).id === 'string' &&
      typeof (item as { name?: unknown }).name === 'string' &&
      typeof (item as { phone?: unknown }).phone === 'string'
  );
}

export function saveTrustedContacts(contacts: readonly TrustedContact[]): void {
  safeWriteJson(STORAGE_KEYS.contacts, contacts);
}

export function loadActiveIncident(): IncidentSession | null {
  const parsed = safeReadJson(
    STORAGE_KEYS.incident
  ) as Partial<IncidentSession> | null;
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    typeof parsed.id !== 'string' ||
    (parsed.status !== 'countdown' && parsed.status !== 'active')
  ) {
    return null;
  }
  return parsed as IncidentSession;
}

export function saveActiveIncident(incident: IncidentSession | null): void {
  if (
    !incident ||
    incident.status === 'idle' ||
    incident.status === 'resolved_safe'
  ) {
    if (typeof window !== 'undefined' && 'localStorage' in window) {
      try {
        window.localStorage.removeItem(STORAGE_KEYS.incident);
      } catch {
        // Ignore storage errors
      }
    }
    return;
  }
  safeWriteJson(STORAGE_KEYS.incident, incident);
}

export function loadEmergencyPassport(): EmergencyPassport | null {
  const parsed = safeReadJson(
    STORAGE_KEYS.passport
  ) as Partial<EmergencyPassport> | null;
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    typeof parsed.fullName !== 'string'
  ) {
    return null;
  }
  return parsed as EmergencyPassport;
}

export function saveEmergencyPassport(
  passport: EmergencyPassport | null
): void {
  if (!passport) {
    if (typeof window !== 'undefined' && 'localStorage' in window) {
      try {
        window.localStorage.removeItem(STORAGE_KEYS.passport);
      } catch {
        // Ignore storage errors
      }
    }
    return;
  }
  safeWriteJson(STORAGE_KEYS.passport, passport);
}

const DEFAULT_ACCESSIBILITY: AccessibilityPreferences = {
  largeText: false,
  highContrast: false,
  reducedMotion: false,
};

export function loadAccessibilityPreferences(): AccessibilityPreferences {
  const parsed = safeReadJson(
    STORAGE_KEYS.accessibility
  ) as Partial<AccessibilityPreferences> | null;
  if (!parsed || typeof parsed !== 'object') {
    return DEFAULT_ACCESSIBILITY;
  }
  return {
    largeText: Boolean(parsed.largeText),
    highContrast: Boolean(parsed.highContrast),
    reducedMotion: Boolean(parsed.reducedMotion),
  };
}

export function saveAccessibilityPreferences(
  prefs: AccessibilityPreferences
): void {
  safeWriteJson(STORAGE_KEYS.accessibility, prefs);
}

export function loadEmergencyHistory(): EmergencyHistoryRecord[] {
  const parsed = safeReadJson(STORAGE_KEYS.history);
  if (!Array.isArray(parsed)) {
    return [];
  }
  return parsed.filter(
    (item): item is EmergencyHistoryRecord =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as { id?: unknown }).id === 'string' &&
      typeof (item as { triggeredAt?: unknown }).triggeredAt === 'number'
  );
}

export function saveEmergencyHistory(
  history: readonly EmergencyHistoryRecord[]
): void {
  safeWriteJson(STORAGE_KEYS.history, history);
}
