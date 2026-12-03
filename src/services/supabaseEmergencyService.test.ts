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
import privilegesSql from '../../supabase/migrations/202612030005_function_privileges_and_concurrency.sql?raw';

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

  it('10. Audits all SECURITY DEFINER functions for explicit PUBLIC/anon revocation, least-privilege grants, and search_path', () => {
    // Every SECURITY DEFINER function must set search_path = public
    for (const sql of [rlsSql, passportSql, eventIntegritySql, privilegesSql]) {
      const definerCount = (sql.match(/SECURITY DEFINER/g) ?? []).length;
      const searchPathCount = (sql.match(/SET search_path = public/g) ?? [])
        .length;
      expect(searchPathCount).toBeGreaterThanOrEqual(definerCount);
    }

    // Internal trigger functions must revoke execution from PUBLIC, anon, AND authenticated
    for (const triggerFn of [
      'public.set_updated_at()',
      'public.prevent_participant_role_escalation()',
      'public.log_emergency_session_event()',
      'public.log_rescue_task_created_event()',
    ]) {
      expect(privilegesSql).toContain(
        `REVOKE ALL ON FUNCTION ${triggerFn} FROM PUBLIC, anon, authenticated;`
      );
    }

    // Client-callable RPCs and RLS helpers must revoke PUBLIC/anon and grant only to authenticated
    for (const rpcFn of [
      'public.is_session_participant(uuid)',
      'public.get_session_role(uuid)',
      'public.accept_rescue_task(uuid, text)',
      'public.transition_rescue_task(uuid, text, text)',
      'public.get_responder_emergency_passport(uuid)',
      'public.revoke_emergency_passport_sharing()',
      'public.log_emergency_note(uuid, text)',
    ]) {
      expect(privilegesSql).toContain(
        `REVOKE ALL ON FUNCTION ${rpcFn} FROM PUBLIC, anon;`
      );
      expect(privilegesSql).toContain(
        `GRANT EXECUTE ON FUNCTION ${rpcFn} TO authenticated;`
      );
    }
  });

  it('11. Enforces concurrency-safe passport access during revocation, session resolution, participant removal, and rejects forged events', async () => {
    expect(privilegesSql).toContain('FOR SHARE');

    let sharingRevoked = false;
    let sessionResolved = false;
    let participantActive = true;

    const dynamicClient = {
      auth: {
        getUser: () =>
          Promise.resolve({
            data: { user: { id: 'responder-user-1' } },
            error: null,
          }),
      },
      rpc: (fn: string) => {
        if (fn === 'revoke_emergency_passport_sharing') {
          sharingRevoked = true;
          return Promise.resolve({ data: true, error: null });
        }
        if (fn === 'get_responder_emergency_passport') {
          if (sessionResolved) {
            return Promise.resolve({
              data: null,
              error: {
                code: '42501',
                message:
                  'FORBIDDEN: Emergency passport is only accessible during an active SOS session',
              },
            });
          }
          if (!participantActive) {
            return Promise.resolve({
              data: null,
              error: {
                code: '42501',
                message:
                  'FORBIDDEN: Only active accepted responders can access emergency passport',
              },
            });
          }
          if (sharingRevoked) {
            return Promise.resolve({
              data: null,
              error: {
                code: '42501',
                message:
                  'FORBIDDEN: Victim has revoked SOS medical passport sharing',
              },
            });
          }
          return Promise.resolve({
            data: [
              {
                full_name: 'Priya Sharma',
                blood_group: 'O+',
                emergency_contact_name: 'Meera',
                emergency_contact_phone: '+919876543210',
                allergies: 'Penicillin',
                medical_info: 'Asthma',
                preferred_language: 'en',
                updated_at: new Date().toISOString(),
              },
            ],
            error: null,
          });
        }
        return Promise.resolve({ data: null, error: null });
      },
    } as unknown as TypedSupabaseClient;

    const service = createSupabaseEmergencyService(dynamicClient);

    // Active accepted responder with sharing ON succeeds
    const initialRead = await service.getResponderEmergencyPassport('sess-1');
    expect(initialRead.ok).toBe(true);

    // 1. Simultaneous sharing revocation blocks subsequent responder read
    await service.revokePassportSosSharing();
    const afterRevoke = await service.getResponderEmergencyPassport('sess-1');
    expect(afterRevoke.ok).toBe(false);
    if (!afterRevoke.ok) {
      expect(afterRevoke.code).toBe('FORBIDDEN');
    }

    // 2. Participant removal blocks responder read even if sharing is re-enabled
    sharingRevoked = false;
    participantActive = false;
    const afterRemoval = await service.getResponderEmergencyPassport('sess-1');
    expect(afterRemoval.ok).toBe(false);
    if (!afterRemoval.ok) {
      expect(afterRemoval.code).toBe('FORBIDDEN');
    }

    // 3. Emergency resolution blocks responder read
    participantActive = true;
    sessionResolved = true;
    const afterResolve = await service.getResponderEmergencyPassport('sess-1');
    expect(afterResolve.ok).toBe(false);
    if (!afterResolve.ok) {
      expect(afterResolve.code).toBe('FORBIDDEN');
    }

    // 4. Unauthenticated execution of all RPCs returns UNAUTHORIZED
    const anonClient = {
      auth: {
        getUser: () => Promise.resolve({ data: { user: null }, error: null }),
      },
    } as unknown as TypedSupabaseClient;
    const anonService = createSupabaseEmergencyService(anonClient);
    const r1 = await anonService.acceptRescueTaskAtomic('t1');
    const r2 = await anonService.transitionRescueTask({
      taskId: 't1',
      nextStatus: 'IN_PROGRESS',
    });
    const r3 = await anonService.getResponderEmergencyPassport('sess-1');
    const r4 = await anonService.revokePassportSosSharing();
    const r5 = await anonService.logEmergencyNote('sess-1', 'Spoofed');
    for (const res of [r1, r2, r3, r4, r5]) {
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe('UNAUTHORIZED');
      }
    }
  });
});
