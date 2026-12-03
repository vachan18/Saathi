import {
  buildRescueOrbitModel,
  type RescueOrbitModel,
} from '@/lib/rescueOrbit';
import type {
  IncidentSession,
  LocationState,
  OrbitParticipantStatus,
  TimelineEvent,
} from '@/types/emergency';
import type { RelayTaskStatus } from '@/types/relay';

export type SimulatorRole = 'all' | 'victim' | 'family' | 'helper';

export interface SimulatedTask {
  readonly id: string;
  readonly title: string;
  readonly category: string;
  readonly status: RelayTaskStatus;
  readonly assignedTo: string | null;
  readonly progressNote?: string;
}

export interface SimulatorSessionState {
  readonly version: number;
  readonly incident: IncidentSession | null;
  readonly locationState: LocationState;
  readonly familyAlertReceived: boolean;
  readonly familyAcknowledged: boolean;
  readonly helperDiscovered: boolean;
  readonly helperOffered: boolean;
  readonly task: SimulatedTask | null;
  readonly lastUpdatedAt: number;
}

const SIMULATOR_STORAGE_KEY = 'saathi30.v1.simulator_state';
const SIMULATOR_CHANNEL_NAME = 'saathi30.simulator.v1';

export const SYNTHETIC_VICTIM = {
  id: 'sim-victim-1',
  name: '[SIMULATED] Priya Sharma',
} as const;

export const SYNTHETIC_FAMILY = {
  id: 'sim-family-1',
  name: '[SIMULATED] Meera Sharma',
  phone: '+91 98XXX 00001 (Simulated)',
} as const;

export const SYNTHETIC_HELPER = {
  id: 'sim-helper-1',
  name: '[SIMULATED] Dr. Kavita Rao',
  distanceMeters: 180,
  etaSeconds: 90,
} as const;

export function createInitialSimulatorState(
  now: number = Date.now()
): SimulatorSessionState {
  return {
    version: 1,
    incident: null,
    locationState: {
      permission: 'granted',
      snapshot: null,
      manualLandmark: '',
      isCapturing: false,
      errorCode: null,
      errorMessage: null,
    },
    familyAlertReceived: false,
    familyAcknowledged: false,
    helperDiscovered: false,
    helperOffered: false,
    task: null,
    lastUpdatedAt: now,
  };
}

