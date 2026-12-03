import type {
  ContactDeliveryRecord,
  EmergencyType,
  IncidentSession,
  LocationSnapshot,
  OrbitHelperParticipant,
  OrbitParticipantStatus,
  TimelineActorRole,
  TimelineEvent,
  TimelineEventType,
  TrustedContact,
} from '@/types/emergency';

export const DEFAULT_COUNTDOWN_SECONDS = 3;

export interface StartSosParams {
  readonly emergencyType: EmergencyType;
  readonly bystanderMode: boolean;
  readonly silentMode: boolean;
  readonly location: LocationSnapshot | null;
  readonly manualLandmark?: string;
  readonly contacts: readonly TrustedContact[];
  readonly isOnline: boolean;
  readonly now?: number;
  readonly countdownSeconds?: number;
}

export type StartSosResult =
  | {
      readonly accepted: true;
      readonly session: IncidentSession;
    }
  | {
      readonly accepted: false;
      readonly reason: 'duplicate_session';
      readonly existingSession: IncidentSession;
    };

function createTimelineEvent(
  type: TimelineEventType,
  label: string,
  actor: TimelineActorRole,
  timestamp: number,
  detail?: string
): TimelineEvent {
  return {
    id: `${type}-${String(timestamp)}-${Math.random().toString(36).slice(2, 7)}`,
    type,
    label,
    detail,
    timestamp,
    actor,
  };
}

export function isActiveEmergencySession(
  session: IncidentSession | null
): session is IncidentSession {
  return (
    session !== null &&
    (session.status === 'countdown' || session.status === 'active')
  );
}

export function startSosCountdown(
  currentSession: IncidentSession | null,
  params: StartSosParams
): StartSosResult {
  if (isActiveEmergencySession(currentSession)) {
    return {
      accepted: false,
      reason: 'duplicate_session',
      existingSession: currentSession,
    };
  }

  const now = params.now ?? Date.now();
  const countdown = params.countdownSeconds ?? DEFAULT_COUNTDOWN_SECONDS;
  const actor: TimelineActorRole = params.bystanderMode
    ? 'bystander'
    : 'victim';
  const sessionId = `INC-${String(now).slice(-6)}`;

  const initialDeliveries: ContactDeliveryRecord[] = params.contacts.map(
    (contact) => ({
      contactId: contact.id,
      contactName: contact.name,
      contactPhone: contact.phone,
      status: params.isOnline ? 'sending' : 'queued_offline',
      updatedAt: now,
      errorReason: params.isOnline
        ? undefined
        : 'Waiting for network — alert not yet delivered.',
    })
  );

  const trimmedLandmark = params.manualLandmark?.trim();
  const session: IncidentSession = {
    id: sessionId,
    clientSessionKey: `${sessionId}-${Math.random().toString(36).slice(2, 8)}`,
    status: countdown <= 0 ? 'active' : 'countdown',
    emergencyType: params.emergencyType,
    bystanderMode: params.bystanderMode,
    silentMode: params.silentMode,
    triggeredAt: now,
    countdownRemainingSec: Math.max(0, countdown),
    currentOrbit: 1,
    location: params.location,
    manualLandmark:
      trimmedLandmark && trimmedLandmark.length > 0
        ? trimmedLandmark
        : undefined,
    contactDeliveries: initialDeliveries,
    isOfflineAtTrigger: !params.isOnline,
    timeline: [
      createTimelineEvent(
        countdown <= 0 ? 'SOS_TRIGGERED' : 'SOS_COUNTDOWN_STARTED',
        countdown <= 0
          ? 'SOS alert activated immediately'
          : `SOS ${String(countdown)}s countdown started`,
        actor,
        now,
        params.bystanderMode
          ? 'Triggered in Bystander Mode on behalf of someone else.'
          : undefined
      ),
    ],
  };

  return {
    accepted: true,
    session,
  };
}

export function tickCountdown(
  session: IncidentSession,
  now: number = Date.now()
): IncidentSession {
  if (session.status !== 'countdown') {
    return session;
  }

  const nextRemaining = Math.max(0, session.countdownRemainingSec - 1);
  if (nextRemaining > 0) {
    return {
      ...session,
      countdownRemainingSec: nextRemaining,
    };
  }

  return lockActiveIncident(session, now);
}

