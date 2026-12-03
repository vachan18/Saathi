import { describe, expect, it } from 'vitest';
import {
  readSupabaseConfig,
  type TypedSupabaseClient,
} from '@/lib/supabaseClient';
import {
  createSupabaseEmergencyService,
  type DbEmergencyEventRow,
  type DbEmergencyParticipantRow,
  type DbEmergencySessionRow,
  type DbRescueTaskRow,
} from '@/services/supabaseEmergencyService';
import schemaSql from '../../supabase/migrations/202612030001_initial_schema.sql?raw';
import rlsSql from '../../supabase/migrations/202612030002_rls_and_atomic_rpcs.sql?raw';
import passportSql from '../../supabase/migrations/202612030003_emergency_passports.sql?raw';
import eventIntegritySql from '../../supabase/migrations/202612030004_emergency_event_integrity.sql?raw';

function makeFakeJwt(role: string): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(JSON.stringify({ role }));
  return `${header}.${payload}.sig`;
}

describe('Supabase Security, Migrations & Service Integration', () => {
  it('1. Rejects service_role keys in frontend VITE_* configuration', () => {
    const serviceRoleJwt = makeFakeJwt('service_role');
    expect(() =>
      readSupabaseConfig({
        VITE_SUPABASE_URL: 'https://example.supabase.co',
        VITE_SUPABASE_ANON_KEY: serviceRoleJwt,
      })
    ).toThrow(/service_role/i);

    const anonJwt = makeFakeJwt('anon');
    const valid = readSupabaseConfig({
      VITE_SUPABASE_URL: 'https://example.supabase.co',
      VITE_SUPABASE_ANON_KEY: anonJwt,
    });
    expect(valid?.url).toBe('https://example.supabase.co');
  });

  it('2. Verifies PostgreSQL migrations define all 6 tables, RLS, atomic RPCs, and realtime publication', () => {
    for (const table of [
      'users',
      'trusted_contacts',
      'emergency_sessions',
      'emergency_participants',
      'rescue_tasks',
      'emergency_events',
    ]) {
      expect(schemaSql).toContain(`CREATE TABLE IF NOT EXISTS public.${table}`);
      expect(rlsSql).toContain(
        `ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`
      );
    }

    expect(schemaSql).toContain('idx_one_active_session_per_victim');
    expect(rlsSql).toContain(
      'CREATE OR REPLACE FUNCTION public.accept_rescue_task'
    );
    expect(rlsSql).toContain('FOR UPDATE');
    expect(rlsSql).toContain(
      'CREATE OR REPLACE FUNCTION public.transition_rescue_task'
    );
    expect(rlsSql).toContain(
      'CREATE OR REPLACE FUNCTION public.prevent_participant_role_escalation'
    );
    expect(rlsSql).toContain('ALTER PUBLICATION supabase_realtime ADD TABLE');
  });

  it('3. Rejects unauthenticated callers with UNAUTHORIZED', async () => {
    const mockClient = {
      auth: {
        getUser: () => Promise.resolve({ data: { user: null }, error: null }),
      },
    } as unknown as TypedSupabaseClient;

    const service = createSupabaseEmergencyService(mockClient);
    const res = await service.listTrustedContacts();

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe('UNAUTHORIZED');
    }
  });

  it('4. Maps RLS 42501 violations to FORBIDDEN and concurrent RPC conflicts to CONFLICT', async () => {
    let acceptCalls = 0;

    const mockClient = {
      auth: {
        getUser: () =>
          Promise.resolve({
            data: { user: { id: 'user-helper-1' } },
            error: null,
          }),
      },
      from: (table: string) => {
        if (table === 'rescue_tasks') {
          return {
            insert: () => ({
              select: () => ({
                single: () =>
                  Promise.resolve({
                    data: null,
                    error: {
                      code: '42501',
                      message: 'new row violates row-level security policy',
                    },
                  }),
              }),
            }),
          };
        }
        return {};
      },
      rpc: (fnName: string) => {
        if (fnName === 'accept_rescue_task') {
          acceptCalls += 1;
          if (acceptCalls === 1) {
            return Promise.resolve({
              data: {
                id: 'task-1',
                session_id: 'sess-1',
                title: 'Bring kit',
                status: 'ACCEPTED',
                assigned_to_user_id: 'user-helper-1',
              } as DbRescueTaskRow,
              error: null,
            });
          }
          return Promise.resolve({
            data: null,
            error: {
              code: '23505',
              message:
                'CONFLICT: Task has already been accepted by another responder',
            },
          });
        }
        return Promise.resolve({ data: null, error: null });
      },
    } as unknown as TypedSupabaseClient;

    const service = createSupabaseEmergencyService(mockClient);

    // RLS blocked insert
    const rlsBlocked = await service.createRescueTask({
      sessionId: 'sess-1',
      title: 'Unauthorized task',
    });
    expect(rlsBlocked.ok).toBe(false);
    if (!rlsBlocked.ok) {
      expect(rlsBlocked.code).toBe('FORBIDDEN');
    }

    // Concurrent RPC calls
    const [first, second] = await Promise.all([
      service.acceptRescueTaskAtomic('task-1'),
      service.acceptRescueTaskAtomic('task-1'),
    ]);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.code).toBe('CONFLICT');
    }
  });

  it('5. Synchronizes realtime updates, detects network interruption, and resyncs on reconnect', async () => {
    const pgHandlers: Record<string, (payload: { new: unknown }) => void> = {};
    let statusCallback: ((status: string) => void) | null = null;

    const sessionRow: DbEmergencySessionRow = {
      id: 'sess-99',
      victim_id: 'victim-1',
      client_session_key: 'key-1',
      status: 'active',
      emergency_type: 'medical',
      bystander_mode: false,
      silent_mode: false,
      current_orbit: 1,
      latitude: 12.9716,
      longitude: 77.5946,
      accuracy_meters: 10,
      location_confidence: 'high',
      location_updated_at: '2026-12-03T06:00:00Z',
      manual_landmark: null,
      version: 3,
      triggered_at: '2026-12-03T06:00:00Z',
      resolved_at: null,
      created_at: '2026-12-03T06:00:00Z',
      updated_at: '2026-12-03T06:01:00Z',
    };

    const eventRow: DbEmergencyEventRow = {
      id: 'evt-3',
      session_id: 'sess-99',
      room_version: 3,
      event_type: 'TASK_ACCEPTED',
      actor_user_id: 'helper-1',
      actor_role: 'helper',
      summary: 'Task accepted',
      task_id: 'task-1',
      metadata: {},
      created_at: '2026-12-03T06:01:00Z',
    };

    const mockChannel = {
      on: (
        _type: string,
        filter: { table: string },
        cb: (payload: { new: unknown }) => void
      ) => {
        pgHandlers[filter.table] = cb;
        return mockChannel;
      },
      subscribe: (cb: (status: string) => void) => {
        statusCallback = cb;
        cb('SUBSCRIBED');
        return mockChannel;
      },
    };

    const mockClient = {
      auth: {
        getUser: () =>
          Promise.resolve({ data: { user: { id: 'victim-1' } }, error: null }),
      },
      channel: () => mockChannel,
      removeChannel: () => Promise.resolve('ok'),
      from: (table: string) => {
        if (table === 'emergency_sessions') {
          return {
            select: () => ({
              eq: () => ({
                single: () =>
                  Promise.resolve({ data: sessionRow, error: null }),
              }),
            }),
          };
        }
        if (table === 'emergency_events') {
          return {
            select: () => ({
              eq: () => ({
                order: () => Promise.resolve({ data: [eventRow], error: null }),
              }),
            }),
          };
        }
        return {
          select: () => ({
            eq: () => ({
              order: () => Promise.resolve({ data: [], error: null }),
            }),
          }),
        };
      },
    } as unknown as TypedSupabaseClient;

    const service = createSupabaseEmergencyService(mockClient);

    const connectionStates: string[] = [];
    const receivedParticipants: DbEmergencyParticipantRow[] = [];
    const receivedEvents: DbEmergencyEventRow[] = [];

    const unsubscribe = service.subscribeToSessionRealtime('sess-99', {
      onConnectionChange: (s) => {
        connectionStates.push(s);
      },
      onSessionChange: () => undefined,
      onParticipantChange: (p) => {
        receivedParticipants.push(p);
      },
      onTaskChange: () => undefined,
      onEventInsert: (e) => {
        receivedEvents.push(e);
      },
    });

    expect(connectionStates).toContain('connected');

    // Simulate realtime participant & event push
    pgHandlers.emergency_participants?.({
      new: {
        id: 'part-1',
        session_id: 'sess-99',
        user_id: 'helper-1',
        display_name: 'Dr. Kavita',
        role: 'helper',
        status: 'accepted',
      },
    });
    pgHandlers.emergency_events?.({ new: eventRow });

    expect(receivedParticipants).toHaveLength(1);
    expect(receivedEvents).toHaveLength(1);

    // Simulate network interruption
    (statusCallback as ((status: string) => void) | null)?.('TIMED_OUT');
    expect(connectionStates[connectionStates.length - 1]).toBe('disconnected');

    // Reconnect & resync missed events since version 1
    const resync = await service.reconnectSession('sess-99', 1);
    expect(resync.ok).toBe(true);
    if (resync.ok) {
      expect(resync.data.snapshot.session.version).toBe(3);
      expect(resync.data.missedEvents).toHaveLength(1);
    }

    unsubscribe();
  });

  it('6. Verifies emergency_passports migration enforces owner-only RLS and responder access/revocation RPCs', () => {
    expect(passportSql).toContain(
      'CREATE TABLE IF NOT EXISTS public.emergency_passports'
    );
    expect(passportSql).toContain(
      'ALTER TABLE public.emergency_passports ENABLE ROW LEVEL SECURITY;'
    );
    expect(passportSql).toContain(
      'REVOKE ALL ON public.emergency_passports FROM anon;'
    );
    expect(passportSql).toContain('USING (auth.uid() = user_id)');
    expect(passportSql).toContain(
      'CREATE OR REPLACE FUNCTION public.get_responder_emergency_passport'
    );
    expect(passportSql).toContain(
      'CREATE OR REPLACE FUNCTION public.revoke_emergency_passport_sharing'
    );
    expect(passportSql).toContain('PASSPORT_ACCESSED');
  });

  it('7. Rejects unauthorized and revoked access to Emergency Passport records', async () => {
    // 7a. Unauthenticated caller must receive UNAUTHORIZED for every passport operation
    const unauthClient = {
      auth: {
        getUser: () => Promise.resolve({ data: { user: null }, error: null }),
      },
    } as unknown as TypedSupabaseClient;

    const unauthService = createSupabaseEmergencyService(unauthClient);

    const unauthRead = await unauthService.getEmergencyPassport();
    expect(unauthRead.ok).toBe(false);
    if (!unauthRead.ok) {
      expect(unauthRead.code).toBe('UNAUTHORIZED');
    }

    const unauthWrite = await unauthService.upsertEmergencyPassport({
      fullName: 'Priya Sharma',
      bloodGroup: 'O+',
      emergencyContactName: 'Meera Sharma',
      emergencyContactPhone: '+91 98765 43210',
      allergies: 'Penicillin',
      medicalInfo: 'Asthma inhaler',
      preferredLanguage: 'en',
      shareDuringSos: true,
      updatedAt: Date.now(),
    });
    expect(unauthWrite.ok).toBe(false);
    if (!unauthWrite.ok) {
      expect(unauthWrite.code).toBe('UNAUTHORIZED');
    }

    const unauthResponder =
      await unauthService.getResponderEmergencyPassport('sess-1');
    expect(unauthResponder.ok).toBe(false);
    if (!unauthResponder.ok) {
      expect(unauthResponder.code).toBe('UNAUTHORIZED');
    }

    const unauthRevoke = await unauthService.revokePassportSosSharing();
    expect(unauthRevoke.ok).toBe(false);
    if (!unauthRevoke.ok) {
      expect(unauthRevoke.code).toBe('UNAUTHORIZED');
    }

    // 7b. Authenticated non-participant / revoked responder receives FORBIDDEN
    const forbiddenClient = {
      auth: {
        getUser: () =>
          Promise.resolve({
            data: { user: { id: 'intruder-user-9' } },
            error: null,
          }),
      },
      rpc: (fn: string) => {
        if (fn === 'get_responder_emergency_passport') {
          return Promise.resolve({
            data: null,
            error: {
              code: '42501',
              message:
                'FORBIDDEN: Victim has revoked SOS medical passport sharing',
            },
          });
        }
        return Promise.resolve({ data: null, error: null });
      },
      from: (table: string) => {
        if (table === 'emergency_passports') {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: () =>
                  Promise.resolve({
                    data: null,
                    error: {
                      code: '42501',
                      message: 'new row violates row-level security policy',
                    },
                  }),
              }),
            }),
          };
        }
        return {};
      },
    } as unknown as TypedSupabaseClient;

    const forbiddenService = createSupabaseEmergencyService(forbiddenClient);

    const crossUserRead = await forbiddenService.getEmergencyPassport();
    expect(crossUserRead.ok).toBe(false);
    if (!crossUserRead.ok) {
      expect(crossUserRead.code).toBe('FORBIDDEN');
    }

    const revokedResponderRead =
      await forbiddenService.getResponderEmergencyPassport('sess-1');
    expect(revokedResponderRead.ok).toBe(false);
    if (!revokedResponderRead.ok) {
      expect(revokedResponderRead.code).toBe('FORBIDDEN');
    }
  });

  it('8. Verifies emergency_events integrity migration revokes direct client writes and enforces server-side triggers & RPCs', () => {
    expect(eventIntegritySql).toContain(
      'DROP POLICY IF EXISTS emergency_events_insert_members ON public.emergency_events;'
    );
    expect(eventIntegritySql).toContain(
      'REVOKE INSERT, UPDATE, DELETE ON public.emergency_events FROM anon, authenticated;'
    );
    expect(eventIntegritySql).toContain('chk_emergency_events_actor_role');
    expect(eventIntegritySql).toContain('chk_emergency_events_event_type');
    expect(eventIntegritySql).toContain(
      'CREATE OR REPLACE FUNCTION public.log_emergency_session_event'
    );
    expect(eventIntegritySql).toContain(
      'CREATE OR REPLACE FUNCTION public.log_rescue_task_created_event'
    );
    expect(eventIntegritySql).toContain(
      'CREATE OR REPLACE FUNCTION public.log_emergency_note'
    );
    expect(eventIntegritySql).toContain('SECURITY DEFINER');
  });

  it('9. Enforces authentication, input validation, and server-side authorization on logEmergencyNote', async () => {
    const unauthClient = {
      auth: {
        getUser: () => Promise.resolve({ data: { user: null }, error: null }),
      },
    } as unknown as TypedSupabaseClient;

    const unauthService = createSupabaseEmergencyService(unauthClient);
    const unauthRes = await unauthService.logEmergencyNote(
      'sess-1',
      'Need medical help'
    );
    expect(unauthRes.ok).toBe(false);
    if (!unauthRes.ok) {
      expect(unauthRes.code).toBe('UNAUTHORIZED');
    }

    const rpcCalls: { fn: string; args: unknown }[] = [];
    const authClient = {
      auth: {
        getUser: () =>
          Promise.resolve({
            data: { user: { id: 'helper-user-1' } },
            error: null,
          }),
      },
      rpc: (fn: string, args: unknown) => {
        rpcCalls.push({ fn, args });
        if (
          args &&
          (args as { p_session_id?: string }).p_session_id === 'sess-forbidden'
        ) {
          return Promise.resolve({
            data: null,
            error: {
              code: '42501',
              message: 'FORBIDDEN: Caller is not an active session participant',
            },
          });
        }
        return Promise.resolve({
          data: {
            id: 'evt-note-1',
            session_id: 'sess-1',
            room_version: 4,
            event_type: 'SILENT_RESCUE_NOTE',
            actor_user_id: 'helper-user-1',
            actor_role: 'helper',
            summary: 'Text Check-In: Arrived at gate',
            task_id: null,
            metadata: {},
            created_at: new Date().toISOString(),
          },
          error: null,
        });
      },
    } as unknown as TypedSupabaseClient;

    const authService = createSupabaseEmergencyService(authClient);

    // Empty / control-char note rejected before RPC
    const invalidRes = await authService.logEmergencyNote('sess-1', '   \n\t ');
    expect(invalidRes.ok).toBe(false);
    if (!invalidRes.ok) {
      expect(invalidRes.code).toBe('VALIDATION_ERROR');
    }
    expect(rpcCalls).toHaveLength(0);

    // Non-participant rejected by server RPC with FORBIDDEN
    const forbiddenRes = await authService.logEmergencyNote(
      'sess-forbidden',
      'Forged note'
    );
    expect(forbiddenRes.ok).toBe(false);
    if (!forbiddenRes.ok) {
      expect(forbiddenRes.code).toBe('FORBIDDEN');
    }

    // Valid participant note succeeds via RPC with server-derived actor_user_id and actor_role
    const validRes = await authService.logEmergencyNote(
      'sess-1',
      'Arrived at gate'
    );
    expect(validRes.ok).toBe(true);
    if (validRes.ok) {
      expect(validRes.data.event_type).toBe('SILENT_RESCUE_NOTE');
      expect(validRes.data.actor_role).toBe('helper');
      expect(validRes.data.actor_user_id).toBe('helper-user-1');
    }
  });
});
