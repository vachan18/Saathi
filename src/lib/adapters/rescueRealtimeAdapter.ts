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
    incidentId: string,
    handlers: RescueRealtimeHandlers
  ) => () => void;
}

export const defaultRescueRealtimeAdapter: RescueRealtimeAdapter = {
  subscribe: (_incidentId, handlers) => {
    const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine;
    handlers.onConnectionChange(isOnline ? 'connected' : 'disconnected');
    return () => undefined;
  },
};
