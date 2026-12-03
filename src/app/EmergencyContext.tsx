import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  browserConnectivityProvider,
  type ConnectivityProvider,
} from '@/lib/adapters/connectivityAdapter';
import {
  browserGeolocationProvider,
  captureLocationOnce,
  type GeolocationProvider,
} from '@/lib/adapters/geolocationAdapter';
import {
  defaultNotificationTransport,
  dispatchTrustedContactAlerts,
  type NotificationTransport,
} from '@/lib/adapters/notificationAdapter';
import {
  createSupabaseRescueRealtimeAdapter,
  defaultRescueRealtimeAdapter,
  type RescueRealtimeAdapter,
} from '@/lib/adapters/rescueRealtimeAdapter';
import {
  browserVoiceProvider,
  type VoiceProvider,
} from '@/lib/adapters/voiceAdapter';
import { refreshLocationSnapshot } from '@/lib/location';
import { isSupabaseConfigured } from '@/lib/supabaseConfig';
import type { SupabaseEmergencyService } from '@/services/supabaseEmergencyService';
import {
  applyContactDeliveryResults,
  cancelCountdown as cancelCountdownState,
  isActiveEmergencySession,
  lockActiveIncident,
  resolveIncidentSafe,
  startSosCountdown,
  tickCountdown,
  updateContactResponseStatus,
  updateIncidentEmergencyType,
  updateIncidentLocation,
  upsertHelperParticipant,
} from '@/lib/sosStateMachine';
import {
  clearLegacyEmergencyPassport,
  clearSensitiveDeviceData,
  loadAccessibilityPreferences,
  loadActiveIncident,
  loadEmergencyHistory,
  loadOnboardingState,
  loadTrustedContacts,
  saveAccessibilityPreferences,
  saveActiveIncident,
  saveEmergencyHistory,
  saveOnboardingState,
  saveTrustedContacts,
} from '@/lib/storage';
import {
  sanitizePlainText,
  sanitizeTypingText,
  validateTrustedContactInput,
  type ContactValidationResult,
} from '@/lib/validation';
import type {
  AccessibilityPreferences,
  EmergencyHistoryRecord,
  EmergencyPassport,
  EmergencyType,
  IncidentSession,
  LanguageCode,
  LocationState,
  OnboardingState,
  RealtimeConnectionState,
  TrustedContact,
  TrustedContactInput,
} from '@/types/emergency';

export interface EmergencyDependencies {
  readonly geolocationProvider?: GeolocationProvider;
  readonly connectivityProvider?: ConnectivityProvider;
  readonly notificationTransport?: NotificationTransport;
  readonly realtimeAdapter?: RescueRealtimeAdapter;
  readonly voiceProvider?: VoiceProvider;
  readonly supabaseService?: SupabaseEmergencyService | null;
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
  readonly triggerSos: (options?: { readonly immediate?: boolean }) => {
    readonly accepted: boolean;
  };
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

const EmergencyContext = createContext<EmergencyContextValue | null>(null);

export interface EmergencyProviderProps {
  readonly children: ReactNode;
  readonly dependencies?: EmergencyDependencies;
}

export function EmergencyProvider({
  children,
  dependencies,
}: EmergencyProviderProps) {
  const geolocationProvider =
    dependencies?.geolocationProvider ?? browserGeolocationProvider;
  const connectivityProvider =
    dependencies?.connectivityProvider ?? browserConnectivityProvider;
  const notificationTransport =
    dependencies?.notificationTransport ?? defaultNotificationTransport;
  const injectedSupabaseService = dependencies?.supabaseService;
  const injectedRealtimeAdapter = dependencies?.realtimeAdapter;

  const [dynamicSupabaseService, setDynamicSupabaseService] =
    useState<SupabaseEmergencyService | null>(null);

  const supabaseService =
    injectedSupabaseService !== undefined
      ? injectedSupabaseService
      : dynamicSupabaseService;
  const realtimeAdapter = useMemo<RescueRealtimeAdapter>(() => {
    if (injectedRealtimeAdapter) {
      return injectedRealtimeAdapter;
    }
    return supabaseService
      ? createSupabaseRescueRealtimeAdapter(supabaseService)
      : defaultRescueRealtimeAdapter;
  }, [injectedRealtimeAdapter, supabaseService]);
  const voiceProvider = dependencies?.voiceProvider ?? browserVoiceProvider;

  const [onboarding, setOnboarding] = useState<OnboardingState>(() =>
    loadOnboardingState()
  );
  const [passport, setPassport] = useState<EmergencyPassport | null>(null);
  const [passportAuthorized, setPassportAuthorized] = useState(false);
  const [passportAuthenticated, setPassportAuthenticated] = useState(false);
  const [accessibility, setAccessibilityState] =
    useState<AccessibilityPreferences>(() => loadAccessibilityPreferences());
  const [history, setHistory] = useState<EmergencyHistoryRecord[]>(() =>
    loadEmergencyHistory()
  );
  const [contacts, setContacts] = useState<TrustedContact[]>(() =>
    loadTrustedContacts()
  );
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    connectivityProvider.isOnline()
  );
  const [realtimeState, setRealtimeState] = useState<RealtimeConnectionState>(
    () => (connectivityProvider.isOnline() ? 'connected' : 'disconnected')
  );
  const [emergencyType, setEmergencyTypeState] =
    useState<EmergencyType>('medical');
  const [bystanderMode, setBystanderMode] = useState(false);
  const [silentMode, setSilentMode] = useState(false);
  const [activeIncident, setActiveIncident] = useState<IncidentSession | null>(
    () => loadActiveIncident()
  );
  const [lastResolvedIncident, setLastResolvedIncident] =
    useState<IncidentSession | null>(null);
  const [duplicateSosNotice, setDuplicateSosNotice] = useState<string | null>(
    null
  );

