import { isSupabaseConfigured } from '@/lib/supabaseConfig';
import type { SupabaseEmergencyService } from '@/services/supabaseEmergencyService';
import type {
  OrbitHelperParticipant,
  OrbitParticipantStatus,
  RealtimeConnectionState,
} from '@/types/emergency';

export interface RescueRealtimeHandlers {
  readonly onConnectionChange: (state: RealtimeConnectionState) => void;
  readonly onHelperUpdate: (helper: OrbitHelperParticipant) => void;
  readonly onContactResponse: (
    contactId: string,
    status: OrbitParticipantStatus
  ) => void;
}

export interface RescueRealtimeAdapter {
  readonly subscribe: (
    sessionId: string,
    handlers: RescueRealtimeHandlers
  ) => () => void;
}

export function createSupabaseRescueRealtimeAdapter(
  service: SupabaseEmergencyService | null
): RescueRealtimeAdapter {
  return {
    subscribe: (sessionId, handlers) => {
      if (!service) {
        handlers.onConnectionChange('disconnected');
        return () => undefined;
      }

      return service.subscribeToSessionRealtime(sessionId, {
        onConnectionChange: handlers.onConnectionChange,
        onSessionChange: () => undefined,
        onParticipantChange: (row) => {
          const updatedAt = Date.parse(row.updated_at) || Date.now();
          if (row.role === 'helper') {
            handlers.onHelperUpdate({
              id: row.user_id,
              name: row.display_name,
              status: row.status,
              orbitTier: row.orbit_tier,
              distanceMeters: row.distance_meters ?? undefined,
              etaSeconds: row.eta_seconds ?? undefined,
              updatedAt,
            });
          } else if (row.role === 'trusted_contact' || row.role === 'family') {
            handlers.onContactResponse(row.user_id, row.status);
          }
        },
        onTaskChange: () => undefined,
        onEventInsert: () => undefined,
      });
    },
  };
}

export const defaultRescueRealtimeAdapter: RescueRealtimeAdapter = {
  subscribe: (sessionId, handlers) => {
    if (!isSupabaseConfigured()) {
      handlers.onConnectionChange('disconnected');
      return () => undefined;
    }

    let cancelled = false;
    let unsubscribe: (() => void) | null = null;

    void Promise.all([
      import('@/lib/supabaseClient'),
      import('@/services/supabaseEmergencyService'),
    ]).then(([clientMod, serviceMod]) => {
      if (cancelled) {
        return;
      }
      const client = clientMod.getSupabaseClient();
      if (!client) {
        handlers.onConnectionChange('disconnected');
        return;
      }
      const service = serviceMod.createSupabaseEmergencyService(client);
      unsubscribe = createSupabaseRescueRealtimeAdapter(service).subscribe(
        sessionId,
        handlers
      );
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  },
};
