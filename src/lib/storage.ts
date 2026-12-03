import type {
  AccessibilityPreferences,
  EmergencyHistoryRecord,
  IncidentSession,
  OnboardingState,
  TrustedContact,
} from '@/types/emergency';

const LEGACY_PASSPORT_STORAGE_KEY = 'saathi30.v1.passport';

const STORAGE_KEYS = {
  onboarding: 'saathi30.v1.onboarding',
  contacts: 'saathi30.v1.contacts',
  incident: 'saathi30.v1.active_incident',
  accessibility: 'saathi30.v1.accessibility',
  history: 'saathi30.v1.history',
} as const;

/** Active incident recovery expires after 2 hours and never persists in localStorage. */
export const ACTIVE_INCIDENT_TTL_MS = 2 * 60 * 60 * 1000;
/** Emergency history metadata is retained for at most 30 days and 25 entries. */
export const EMERGENCY_HISTORY_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
export const EMERGENCY_HISTORY_MAX_RECORDS = 25;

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

function safeReadSessionJson(key: string): unknown {
  if (typeof window === 'undefined' || !('sessionStorage' in window)) {
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function safeWriteSessionJson(key: string, value: unknown): void {
  if (typeof window === 'undefined' || !('sessionStorage' in window)) {
    return;
  }
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-browsing write errors without crashing SOS flow.
  }
}

function safeRemoveFromAllStores(key: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    if ('localStorage' in window) {
      window.localStorage.removeItem(key);
    }
    if ('sessionStorage' in window) {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors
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
  if (contacts.length === 0) {
    safeRemoveFromAllStores(STORAGE_KEYS.contacts);
    return;
  }
  safeWriteJson(STORAGE_KEYS.contacts, contacts);
}

export function loadActiveIncident(
  now: number = Date.now()
): IncidentSession | null {
  // SEC-03: Never persist exact coordinates / active incidents in localStorage across browser restarts.
  if (typeof window !== 'undefined' && 'localStorage' in window) {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.incident);
    } catch {
      // Ignore storage errors
    }
  }

  const parsed = safeReadSessionJson(
    STORAGE_KEYS.incident
  ) as Partial<IncidentSession> | null;
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    typeof parsed.id !== 'string' ||
    typeof parsed.triggeredAt !== 'number' ||
    (parsed.status !== 'countdown' && parsed.status !== 'active')
  ) {
    safeRemoveFromAllStores(STORAGE_KEYS.incident);
    return null;
  }

  if (now - parsed.triggeredAt > ACTIVE_INCIDENT_TTL_MS) {
    safeRemoveFromAllStores(STORAGE_KEYS.incident);
    return null;
  }

  return parsed as IncidentSession;
}

export function saveActiveIncident(
  incident: IncidentSession | null,
  now: number = Date.now()
): void {
  // SEC-03: Purge any legacy localStorage copy; store active session only in tab-scoped sessionStorage.
  if (typeof window !== 'undefined' && 'localStorage' in window) {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.incident);
    } catch {
      // Ignore storage errors
    }
  }

  if (
    !incident ||
    incident.status === 'idle' ||
    incident.status === 'resolved_safe' ||
    now - incident.triggeredAt > ACTIVE_INCIDENT_TTL_MS
  ) {
    safeRemoveFromAllStores(STORAGE_KEYS.incident);
    return;
  }
  safeWriteSessionJson(STORAGE_KEYS.incident, incident);
}

/**
 * SEC-01: Sensitive medical passport data must never be persisted in plaintext
 * browser localStorage. Purge any legacy key from shared devices.
 */
export function clearLegacyEmergencyPassport(): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    if ('localStorage' in window) {
      window.localStorage.removeItem(LEGACY_PASSPORT_STORAGE_KEY);
    }
    if ('sessionStorage' in window) {
      window.sessionStorage.removeItem(LEGACY_PASSPORT_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }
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

function pruneEmergencyHistory(
  records: readonly unknown[],
  now: number = Date.now()
): EmergencyHistoryRecord[] {
  return records
    .filter(
      (item): item is EmergencyHistoryRecord =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as { id?: unknown }).id === 'string' &&
        typeof (item as { triggeredAt?: unknown }).triggeredAt === 'number' &&
        now - (item as { triggeredAt: number }).triggeredAt <=
          EMERGENCY_HISTORY_RETENTION_MS
    )
    .slice(0, EMERGENCY_HISTORY_MAX_RECORDS);
}

export function loadEmergencyHistory(
  now: number = Date.now()
): EmergencyHistoryRecord[] {
  const parsed = safeReadJson(STORAGE_KEYS.history);
  if (!Array.isArray(parsed)) {
    return [];
  }
  return pruneEmergencyHistory(parsed, now);
}

export function saveEmergencyHistory(
  history: readonly EmergencyHistoryRecord[],
  now: number = Date.now()
): void {
  const pruned = pruneEmergencyHistory(history, now);
  if (pruned.length === 0) {
    safeRemoveFromAllStores(STORAGE_KEYS.history);
    return;
  }
  safeWriteJson(STORAGE_KEYS.history, pruned);
}

/**
 * SEC-03: Purge all sensitive incident, location, contact, history, and passport
 * data from both sessionStorage and localStorage (e.g. on logout or shared-device cleanup).
 */
export function clearSensitiveDeviceData(): void {
  safeRemoveFromAllStores(STORAGE_KEYS.incident);
  safeRemoveFromAllStores(STORAGE_KEYS.contacts);
  safeRemoveFromAllStores(STORAGE_KEYS.history);
  safeRemoveFromAllStores(LEGACY_PASSPORT_STORAGE_KEY);
}