  const [locationState, setLocationState] = useState<LocationState>({
    permission: geolocationProvider.isSupported() ? 'prompt' : 'unsupported',
    snapshot: null,
    manualLandmark: '',
    isCapturing: false,
    errorCode: null,
    errorMessage: null,
  });

  const activeIncidentRef = useRef(activeIncident);
  const contactsRef = useRef(contacts);
  const isOnlineRef = useRef(isOnline);

  useEffect(() => {
    activeIncidentRef.current = activeIncident;
  }, [activeIncident]);

  useEffect(() => {
    contactsRef.current = contacts;
  }, [contacts]);

  useEffect(() => {
    isOnlineRef.current = isOnline;
  }, [isOnline]);

  const dispatchDispatchedForSessionIdRef = useRef<string | null>(null);

  useEffect(() => {
    saveOnboardingState(onboarding);
  }, [onboarding]);

  useEffect(() => {
    saveTrustedContacts(contacts);
  }, [contacts]);

  useEffect(() => {
    saveActiveIncident(activeIncident);
  }, [activeIncident]);

  useEffect(() => {
    clearLegacyEmergencyPassport();
  }, []);

  useEffect(() => {
    if (!supabaseService) {
      return;
    }

    const state = { cancelled: false };
    void (async () => {
      const res = await supabaseService.getEmergencyPassport();
      if (state.cancelled) {
        return;
      }
      if (res.ok) {
        setPassportAuthenticated(true);
        if (res.data) {
          setPassport(res.data);
        }
      } else {
        setPassportAuthenticated(false);
      }
    })();

    return () => {
      state.cancelled = true;
    };
  }, [supabaseService]);

