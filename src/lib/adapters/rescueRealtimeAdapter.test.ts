import { describe, expect, it, vi } from 'vitest';
import {
  createSupabaseRescueRealtimeAdapter,
  defaultRescueRealtimeAdapter,
} from '@/lib/adapters/rescueRealtimeAdapter';
import type {
  DbEmergencyParticipantRow,
  SessionRealtimeHandlers,
  SupabaseEmergencyService,
} from '@/services/supabaseEmergencyService';

describe('rescueRealtimeAdapter', () => {
  it('connects to SupabaseRealtime via subscribeToSessionRealtime and maps participant updates', () => {
    let capturedHandlers: SessionRealtimeHandlers | null = null;
    const unsubscribeMock = vi.fn();

    const mockService = {
      subscribeToSessionRealtime: vi.fn(
        (_sessionId: string, handlers: SessionRealtimeHandlers) => {
          capturedHandlers = handlers;
          handlers.onConnectionChange('connected');
          return unsubscribeMock;
        }
      ),
    } as unknown as SupabaseEmergencyService;

    const adapter = createSupabaseRescueRealtimeAdapter(mockService);
    const onConnectionChange = vi.fn();
    const onHelperUpdate = vi.fn();
    const onContactResponse = vi.fn();

    const unsub = adapter.subscribe('remote-uuid-123', {
      onConnectionChange,
      onHelperUpdate,
      onContactResponse,
    });

    expect(mockService.subscribeToSessionRealtime).toHaveBeenCalledWith(
      'remote-uuid-123',
      expect.any(Object)
    );
    expect(onConnectionChange).toHaveBeenCalledWith('connected');

    const helperRow: DbEmergencyParticipantRow = {
      id: 'p-1',
      session_id: 'remote-uuid-123',
      user_id: 'helper-9',
      display_name: 'Dr. Kavita',
      role: 'helper',
      status: 'accepted',
      orbit_tier: 2,
      distance_meters: 220,
      eta_seconds: 90,
      verified: true,
      active: true,
      joined_at: '2026-12-03T06:00:00Z',
      updated_at: '2026-12-03T06:01:00Z',
    };

    const contactRow: DbEmergencyParticipantRow = {
      ...helperRow,
      id: 'p-2',
      user_id: 'contact-1',
      display_name: 'Meera',
      role: 'trusted_contact',
      status: 'accepted',
    };

    (capturedHandlers as SessionRealtimeHandlers | null)?.onParticipantChange(
      helperRow
    );
    (capturedHandlers as SessionRealtimeHandlers | null)?.onParticipantChange(
      contactRow
    );

    expect(onHelperUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'helper-9',
        name: 'Dr. Kavita',
        status: 'accepted',
        orbitTier: 2,
      })
    );
    expect(onContactResponse).toHaveBeenCalledWith('contact-1', 'accepted');

    unsub();
    expect(unsubscribeMock).toHaveBeenCalledOnce();
  });

  it('reports disconnected honestly when Supabase is not configured', () => {
    const onConnectionChange = vi.fn();
    const unsub = defaultRescueRealtimeAdapter.subscribe('local-1', {
      onConnectionChange,
      onHelperUpdate: vi.fn(),
      onContactResponse: vi.fn(),
    });

    expect(onConnectionChange).toHaveBeenCalledWith('disconnected');
    unsub();
  });
});