export function lockActiveIncident(
  session: IncidentSession,
  now: number = Date.now()
): IncidentSession {
  if (session.status === 'active') {
    return session;
  }
  if (session.status === 'resolved_safe') {
    return session;
  }

  const actor: TimelineActorRole = session.bystanderMode
    ? 'bystander'
    : 'victim';

  const eventsToAppend: TimelineEvent[] = [
    createTimelineEvent(
      'SOS_TRIGGERED',
      'SOS emergency session locked and active',
      actor,
      now
    ),
    session.location
      ? createTimelineEvent(
          'LOCATION_LOCKED',
          session.location.isApproximate
            ? `Approximate location attached (±${String(session.location.accuracyMeters)}m)`
            : `GPS location attached (±${String(session.location.accuracyMeters)}m)`,
          'system',
          now
        )
      : createTimelineEvent(
          'LOCATION_UNAVAILABLE',
          'GPS unavailable — manual landmark or retry ready',
          'system',
          now,
          session.manualLandmark
            ? `Landmark: ${session.manualLandmark}`
            : undefined
        ),
    createTimelineEvent(
      'ORBIT_DISPATCHED',
      'Orbit 1 (250m) rescue coordination started',
      'system',
      now
    ),
  ];

  return {
    ...session,
    status: 'active',
    countdownRemainingSec: 0,
    timeline: [...session.timeline, ...eventsToAppend],
  };
}

export function cancelCountdown(session: IncidentSession | null): null {
  if (session?.status !== 'countdown') {
    return null;
  }
  return null;
}

export function updateIncidentEmergencyType(
  session: IncidentSession,
  emergencyType: EmergencyType
): IncidentSession {
  if (session.status === 'resolved_safe') {
    return session;
  }
  return {
    ...session,
    emergencyType,
  };
}

export function updateIncidentLocation(
  session: IncidentSession,
  location: LocationSnapshot | null,
  manualLandmark?: string,
  now: number = Date.now()
): IncidentSession {
  if (session.status === 'resolved_safe') {
    return session;
  }

  const nextLandmark =
    manualLandmark !== undefined
      ? manualLandmark.trim() || undefined
      : session.manualLandmark;

  const nextTimeline = [...session.timeline];
  if (location) {
    nextTimeline.push(
      createTimelineEvent(
        'LOCATION_LOCKED',
        location.isApproximate
          ? `Location updated (Approximate ±${String(location.accuracyMeters)}m)`
          : `Location updated (±${String(location.accuracyMeters)}m)`,
        'system',
        now
      )
    );
  }

  return {
    ...session,
    location,
    manualLandmark: nextLandmark,
    timeline: nextTimeline,
  };
}

export function applyContactDeliveryResults(
  session: IncidentSession,
  deliveries: readonly ContactDeliveryRecord[],
  isOnline: boolean,
  now: number = Date.now()
): IncidentSession {
  if (session.status === 'resolved_safe') {
    return session;
  }

  const notifiedCount = deliveries.filter(
    (record) => record.status === 'notified'
  ).length;
  const failedCount = deliveries.filter(
    (record) => record.status === 'failed'
  ).length;
  const queuedCount = deliveries.filter(
    (record) => record.status === 'queued_offline'
  ).length;

  const nextTimeline = [...session.timeline];

  if (deliveries.length > 0) {
    if (!isOnline || queuedCount > 0) {
      nextTimeline.push(
        createTimelineEvent(
          'OFFLINE_QUEUED',
          `Offline: ${String(queuedCount)} trusted contact alert(s) NOT delivered`,
          'network',
          now,
          'Use 112 call or SMS fallback while offline.'
        )
      );
    } else if (failedCount > 0 && notifiedCount === 0) {
      nextTimeline.push(
        createTimelineEvent(
          'CONTACTS_DELIVERY_FAILED',
          `Delivery failed for ${String(failedCount)} trusted contact(s)`,
          'network',
          now,
          'Alerts were not delivered. Use SMS fallback or 112.'
        )
      );
    } else if (notifiedCount > 0) {
      nextTimeline.push(
        createTimelineEvent(
          'CONTACTS_NOTIFIED',
          `${String(notifiedCount)} trusted contact(s) notified`,
          'network',
          now,
          failedCount > 0
            ? `${String(failedCount)} contact(s) could not be reached.`
            : undefined
        )
      );
    }
  }

  return {
    ...session,
    contactDeliveries: deliveries,
    timeline: nextTimeline,
  };
}