  useEffect(() => {
    saveAccessibilityPreferences(accessibility);
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      root.classList.toggle('saathi-large-text', accessibility.largeText);
      root.classList.toggle('saathi-high-contrast', accessibility.highContrast);
      root.classList.toggle(
        'saathi-reduced-motion',
        accessibility.reducedMotion
      );
    }
  }, [accessibility]);

  useEffect(() => {
    saveEmergencyHistory(history);
  }, [history]);

  useEffect(() => {
    if (silentMode) {
      voiceProvider.cancelSpeech();
    }
  }, [silentMode, voiceProvider]);

  // Subscribe to connectivity changes
  useEffect(() => {
    return connectivityProvider.subscribe((online) => {
      setIsOnline(online);
    });
  }, [connectivityProvider]);

  // Check initial geolocation permission without prompting user unexpectedly
  useEffect(() => {
    let active = true;
    void geolocationProvider.queryPermission().then((permission) => {
      if (!active) {
        return;
      }
      setLocationState((prev) => ({
        ...prev,
        permission,
      }));
    });
    return () => {
      active = false;
    };
  }, [geolocationProvider]);

  // Periodically evaluate staleness of cached location snapshot
  useEffect(() => {
    if (!locationState.snapshot) {
      return;
    }
    const timer = window.setInterval(() => {
      setLocationState((prev) => {
        if (!prev.snapshot) {
          return prev;
        }
        const refreshed = refreshLocationSnapshot(prev.snapshot);
        if (
          refreshed.isStale === prev.snapshot.isStale &&
          refreshed.confidence === prev.snapshot.confidence
        ) {
          return prev;
        }
        return {
          ...prev,
          snapshot: refreshed,
        };
      });
    }, 10_000);

    return () => {
      window.clearInterval(timer);
    };
  }, [locationState.snapshot]);

  const refreshLocation = useCallback(async () => {
    setLocationState((prev) => ({
      ...prev,
      isCapturing: true,
      errorCode: null,
      errorMessage: null,
    }));

    const result = await captureLocationOnce(geolocationProvider);

    setLocationState((prev) => ({
      ...prev,
      permission: result.permission,
      snapshot: result.snapshot ?? prev.snapshot,
      isCapturing: false,
      errorCode: result.errorCode,
      errorMessage: result.errorMessage,
    }));

    const currentIncident = activeIncidentRef.current;
    if (isActiveEmergencySession(currentIncident) && result.snapshot) {
      setActiveIncident((prev) =>
        prev ? updateIncidentLocation(prev, result.snapshot) : prev
      );
      if (
        supabaseService &&
        isOnlineRef.current &&
        currentIncident.remoteSessionId
      ) {
        void supabaseService.updateSessionLocation({
          sessionId: currentIncident.remoteSessionId,
          latitude: result.snapshot.latitude,
          longitude: result.snapshot.longitude,
          accuracyMeters: result.snapshot.accuracyMeters,
          locationConfidence: result.snapshot.confidence,
        });
      }
    }
  }, [geolocationProvider, supabaseService]);

  const dispatchForLockedIncident = useCallback(
    async (session: IncidentSession) => {
      const dispatchResult = await dispatchTrustedContactAlerts(
        {
          incidentId: session.id,
          emergencyType: session.emergencyType,
          bystanderMode: session.bystanderMode,
          contacts: contactsRef.current,
          location: session.location,
          manualLandmark: session.manualLandmark,
          isOnline: isOnlineRef.current,
        },
        notificationTransport
      );

      setActiveIncident((prev) => {
        if (prev?.id !== session.id) {
          return prev;
        }
        return applyContactDeliveryResults(
          prev,
          dispatchResult.deliveries,
          isOnlineRef.current
        );
      });
    },
    [notificationTransport]
  );

  // Countdown tick effect
  useEffect(() => {
    if (activeIncident?.status !== 'countdown') {
      return;
    }

    const interval = window.setInterval(() => {
      setActiveIncident((prev) => {
        if (prev?.status !== 'countdown') {
          return prev;
        }
        return tickCountdown(prev);
      });
    }, 1000);

    return () => {
      window.clearInterval(interval);
    };
  }, [activeIncident?.status, activeIncident?.id]);

  // Trigger contact dispatch & Supabase session creation once when incident transitions to 'active'
  useEffect(() => {
    if (activeIncident?.status !== 'active') {
      return;
    }
    if (dispatchDispatchedForSessionIdRef.current === activeIncident.id) {
      return;
    }
    dispatchDispatchedForSessionIdRef.current = activeIncident.id;
    void dispatchForLockedIncident(activeIncident);

    if (
      supabaseService &&
      isOnlineRef.current &&
      !activeIncident.remoteSessionId
    ) {
      const incidentId = activeIncident.id;
      void supabaseService
        .createEmergencySession({
          clientSessionKey: activeIncident.clientSessionKey,
          emergencyType: activeIncident.emergencyType,
          bystanderMode: activeIncident.bystanderMode,
          silentMode: activeIncident.silentMode,
          latitude: activeIncident.location?.latitude ?? null,
          longitude: activeIncident.location?.longitude ?? null,
          accuracyMeters: activeIncident.location?.accuracyMeters ?? null,
          locationConfidence:
            activeIncident.location?.confidence ?? 'unavailable',
          manualLandmark: activeIncident.manualLandmark,
        })
        .then((res) => {
          if (res.ok) {
            setActiveIncident((prev) =>
              prev?.id === incidentId
                ? { ...prev, remoteSessionId: res.data.id }
                : prev
            );
          }
        });
    }
  }, [activeIncident, dispatchForLockedIncident, supabaseService]);

  // Subscribe to real-time Rescue Orbit participant & connection updates
  useEffect(() => {
    if (activeIncident?.status !== 'active') {
      return;
    }

    const incidentId = activeIncident.id;
    const subscriptionId = activeIncident.remoteSessionId ?? incidentId;
    if (
      supabaseService &&
      !activeIncident.remoteSessionId &&
      !dependencies?.realtimeAdapter
    ) {
      return;
    }

    return realtimeAdapter.subscribe(subscriptionId, {
      onConnectionChange: (nextState) => {
        setRealtimeState(nextState);
      },
      onHelperUpdate: (helper) => {
        setActiveIncident((prev) =>
          prev?.id === incidentId ? upsertHelperParticipant(prev, helper) : prev
        );
      },
      onContactResponse: (contactId, status) => {
        setActiveIncident((prev) =>
          prev?.id === incidentId
            ? updateContactResponseStatus(prev, contactId, status)
            : prev
        );
      },
    });
  }, [
    activeIncident?.id,
    activeIncident?.remoteSessionId,
    activeIncident?.status,
    dependencies?.realtimeAdapter,
    realtimeAdapter,
    supabaseService,
  ]);

  const setLanguage = useCallback((language: LanguageCode) => {
    setOnboarding((prev) => ({ ...prev, language }));
  }, []);

  const markPermissionsExplained = useCallback(() => {
    setOnboarding((prev) => ({ ...prev, permissionsExplained: true }));
  }, []);

  const completeOnboarding = useCallback(() => {
    setOnboarding((prev) => ({
      ...prev,
      completed: true,
      permissionsExplained: true,
    }));
  }, []);

  const addTrustedContact = useCallback(
    (input: TrustedContactInput): ContactValidationResult => {
      const validation = validateTrustedContactInput(input);
      if (!validation.valid) {
        return validation;
      }

      const nextOrder = contactsRef.current.length + 1;
      setContacts((prev) => [
        ...prev,
        {
          id: `CNT-${String(Date.now())}-${Math.random().toString(36).slice(2, 6)}`,
          name: validation.value.name,
          phone: validation.value.phone,
          relationship: validation.value.relationship,
          priorityOrder: nextOrder,
          status: 'pending',
        },
      ]);

      if (supabaseService && isOnlineRef.current) {
        void supabaseService.addTrustedContact(validation.value, nextOrder);
      }

      return validation;
    },
    [supabaseService]
  );

  const removeTrustedContact = useCallback((id: string) => {
    setContacts((prev) =>
      prev
        .filter((contact) => contact.id !== id)
        .map((contact, index) => ({
          ...contact,
          priorityOrder: index + 1,
        }))
    );
  }, []);

  const toggleContactVerified = useCallback((id: string) => {
    setContacts((prev) =>
      prev.map((contact) =>
        contact.id === id
          ? {
              ...contact,
              status: contact.status === 'verified' ? 'pending' : 'verified',
            }
          : contact
      )
    );
  }, []);

  const setManualLandmark = useCallback((landmark: string) => {
    const clean = sanitizeTypingText(landmark, 140);
    setLocationState((prev) => ({
      ...prev,
      manualLandmark: clean,
    }));

    setActiveIncident((prev) =>
      prev && isActiveEmergencySession(prev)
        ? updateIncidentLocation(prev, prev.location, clean)
        : prev
    );
  }, []);

  const setEmergencyType = useCallback((type: EmergencyType) => {
    setEmergencyTypeState(type);
    setActiveIncident((prev) =>
      prev ? updateIncidentEmergencyType(prev, type) : prev
    );
  }, []);

  const triggerSos = useCallback(
    (options?: { readonly immediate?: boolean }) => {
      const current = activeIncidentRef.current;
      const snapshot = locationState.snapshot
        ? refreshLocationSnapshot(locationState.snapshot)
        : null;

      const result = startSosCountdown(current, {
        emergencyType,
        bystanderMode,
        silentMode,
        location: snapshot,
        manualLandmark: locationState.manualLandmark,
        contacts: contactsRef.current,
        isOnline: isOnlineRef.current,
        countdownSeconds: options?.immediate ? 0 : 3,
      });

      if (!result.accepted) {
        setDuplicateSosNotice(
          `Emergency session ${result.existingSession.id} is already active. Duplicate SOS prevented.`
        );
        return { accepted: false };
      }

      setDuplicateSosNotice(null);
      setLastResolvedIncident(null);

      let nextSession = result.session;
      if (nextSession.status === 'active') {
        nextSession = lockActiveIncident(nextSession);
      }

      setActiveIncident(nextSession);
      void refreshLocation();
      return { accepted: true };
    },
    [
      bystanderMode,
      emergencyType,
      locationState.manualLandmark,
      locationState.snapshot,
      refreshLocation,
      silentMode,
    ]
  );

  const confirmSendNow = useCallback(() => {
    setActiveIncident((prev) => {
      if (prev?.status !== 'countdown') {
        return prev;
      }
      return lockActiveIncident(prev);
    });
  }, []);

  const cancelSosCountdown = useCallback(() => {
    setActiveIncident((prev) => {
      if (prev?.status !== 'countdown') {
        return prev;
      }
      dispatchDispatchedForSessionIdRef.current = null;
      return cancelCountdownState(prev);
    });
  }, []);

  const retryContactNotifications = useCallback(async () => {
    const current = activeIncidentRef.current;
    if (current?.status !== 'active') {
      return;
    }
    await dispatchForLockedIncident(current);
  }, [dispatchForLockedIncident]);

  const markSafe = useCallback(() => {
    setActiveIncident((prev) => {
      if (prev?.status !== 'active') {
        return prev;
      }
      const resolved = resolveIncidentSafe(prev);
      setLastResolvedIncident(resolved);
      setHistory((prevHistory) => [
        {
          id: resolved.id,
          emergencyType: resolved.emergencyType,
          status: 'resolved_safe',
          triggeredAt: resolved.triggeredAt,
          resolvedAt: resolved.resolvedAt ?? Date.now(),
          bystanderMode: resolved.bystanderMode,
          silentMode: resolved.silentMode,
          resolutionSummary: 'Marked safe by user',
        },
        ...prevHistory,
      ]);
      dispatchDispatchedForSessionIdRef.current = null;
      return null;
    });
  }, []);

  const savePassport = useCallback(
    async (
      nextPassport: EmergencyPassport
    ): Promise<{
      readonly ok: boolean;
      readonly persistedToServer: boolean;
      readonly error?: string;
    }> => {
      clearLegacyEmergencyPassport();

      if (supabaseService) {
        const res = await supabaseService.upsertEmergencyPassport(nextPassport);
        if (!res.ok) {
          return {
            ok: false,
            persistedToServer: false,
            error: res.message,
          };
        }
        setPassportAuthenticated(true);
        setPassport(res.data);
        if (isOnlineRef.current) {
          void supabaseService.upsertUserProfile({
            displayName: res.data.fullName,
            preferredLanguage: res.data.preferredLanguage,
          });
        }
        return { ok: true, persistedToServer: true };
      }

      // Local/demo mode without Supabase: keep strictly in-memory for the active session only.
      setPassport(nextPassport);
      return { ok: true, persistedToServer: false };
    },
    [supabaseService]
  );

  const revokePassportSharing = useCallback(async (): Promise<{
    readonly ok: boolean;
    readonly error?: string;
  }> => {
    if (supabaseService) {
      const res = await supabaseService.revokePassportSosSharing();
      if (!res.ok) {
        return { ok: false, error: res.message };
      }
    }

    setPassport((prev) =>
      prev
        ? {
            ...prev,
            shareDuringSos: false,
            updatedAt: Date.now(),
          }
        : null
    );
    return { ok: true };
  }, [supabaseService]);

  const deletePassport = useCallback(async (): Promise<{
    readonly ok: boolean;
    readonly error?: string;
  }> => {
    clearLegacyEmergencyPassport();
    if (supabaseService) {
      const res = await supabaseService.deleteEmergencyPassport();
      if (!res.ok) {
        return { ok: false, error: res.message };
      }
    }

    setPassport(null);
    setPassportAuthorized(false);
    return { ok: true };
  }, [supabaseService]);

  const setAccessibility = useCallback((prefs: AccessibilityPreferences) => {
    setAccessibilityState(prefs);
  }, []);

  const appendSilentRescueNote = useCallback((note: string) => {
    const clean = sanitizePlainText(note, 160);
    if (!clean) {
      return;
    }
    setActiveIncident((prev) => {
      if (prev?.status !== 'active') {
        return prev;
      }
      const now = Date.now();
      return {
        ...prev,
        timeline: [
          ...prev.timeline,
          {
            id: `SILENT-NOTE-${String(now)}`,
            type: 'SILENT_RESCUE_NOTE',
            label: `Text Check-In: ${clean}`,
            timestamp: now,
            actor: prev.bystanderMode ? 'bystander' : 'victim',
          },
        ],
      };
    });
  }, []);

  const clearResolvedIncident = useCallback(() => {
    setLastResolvedIncident(null);
  }, []);

  const dismissDuplicateNotice = useCallback(() => {
    setDuplicateSosNotice(null);
  }, []);

  const clearDeviceData = useCallback(() => {
    clearSensitiveDeviceData();
    setActiveIncident(null);
    setLastResolvedIncident(null);
    setContacts([]);
    setHistory([]);
    setPassport(null);
    setPassportAuthorized(false);
    setLocationState((prev) => ({
      ...prev,
      snapshot: null,
      manualLandmark: '',
    }));
  }, []);

  useEffect(() => {
    if (injectedSupabaseService !== undefined || !isSupabaseConfigured()) {
      return;
    }

    const state = { cancelled: false };
    let authUnsubscribe: (() => void) | null = null;

    void Promise.all([
      import('@/lib/supabaseClient'),
      import('@/services/supabaseEmergencyService'),
    ]).then(([clientMod, serviceMod]) => {
      if (state.cancelled) {
        return;
      }
      const client = clientMod.getSupabaseClient();
      if (!client) {
        return;
      }
      setDynamicSupabaseService(
        serviceMod.createSupabaseEmergencyService(client)
      );
      const {
        data: { subscription },
      } = client.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_OUT') {
          clearDeviceData();
        }
      });
      authUnsubscribe = () => {
        subscription.unsubscribe();
      };
    });

    return () => {
      state.cancelled = true;
      authUnsubscribe?.();
    };
  }, [injectedSupabaseService, clearDeviceData]);

  const effectiveRealtimeState: RealtimeConnectionState = isOnline
    ? realtimeState
    : 'disconnected';

  const backendMode: 'supabase' | 'local' = supabaseService
    ? 'supabase'
    : 'local';

  const passportPersistenceMode: 'authenticated_server' | 'session_only' =
    supabaseService && passportAuthenticated
      ? 'authenticated_server'
      : 'session_only';

  const value = useMemo<EmergencyContextValue>(
    () => ({
      onboarding,
      contacts,
      locationState,
      isOnline,
      realtimeState: effectiveRealtimeState,
      backendMode,
      emergencyType,
      bystanderMode,
      silentMode,
      activeIncident,
      lastResolvedIncident,
      duplicateSosNotice,
      passport,
      passportAuthorized,
      passportPersistenceMode,
      accessibility,
      history,
      voiceProvider,
      setLanguage,
      markPermissionsExplained,
      completeOnboarding,
      addTrustedContact,
      removeTrustedContact,
      toggleContactVerified,
      refreshLocation,
      setManualLandmark,
      setEmergencyType,
      setBystanderMode,
      setSilentMode,
      triggerSos,
      confirmSendNow,
      cancelSosCountdown,
      retryContactNotifications,
      markSafe,
      clearResolvedIncident,
      dismissDuplicateNotice,
      savePassport,
      revokePassportSharing,
      deletePassport,
      setPassportAuthorized,
      setAccessibility,
      appendSilentRescueNote,
      clearDeviceData,
    }),
    [
      onboarding,
      contacts,
      locationState,
      isOnline,
      effectiveRealtimeState,
      backendMode,
      emergencyType,
      bystanderMode,
      silentMode,
      activeIncident,
      lastResolvedIncident,
      duplicateSosNotice,
      passport,
      passportAuthorized,
      passportPersistenceMode,
      accessibility,
      history,
      voiceProvider,
      setLanguage,
      markPermissionsExplained,
      completeOnboarding,
      addTrustedContact,
      removeTrustedContact,
      toggleContactVerified,
      refreshLocation,
      setManualLandmark,
      setEmergencyType,
      triggerSos,
      confirmSendNow,
      cancelSosCountdown,
      retryContactNotifications,
      markSafe,
      clearResolvedIncident,
      dismissDuplicateNotice,
      savePassport,
      revokePassportSharing,
      deletePassport,
      setAccessibility,
      appendSilentRescueNote,
      clearDeviceData,
    ]
  );

  return (
    <EmergencyContext.Provider value={value}>
      {children}
    </EmergencyContext.Provider>
  );
}

export function useEmergency(): EmergencyContextValue {
  const context = useContext(EmergencyContext);
  if (!context) {
    throw new Error('useEmergency must be used within an EmergencyProvider');
  }
  return context;
}
