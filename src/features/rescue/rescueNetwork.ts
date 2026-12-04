import type { Place } from '@/lib/geo/bengaluru';
import { offsetPoint, pointAlongPath, type LatLng } from '@/lib/geo/geoMath';
import type { RouteResult, TravelMode } from '@/lib/geo/routing';
import type {
  OrbitParticipantStatus,
  OrbitTier,
  TrustedContact,
} from '@/types/emergency';

export type ResponderKind = 'ambulance' | 'police' | 'volunteer' | 'family';

export interface ResponderPlan {
  readonly id: string;
  readonly kind: ResponderKind;
  readonly name: string;
  readonly subtitle: string;
  readonly origin: LatLng;
  readonly mode: TravelMode;
  /** Real-time ms after SOS goes live at which this responder accepts. */
  readonly acceptAfterMs: number;
  readonly orbitTier: OrbitTier;
  readonly phone?: string;
  readonly contactId?: string;
}

export interface ResponderLive extends ResponderPlan {
  readonly status: OrbitParticipantStatus;
  readonly position: LatLng;
  readonly heading: number;
  readonly progress: number;
  /** Real-world seconds remaining (independent of demo playback speed). */
  readonly etaSeconds: number;
  readonly distanceMeters: number;
  readonly route: RouteResult | null;
}

/** Volunteer persona used for the community layer (pilot / illustrative). */
const VOLUNTEER = {
  name: 'Priya S.',
  subtitle: 'Saathi volunteer · CPR certified',
} as const;

export function planResponders(
  origin: LatLng,
  places: readonly Place[],
  contacts: readonly TrustedContact[]
): ResponderPlan[] {
  const plans: ResponderPlan[] = [];
  const nearest = (pred: (p: Place) => boolean) => places.find(pred);

  plans.push({
    id: 'volunteer-1',
    kind: 'volunteer',
    name: VOLUNTEER.name,
    subtitle: VOLUNTEER.subtitle,
    origin: offsetPoint(origin, 190, 215),
    mode: 'walk',
    acceptAfterMs: 6_000,
    orbitTier: 1,
  });

  const hospital = nearest((p) => p.kind === 'hospital' && p.emergency);
  if (hospital) {
    plans.push({
      id: 'ambulance-108',
      kind: 'ambulance',
      name: 'Ambulance · 108',
      subtitle: `From ${hospital.name}`,
      origin: hospital,
      mode: 'emergency',
      acceptAfterMs: 9_000,
      orbitTier: 2,
      phone: '108',
    });
  }

  const police = nearest((p) => p.kind === 'police');
  if (police) {
    plans.push({
      id: 'police-hoysala',
      kind: 'police',
      name: 'Hoysala patrol',
      subtitle: police.name,
      origin: offsetPoint(police, 150, 120),
      mode: 'emergency',
      acceptAfterMs: 13_000,
      orbitTier: 2,
      phone: '112',
    });
  }

  const family = contacts[0];
  if (family) {
    plans.push({
      id: `family-${family.id}`,
      kind: 'family',
      name: family.name,
      subtitle: family.relationship,
      origin: offsetPoint(origin, 3400, 35),
      mode: 'drive',
      acceptAfterMs: 15_000,
      orbitTier: 3,
      phone: family.phone,
      contactId: family.id,
    });
  }

  return plans;
}

/**
 * Pure state of a responder at `elapsedMs` (real time since SOS went live).
 * Travel is played back at `speed`× so a 6-minute ambulance run is watchable
 * in a demo; ETAs are always shown in real-world minutes.
 */
export function computeResponderState(
  plan: ResponderPlan,
  route: RouteResult | null,
  elapsedMs: number,
  speed: number,
  forcedAcceptAtMs?: number
): ResponderLive {
  const acceptAt = forcedAcceptAtMs ?? plan.acceptAfterMs;
  const notifyAt = Math.min(1_500, acceptAt);
  const base = {
    ...plan,
    route,
    heading: 0,
  };
  if (elapsedMs < notifyAt || !route) {
    return {
      ...base,
      status: 'pending',
      position: plan.origin,
      progress: 0,
      etaSeconds: route?.durationSeconds ?? 0,
      distanceMeters: route?.distanceMeters ?? 0,
    };
  }
  if (elapsedMs < acceptAt) {
    return {
      ...base,
      status: 'notified',
      position: plan.origin,
      progress: 0,
      etaSeconds: route.durationSeconds,
      distanceMeters: route.distanceMeters,
    };
  }
  const travelledRealSeconds = ((elapsedMs - acceptAt) / 1000) * speed;
  const progress = Math.min(
    1,
    travelledRealSeconds / Math.max(1, route.durationSeconds)
  );
  const { point, heading } = pointAlongPath(route.path, progress);
  const status: OrbitParticipantStatus =
    progress >= 1 ? 'arrived' : progress > 0.02 ? 'en_route' : 'accepted';
  return {
    ...base,
    status,
    position: point,
    heading,
    progress,
    etaSeconds: Math.max(0, route.durationSeconds * (1 - progress)),
    distanceMeters: Math.max(0, route.distanceMeters * (1 - progress)),
  };
}

export function responderStatusLabel(r: ResponderLive): string {
  switch (r.status) {
    case 'pending':
      return 'Contacting…';
    case 'notified':
      return 'Alert received';
    case 'accepted':
      return 'Accepted · starting';
    case 'en_route':
      return 'On the way';
    case 'arrived':
      return 'Arrived';
    case 'queued_offline':
      return 'Sent by SMS';
    default:
      return 'Waiting';
  }
}
