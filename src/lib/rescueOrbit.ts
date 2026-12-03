import { formatCoordinates } from '@/lib/location';
import type {
  ContactNotificationStatus,
  IncidentSession,
  LocationConfidenceTier,
  LocationState,
  OrbitHelperParticipant,
  OrbitParticipant,
  OrbitParticipantStatus,
  OrbitTier,
  RealtimeConnectionState,
} from '@/types/emergency';

export const ORBIT_VIEWBOX_SIZE = 400;
export const ORBIT_CENTER = 200;

const ORBIT_RING_RADII: Record<OrbitTier, number> = {
  1: 72,
  2: 120,
  3: 168,
};

export interface OrbitPositionedParticipant {
  readonly participant: OrbitParticipant;
  readonly x: number;
  readonly y: number;
  readonly xPercent: number;
  readonly yPercent: number;
  readonly angleDeg: number;
  readonly radiusPx: number;
}

export interface OrbitCenterNode {
  readonly incidentId: string;
  readonly label: string;
  readonly coordinatesText: string | null;
  readonly accuracyMeters: number | null;
  readonly confidence: LocationConfidenceTier;
  readonly isStale: boolean;
  readonly isApproximate: boolean;
  readonly manualLandmark?: string;
  readonly lastUpdatedAt: number | null;
}

export interface RescueOrbitModel {
  readonly center: OrbitCenterNode;
  readonly currentOrbit: OrbitTier;
  readonly realtimeState: RealtimeConnectionState;
  readonly nodes: readonly OrbitPositionedParticipant[];
  readonly totalCount: number;
  readonly activeResponderCount: number;
  readonly completedCount: number;
  readonly unconfirmedCount: number;
  readonly summaryText: string;
}

const ACTIVE_RESPONDER_STATUSES: ReadonlySet<OrbitParticipantStatus> = new Set([
  'accepted',
  'en_route',
  'arrived',
]);

export function isConfirmedActiveResponder(
  status: OrbitParticipantStatus
): boolean {
  return ACTIVE_RESPONDER_STATUSES.has(status);
}

function mapDeliveryStatusToParticipantStatus(
  status: ContactNotificationStatus
): OrbitParticipantStatus {
  switch (status) {
    case 'notified':
      return 'notified';
    case 'sending':
      return 'pending';
    case 'queued_offline':
      return 'queued_offline';
    case 'failed':
      return 'failed';
  }
}

function mapHelperToParticipant(
  helper: OrbitHelperParticipant
): OrbitParticipant {
  return {
    id: helper.id,
    name: helper.name,
    role: 'helper',
    status: helper.status,
    isActiveResponder: isConfirmedActiveResponder(helper.status),
    isCompleted: helper.status === 'completed',
    orbitTier: helper.orbitTier,
    distanceMeters: helper.distanceMeters,
    etaSeconds: helper.etaSeconds,
    detail: helper.detail,
    updatedAt: helper.updatedAt,
  };
}

export function buildRescueOrbitModel(
  incident: IncidentSession,
  locationState: LocationState,
  realtimeState: RealtimeConnectionState
): RescueOrbitModel {
  const effectiveSnapshot = incident.location ?? locationState.snapshot;
  const effectiveLandmark =
    incident.manualLandmark ?? (locationState.manualLandmark || undefined);

  const center: OrbitCenterNode = {
    incidentId: incident.id,
    label: effectiveSnapshot
      ? effectiveSnapshot.isStale
        ? 'Emergency Location (Stale)'
        : effectiveSnapshot.isApproximate
          ? 'Emergency Location (Approximate)'
          : 'Emergency Location (Locked)'
      : 'Emergency Location (GPS Unavailable)',
    coordinatesText: effectiveSnapshot
      ? formatCoordinates(
          effectiveSnapshot.latitude,
          effectiveSnapshot.longitude
        )
      : null,
    accuracyMeters: effectiveSnapshot ? effectiveSnapshot.accuracyMeters : null,
    confidence: effectiveSnapshot
      ? effectiveSnapshot.confidence
      : 'unavailable',
    isStale: effectiveSnapshot?.isStale ?? false,
    isApproximate: effectiveSnapshot?.isApproximate ?? false,
    manualLandmark: effectiveLandmark,
    lastUpdatedAt: effectiveSnapshot?.timestamp ?? null,
  };

  const contactResponses = incident.contactResponses ?? {};
  const contactParticipants: OrbitParticipant[] =
    incident.contactDeliveries.map((delivery) => {
      const responseStatus = contactResponses[delivery.contactId];
      const status =
        responseStatus ?? mapDeliveryStatusToParticipantStatus(delivery.status);

      return {
        id: delivery.contactId,
        name: delivery.contactName,
        role: 'trusted_contact',
        status,
        isActiveResponder: isConfirmedActiveResponder(status),
        isCompleted: status === 'completed',
        orbitTier: 1,
        phone: delivery.contactPhone,
        detail: delivery.errorReason,
        updatedAt: delivery.updatedAt,
      };
    });

  const helperParticipants: OrbitParticipant[] = (incident.helpers ?? []).map(
    mapHelperToParticipant
  );

  const allParticipants = [...contactParticipants, ...helperParticipants];

  // Position participants deterministically by orbit tier so nodes never overlap
  const byTier: Record<OrbitTier, OrbitParticipant[]> = {
    1: [],
    2: [],
    3: [],
  };
  for (const participant of allParticipants) {
    byTier[participant.orbitTier].push(participant);
  }

  const nodes: OrbitPositionedParticipant[] = [];
  const tiers: readonly OrbitTier[] = [1, 2, 3];

  for (const tier of tiers) {
    const group = byTier[tier];
    const count = group.length;
    if (count === 0) {
      continue;
    }

    const radiusPx = ORBIT_RING_RADII[tier];
    // Offset starting angle per tier for balanced visual composition
    const baseAngleDeg = tier === 1 ? -90 : tier === 2 ? -45 : -15;

    group.forEach((participant, index) => {
      const angleDeg = baseAngleDeg + (360 / count) * index;
      const angleRad = (angleDeg * Math.PI) / 180;
      const x = ORBIT_CENTER + radiusPx * Math.cos(angleRad);
      const y = ORBIT_CENTER + radiusPx * Math.sin(angleRad);

      nodes.push({
        participant,
        x: Number(x.toFixed(2)),
        y: Number(y.toFixed(2)),
        xPercent: Number(((x / ORBIT_VIEWBOX_SIZE) * 100).toFixed(2)),
        yPercent: Number(((y / ORBIT_VIEWBOX_SIZE) * 100).toFixed(2)),
        angleDeg,
        radiusPx,
      });
    });
  }

  const activeResponderCount = allParticipants.filter(
    (item) => item.isActiveResponder
  ).length;
  const completedCount = allParticipants.filter(
    (item) => item.isCompleted
  ).length;
  const unconfirmedCount =
    allParticipants.length - activeResponderCount - completedCount;

  const summaryText =
    allParticipants.length === 0
      ? 'No connected participants yet. Add trusted contacts or await nearby helper response.'
      : `${String(allParticipants.length)} connected participant(s): ${String(activeResponderCount)} active responder(s), ${String(completedCount)} completed, ${String(unconfirmedCount)} awaiting confirmation.`;

  return {
    center,
    currentOrbit: incident.currentOrbit,
    realtimeState,
    nodes,
    totalCount: allParticipants.length,
    activeResponderCount,
    completedCount,
    unconfirmedCount,
    summaryText,
  };
}
