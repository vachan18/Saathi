import type { LatLng } from '@/lib/geo/geoMath';
import type { ResponderKind } from '@/features/rescue/rescueNetwork';
import type { EmergencyType, OrbitParticipantStatus } from '@/types/emergency';

/**
 * Same-origin live channel between the person in distress and their family.
 * In production this is a Supabase Realtime channel; for the prototype it is a
 * BroadcastChannel so two phones (tabs / iframes in /demo) stay in sync.
 */
export interface LiveResponder {
  readonly id: string;
  readonly kind: ResponderKind;
  readonly name: string;
  readonly subtitle: string;
  readonly status: OrbitParticipantStatus;
  readonly etaSeconds: number;
  readonly position: LatLng;
  readonly heading: number;
  readonly path: readonly LatLng[];
  readonly progress: number;
}

export interface LiveSnapshot {
  readonly incidentId: string;
  readonly status: 'active' | 'resolved_safe';
  readonly emergencyType: EmergencyType;
  readonly bystanderMode: boolean;
  readonly triggeredAt: number;
  readonly resolvedAt?: number;
  readonly userName: string;
  readonly location: LatLng | null;
  readonly accuracyMeters: number | null;
  readonly address: string;
  readonly battery: number | null;
  readonly network: string;
  readonly responders: readonly LiveResponder[];
  readonly sentAt: number;
}

export type LiveMessage =
  | { readonly type: 'victim_state'; readonly snapshot: LiveSnapshot }
  | { readonly type: 'victim_idle' }
  | {
      readonly type: 'family_response';
      readonly contactId: string | null;
      readonly status: Extract<OrbitParticipantStatus, 'accepted' | 'en_route'>;
      readonly name: string;
    }
  | { readonly type: 'request_state' };

const CHANNEL = 'saathi-live-v1';

export function openLiveChannel(onMessage: (msg: LiveMessage) => void): {
  readonly post: (msg: LiveMessage) => void;
  readonly close: () => void;
} {
  if (typeof BroadcastChannel === 'undefined') {
    return { post: () => undefined, close: () => undefined };
  }
  const channel = new BroadcastChannel(CHANNEL);
  channel.onmessage = (event: MessageEvent<LiveMessage>) => {
    onMessage(event.data);
  };
  return {
    post: (msg) => {
      channel.postMessage(msg);
    },
    close: () => {
      channel.close();
    },
  };
}