function makeSimEvent(
  type: TimelineEvent['type'],
  label: string,
  timestamp: number,
  detail?: string
): TimelineEvent {
  return {
    id: `SIM-EVT-${String(timestamp)}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    label: `[SIMULATED] ${label}`,
    detail,
    timestamp,
    actor: 'system',
  };
}

export function simActivateSos(
  state: SimulatorSessionState,
  now: number = Date.now()
): SimulatorSessionState {
  if (state.incident?.status === 'active') {
    return state;
  }

  const locationSnapshot = {
    latitude: 12.9716,
    longitude: 77.5946,
    accuracyMeters: 12,
    timestamp: now,
    isApproximate: false,
    isStale: false,
    confidence: 'high' as const,
    source: 'gps' as const,
  };

  const incident: IncidentSession = {
    id: 'SIM-INC-001',
    clientSessionKey: `sim-${String(now)}`,
    status: 'active',
    emergencyType: 'medical',
    bystanderMode: false,
    silentMode: false,
    triggeredAt: now,
    countdownRemainingSec: 0,
    currentOrbit: 1,
    location: locationSnapshot,
    contactDeliveries: [
      {
        contactId: SYNTHETIC_FAMILY.id,
        contactName: SYNTHETIC_FAMILY.name,
        contactPhone: SYNTHETIC_FAMILY.phone,
        status: 'notified',
        updatedAt: now,
      },
    ],
    contactResponses: {},
    helpers: [],
    isOfflineAtTrigger: false,
    timeline: [
      makeSimEvent(
        'SOS_TRIGGERED',
        'Simulated SOS activated by Priya Sharma',
        now,
        'No real emergency services were contacted.'
      ),
      makeSimEvent(
        'CONTACTS_NOTIFIED',
        'Simulated alert delivered to Meera Sharma (Family)',
        now
      ),
    ],
  };

  return {
    version: state.version + 1,
    incident,
    locationState: {
      ...state.locationState,
      snapshot: locationSnapshot,
    },
    familyAlertReceived: true,
    familyAcknowledged: false,
    helperDiscovered: false,
    helperOffered: false,
    task: {
      id: 'SIM-TSK-001',
      title: '[SIMULATED] Provide first-aid & stay with Priya',
      category: 'medical_aid',
      status: 'OFFERED',
      assignedTo: null,
    },
    lastUpdatedAt: now,
  };
}

export function simShareLocation(
  state: SimulatorSessionState,
  now: number = Date.now()
): SimulatorSessionState {
  if (state.incident?.status !== 'active') {
    return state;
  }

  const nextSnapshot = {
    latitude: 12.97165,
    longitude: 77.59468,
    accuracyMeters: 8,
    timestamp: now,
    isApproximate: false,
    isStale: false,
    confidence: 'high' as const,
    source: 'gps' as const,
  };

  return {
    ...state,
    version: state.version + 1,
    locationState: {
      ...state.locationState,
      snapshot: nextSnapshot,
    },
    incident: {
      ...state.incident,
      location: nextSnapshot,
      timeline: [
        ...state.incident.timeline,
        makeSimEvent(
          'LOCATION_LOCKED',
          'Simulated GPS location refreshed (±8m)',
          now
        ),
      ],
    },
    lastUpdatedAt: now,
  };
}

export function simFamilyAcknowledge(
  state: SimulatorSessionState,
  now: number = Date.now()
): SimulatorSessionState {
  if (state.incident?.status !== 'active' || state.familyAcknowledged) {
    return state;
  }

  const nextResponses: Readonly<Record<string, OrbitParticipantStatus>> = {
    ...(state.incident.contactResponses ?? {}),
    [SYNTHETIC_FAMILY.id]: 'accepted',
  };

  return {
    ...state,
    version: state.version + 1,
    familyAcknowledged: true,
    incident: {
      ...state.incident,
      contactResponses: nextResponses,
      timeline: [
        ...state.incident.timeline,
        makeSimEvent(
          'CONTACT_ACKNOWLEDGED',
          'Meera Sharma (Family) acknowledged simulated alert',
          now
        ),
      ],
    },
    lastUpdatedAt: now,
  };
}

export function simHelperDiscoverAndOffer(
  state: SimulatorSessionState,
  now: number = Date.now()
): SimulatorSessionState {
  if (state.incident?.status !== 'active' || state.helperOffered) {
    return state;
  }

  return {
    ...state,
    version: state.version + 1,
    helperDiscovered: true,
    helperOffered: true,
    incident: {
      ...state.incident,
      currentOrbit: 2,
      helpers: [
        {
          id: SYNTHETIC_HELPER.id,
          name: SYNTHETIC_HELPER.name,
          status: 'notified',
          orbitTier: 2,
          distanceMeters: SYNTHETIC_HELPER.distanceMeters,
          etaSeconds: SYNTHETIC_HELPER.etaSeconds,
          detail: 'Simulated nearby helper offering assistance',
          updatedAt: now,
        },
      ],
      timeline: [
        ...state.incident.timeline,
        makeSimEvent(
          'ORBIT_DISPATCHED',
          'Dr. Kavita Rao discovered incident & offered assistance',
          now
        ),
      ],
    },
    lastUpdatedAt: now,
  };
}

export function simHelperAcceptTask(
  state: SimulatorSessionState,
  now: number = Date.now()
): SimulatorSessionState {
  if (state.incident?.status !== 'active' || state.task?.status !== 'OFFERED') {
    return state;
  }

  return {
    ...state,
    version: state.version + 1,
    helperDiscovered: true,
    helperOffered: true,
    task: {
      ...state.task,
      status: 'ACCEPTED',
      assignedTo: SYNTHETIC_HELPER.name,
    },
    incident: {
      ...state.incident,
      currentOrbit: 2,
      helpers: [
        {
          id: SYNTHETIC_HELPER.id,
          name: SYNTHETIC_HELPER.name,
          status: 'accepted',
          orbitTier: 2,
          distanceMeters: SYNTHETIC_HELPER.distanceMeters,
          etaSeconds: SYNTHETIC_HELPER.etaSeconds,
          detail: 'Simulated responder accepted task',
          updatedAt: now,
        },
      ],
      timeline: [
        ...state.incident.timeline,
        makeSimEvent(
          'HELPER_ACCEPTED',
          'Dr. Kavita Rao accepted first-aid task',
          now
        ),
      ],
    },
    lastUpdatedAt: now,
  };
}

export function simHelperUpdateProgress(
  state: SimulatorSessionState,
  now: number = Date.now()
): SimulatorSessionState {
  if (
    state.incident?.status !== 'active' ||
    state.task?.status !== 'ACCEPTED'
  ) {
    return state;
  }

  return {
    ...state,
    version: state.version + 1,
    task: {
      ...state.task,
      status: 'IN_PROGRESS',
      progressNote: '[SIMULATED] En route — 90s away',
    },
    incident: {
      ...state.incident,
      helpers: [
        {
          id: SYNTHETIC_HELPER.id,
          name: SYNTHETIC_HELPER.name,
          status: 'en_route',
          orbitTier: 2,
          distanceMeters: 80,
          etaSeconds: 45,
          detail: '[SIMULATED] En route — 80m away',
          updatedAt: now,
        },
      ],
      timeline: [
        ...state.incident.timeline,
        makeSimEvent(
          'HELPER_ARRIVED',
          'Dr. Kavita Rao is en route to simulated location',
          now
        ),
      ],
    },
    lastUpdatedAt: now,
  };
}

export function simHelperCompleteTask(
  state: SimulatorSessionState,
  now: number = Date.now()
): SimulatorSessionState {
  if (
    state.incident?.status !== 'active' ||
    !state.task ||
    (state.task.status !== 'IN_PROGRESS' && state.task.status !== 'ACCEPTED')
  ) {
    return state;
  }

  return {
    ...state,
    version: state.version + 1,
    task: {
      ...state.task,
      status: 'COMPLETED',
      progressNote: '[SIMULATED] Assistance completed & handoff verified',
    },
    incident: {
      ...state.incident,
      helpers: [
        {
          id: SYNTHETIC_HELPER.id,
          name: SYNTHETIC_HELPER.name,
          status: 'completed',
          orbitTier: 2,
          distanceMeters: 0,
          detail: 'Simulated assistance completed',
          updatedAt: now,
        },
      ],
      timeline: [
        ...state.incident.timeline,
        makeSimEvent(
          'ASSISTANCE_COMPLETED',
          'Dr. Kavita Rao completed simulated assistance',
          now
        ),
      ],
    },
    lastUpdatedAt: now,
  };
}

export function simResolveIncident(
  state: SimulatorSessionState,
  now: number = Date.now()
): SimulatorSessionState {
  if (state.incident?.status !== 'active') {
    return state;
  }

  return {
    ...state,
    version: state.version + 1,
    incident: {
      ...state.incident,
      status: 'resolved_safe',
      resolvedAt: now,
      timeline: [
        ...state.incident.timeline,
        makeSimEvent(
          'RESOLVED_SAFE',
          'Simulated incident resolved safely',
          now
        ),
      ],
    },
    lastUpdatedAt: now,
  };
}

export function getSimulatedOrbitModel(
  state: SimulatorSessionState
): RescueOrbitModel | null {
  if (!state.incident) {
    return null;
  }
  return buildRescueOrbitModel(
    state.incident,
    state.locationState,
    'connected'
  );
}

export function loadSimulatorState(): SimulatorSessionState {
  if (typeof window === 'undefined' || !('localStorage' in window)) {
    return createInitialSimulatorState();
  }
  try {
    const raw = window.localStorage.getItem(SIMULATOR_STORAGE_KEY);
    if (!raw) {
      return createInitialSimulatorState();
    }
    return JSON.parse(raw) as SimulatorSessionState;
  } catch {
    return createInitialSimulatorState();
  }
}

export function publishSimulatorState(state: SimulatorSessionState): void {
  if (typeof window !== 'undefined' && 'localStorage' in window) {
    try {
      window.localStorage.setItem(SIMULATOR_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage errors
    }
  }
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const channel = new BroadcastChannel(SIMULATOR_CHANNEL_NAME);
      channel.postMessage(state);
      channel.close();
    } catch {
      // Ignore BroadcastChannel errors
    }
  }
}

export function subscribeSimulatorState(
  listener: (state: SimulatorSessionState) => void
): () => void {
  if (typeof window === 'undefined') {
    return () => undefined;
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === SIMULATOR_STORAGE_KEY && event.newValue) {
      try {
        listener(JSON.parse(event.newValue) as SimulatorSessionState);
      } catch {
        // Ignore malformed storage payload
      }
    }
  };

  window.addEventListener('storage', handleStorage);

  let channel: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      channel = new BroadcastChannel(SIMULATOR_CHANNEL_NAME);
      channel.onmessage = (event: MessageEvent<SimulatorSessionState>) => {
        listener(event.data);
      };
    } catch {
      channel = null;
    }
  }

  return () => {
    window.removeEventListener('storage', handleStorage);
    channel?.close();
  };
}