export function resolveIncidentSafe(
  session: IncidentSession,
  now: number = Date.now()
): IncidentSession {
  if (session.status === 'resolved_safe') {
    return session;
  }

  const actor: TimelineActorRole = session.bystanderMode
    ? 'bystander'
    : 'victim';

  return {
    ...session,
    status: 'resolved_safe',
    resolvedAt: now,
    timeline: [
      ...session.timeline,
      createTimelineEvent(
        'RESOLVED_SAFE',
        'Marked safe — emergency session closed',
        actor,
        now
      ),
    ],
  };
}

export function upsertHelperParticipant(
  session: IncidentSession,
  helper: OrbitHelperParticipant,
  now: number = Date.now()
): IncidentSession {
  if (session.status === 'resolved_safe') {
    return session;
  }

  const existingHelpers = session.helpers ?? [];
  const existing = existingHelpers.find((item) => item.id === helper.id);
  const nextHelpers = existing
    ? existingHelpers.map((item) => (item.id === helper.id ? helper : item))
    : [...existingHelpers, helper];

  const nextTimeline = [...session.timeline];
  if (existing?.status !== helper.status) {
    if (helper.status === 'accepted' || helper.status === 'en_route') {
      nextTimeline.push(
        createTimelineEvent(
          'HELPER_ACCEPTED',
          `${helper.name} accepted assistance`,
          'system',
          now,
          helper.etaSeconds !== undefined
            ? `ETA ~${String(Math.max(1, Math.ceil(helper.etaSeconds / 60)))} min`
            : undefined
        )
      );
    } else if (helper.status === 'arrived') {
      nextTimeline.push(
        createTimelineEvent(
          'HELPER_ARRIVED',
          `${helper.name} arrived at emergency location`,
          'system',
          now
        )
      );
    } else if (helper.status === 'completed') {
      nextTimeline.push(
        createTimelineEvent(
          'ASSISTANCE_COMPLETED',
          `${helper.name} completed assistance handoff`,
          'system',
          now
        )
      );
    }
  }

  return {
    ...session,
    currentOrbit:
      helper.orbitTier > session.currentOrbit
        ? helper.orbitTier
        : session.currentOrbit,
    helpers: nextHelpers,
    timeline: nextTimeline,
  };
}

export function updateContactResponseStatus(
  session: IncidentSession,
  contactId: string,
  status: OrbitParticipantStatus,
  now: number = Date.now()
): IncidentSession {
  if (session.status === 'resolved_safe') {
    return session;
  }

  const targetContact = session.contactDeliveries.find(
    (record) => record.contactId === contactId
  );
  if (!targetContact) {
    return session;
  }

  const prevResponses = session.contactResponses ?? {};
  const prevStatus = prevResponses[contactId];

  const nextTimeline = [...session.timeline];
  if (prevStatus !== status) {
    if (status === 'accepted' || status === 'en_route') {
      nextTimeline.push(
        createTimelineEvent(
          'CONTACT_ACKNOWLEDGED',
          `${targetContact.contactName} accepted & is responding`,
          'system',
          now
        )
      );
    } else if (status === 'completed') {
      nextTimeline.push(
        createTimelineEvent(
          'ASSISTANCE_COMPLETED',
          `${targetContact.contactName} confirmed assistance completed`,
          'system',
          now
        )
      );
    }
  }

  return {
    ...session,
    contactResponses: {
      ...prevResponses,
      [contactId]: status,
    },
    timeline: nextTimeline,
  };
}
