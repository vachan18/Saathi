import {
  REALTIME_SUBSCRIBE_STATES,
  type TypedSupabaseClient,
} from '@/lib/supabaseClient';
import {
  sanitizePlainText,
  validateTrustedContactInput,
} from '@/lib/validation';
import type {
  EmergencyPassport,
  EmergencyType,
  LanguageCode,
  LocationConfidenceTier,
  RealtimeConnectionState,
  TrustedContactInput,
} from '@/types/emergency';
import type { Database } from '@/types/supabase';

export type DbUserRow = Database['public']['Tables']['users']['Row'];
export type DbTrustedContactRow =
  Database['public']['Tables']['trusted_contacts']['Row'];
export type DbEmergencySessionRow =
  Database['public']['Tables']['emergency_sessions']['Row'];
export type DbEmergencyParticipantRow =
  Database['public']['Tables']['emergency_participants']['Row'];
export type DbRescueTaskRow =
  Database['public']['Tables']['rescue_tasks']['Row'];
export type DbEmergencyEventRow =
  Database['public']['Tables']['emergency_events']['Row'];
export type DbEmergencyPassportRow =
  Database['public']['Tables']['emergency_passports']['Row'];

export interface ResponderPassportSnapshot {
  readonly fullName: string;
  readonly bloodGroup: string;
  readonly emergencyContactName: string;
  readonly emergencyContactPhone: string;
  readonly allergies: string;
  readonly medicalInfo: string;
  readonly preferredLanguage: LanguageCode;
  readonly updatedAt: number;
}

export type SupabaseServiceErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'INVALID_TRANSITION'
  | 'VALIDATION_ERROR'
  | 'NETWORK_ERROR'
  | 'UNCONFIGURED';

export type ServiceResult<T> =
  | { readonly ok: true; readonly data: T }
  | {
      readonly ok: false;
      readonly code: SupabaseServiceErrorCode;
      readonly message: string;
    };

export interface SessionSnapshot {
  readonly session: DbEmergencySessionRow;
  readonly participants: readonly DbEmergencyParticipantRow[];
  readonly tasks: readonly DbRescueTaskRow[];
  readonly events: readonly DbEmergencyEventRow[];
}

export interface SessionRealtimeHandlers {
  readonly onConnectionChange: (state: RealtimeConnectionState) => void;
  readonly onSessionChange: (session: DbEmergencySessionRow) => void;
  readonly onParticipantChange: (
    participant: DbEmergencyParticipantRow
  ) => void;
  readonly onTaskChange: (task: DbRescueTaskRow) => void;
  readonly onEventInsert: (event: DbEmergencyEventRow) => void;
}

interface PostgrestErrorLike {
  readonly code?: string;
  readonly message?: string;
}

function mapSupabaseError(error: unknown): {
  readonly code: SupabaseServiceErrorCode;
  readonly message: string;
} {
  if (typeof error === 'object' && error !== null) {
    const err = error as PostgrestErrorLike;
    const msg = err.message ?? 'Database operation failed.';

    if (msg.includes('UNAUTHORIZED') || err.code === 'PGRST301') {
      return { code: 'UNAUTHORIZED', message: msg };
    }
    if (msg.includes('FORBIDDEN') || err.code === '42501') {
      return { code: 'FORBIDDEN', message: msg };
    }
    if (msg.includes('CONFLICT') || err.code === '23505') {
      return { code: 'CONFLICT', message: msg };
    }
    if (msg.includes('INVALID_TRANSITION') || err.code === 'P0001') {
      return { code: 'INVALID_TRANSITION', message: msg };
    }
    if (
      msg.includes('NOT_FOUND') ||
      err.code === 'PGRST116' ||
      err.code === 'P0002'
    ) {
      return { code: 'NOT_FOUND', message: msg };
    }
    if (
      msg.toLowerCase().includes('fetch') ||
      msg.toLowerCase().includes('network')
    ) {
      return { code: 'NETWORK_ERROR', message: msg };
    }
    return { code: 'VALIDATION_ERROR', message: msg };
  }

  return {
    code: 'NETWORK_ERROR',
    message: 'Unable to reach emergency coordination backend.',
  };
}

export function createSupabaseEmergencyService(
  client: TypedSupabaseClient | null
) {
  async function requireAuthenticatedUserId(): Promise<
    ServiceResult<{ readonly userId: string; readonly db: TypedSupabaseClient }>
  > {
    if (!client) {
      return {
        ok: false,
        code: 'UNCONFIGURED',
        message: 'Supabase client is not configured.',
      };
    }

    try {
      const { data, error } = await client.auth.getUser();
      const user = (data as { user: { id: string } | null }).user;
      if (error || !user) {
        return {
          ok: false,
          code: 'UNAUTHORIZED',
          message: 'Authenticated Supabase session is required.',
        };
      }
      return { ok: true, data: { userId: user.id, db: client } };
    } catch (err: unknown) {
      return { ok: false, ...mapSupabaseError(err) };
    }
  }

  return {
    upsertUserProfile: async (params: {
      readonly displayName: string;
      readonly preferredLanguage?: 'en' | 'hi' | 'kn' | 'ta' | 'bn' | 'mr';
      readonly helperAvailable?: boolean;
    }): Promise<ServiceResult<DbUserRow>> => {
      const auth = await requireAuthenticatedUserId();
      if (!auth.ok) {
        return auth;
      }

      const cleanName = sanitizePlainText(params.displayName, 60);
      if (cleanName.length < 2) {
        return {
          ok: false,
          code: 'VALIDATION_ERROR',
          message: 'Display name must be at least 2 characters.',
        };
      }

      const { data, error } = await auth.data.db
        .from('users')
        .upsert({
          id: auth.data.userId,
          display_name: cleanName,
          preferred_language: params.preferredLanguage ?? 'en',
          helper_available: params.helperAvailable ?? false,
        })
        .select()
        .single();

      if (error) {
        return { ok: false, ...mapSupabaseError(error) };
      }
      return { ok: true, data };
    },

    getAuthenticatedUserId: async (): Promise<ServiceResult<string>> => {
      const auth = await requireAuthenticatedUserId();
      if (!auth.ok) {
        return auth;
      }
      return { ok: true, data: auth.data.userId };
    },

    getEmergencyPassport: async (): Promise<
      ServiceResult<EmergencyPassport | null>
    > => {
      const auth = await requireAuthenticatedUserId();
      if (!auth.ok) {
        return auth;
      }

      const { data, error } = await auth.data.db
        .from('emergency_passports')
        .select('*')
        .eq('user_id', auth.data.userId)
        .maybeSingle();

      if (error) {
        return { ok: false, ...mapSupabaseError(error) };
      }

      if (!data) {
        return { ok: true, data: null };
      }

      return {
        ok: true,
        data: {
          fullName: data.full_name,
          bloodGroup: data.blood_group,
          emergencyContactName: data.emergency_contact_name,
          emergencyContactPhone: data.emergency_contact_phone,
          allergies: data.allergies,
          medicalInfo: data.medical_info,
          preferredLanguage: data.preferred_language,
          shareDuringSos: data.share_during_sos,
          updatedAt: Date.parse(data.updated_at) || Date.now(),
        },
      };
    },

    upsertEmergencyPassport: async (
      passport: EmergencyPassport
    ): Promise<ServiceResult<EmergencyPassport>> => {
      const auth = await requireAuthenticatedUserId();
      if (!auth.ok) {
        return auth;
      }

      const cleanName = sanitizePlainText(passport.fullName, 60);
      if (!cleanName) {
        return {
          ok: false,
          code: 'VALIDATION_ERROR',
          message: 'Full name is required for responder identification.',
        };
      }

      const { data, error } = await auth.data.db
        .from('emergency_passports')
        .upsert(
          {
            user_id: auth.data.userId,
            full_name: cleanName,
            blood_group: sanitizePlainText(passport.bloodGroup, 10),
            emergency_contact_name: sanitizePlainText(
              passport.emergencyContactName,
              60
            ),
            emergency_contact_phone: sanitizePlainText(
              passport.emergencyContactPhone,
              20
            ),
            allergies: sanitizePlainText(passport.allergies, 140),
            medical_info: sanitizePlainText(passport.medicalInfo, 240),
            preferred_language: passport.preferredLanguage,
            share_during_sos: passport.shareDuringSos,
          },
          { onConflict: 'user_id' }
        )
        .select()
        .single();

      if (error) {
        return { ok: false, ...mapSupabaseError(error) };
      }

      return {
        ok: true,
        data: {
          fullName: data.full_name,
          bloodGroup: data.blood_group,
          emergencyContactName: data.emergency_contact_name,
          emergencyContactPhone: data.emergency_contact_phone,
          allergies: data.allergies,
          medicalInfo: data.medical_info,
          preferredLanguage: data.preferred_language,
          shareDuringSos: data.share_during_sos,
          updatedAt: Date.parse(data.updated_at) || Date.now(),
        },
      };
    },

    revokePassportSosSharing: async (): Promise<ServiceResult<boolean>> => {
      const auth = await requireAuthenticatedUserId();
      if (!auth.ok) {
        return auth;
      }

      const { data, error } = await auth.data.db.rpc(
        'revoke_emergency_passport_sharing'
      );

      if (error) {
        return { ok: false, ...mapSupabaseError(error) };
      }

      return { ok: true, data };
    },

    deleteEmergencyPassport: async (): Promise<ServiceResult<null>> => {
      const auth = await requireAuthenticatedUserId();
      if (!auth.ok) {
        return auth;
      }

      const { error } = await auth.data.db
        .from('emergency_passports')
        .delete()
        .eq('user_id', auth.data.userId);

      if (error) {
        return { ok: false, ...mapSupabaseError(error) };
      }

      return { ok: true, data: null };
    },

    getResponderEmergencyPassport: async (
      sessionId: string
    ): Promise<ServiceResult<ResponderPassportSnapshot>> => {
      const auth = await requireAuthenticatedUserId();
      if (!auth.ok) {
        return auth;
      }

      const { data, error } = await auth.data.db.rpc(
        'get_responder_emergency_passport',
        { p_session_id: sessionId }
      );

      if (error) {
        return { ok: false, ...mapSupabaseError(error) };
      }

      const row = Array.isArray(data) ? data[0] : data;
      if (!row) {
        return {
          ok: false,
          code: 'NOT_FOUND',
          message: 'No emergency passport found for this session.',
        };
      }

      return {
        ok: true,
        data: {
          fullName: row.full_name,
          bloodGroup: row.blood_group,
          emergencyContactName: row.emergency_contact_name,
          emergencyContactPhone: row.emergency_contact_phone,
          allergies: row.allergies,
          medicalInfo: row.medical_info,
          preferredLanguage: row.preferred_language,
          updatedAt: Date.parse(row.updated_at) || Date.now(),
        },
      };
    },

    listTrustedContacts: async (): Promise<
      ServiceResult<readonly DbTrustedContactRow[]>
    > => {
      const auth = await requireAuthenticatedUserId();
      if (!auth.ok) {
        return auth;
      }

      const { data, error } = await auth.data.db
        .from('trusted_contacts')
        .select('*')
        .eq('owner_id', auth.data.userId)
        .order('priority_order', { ascending: true });

      if (error) {
        return { ok: false, ...mapSupabaseError(error) };
      }
      return { ok: true, data };
    },

    addTrustedContact: async (
      input: TrustedContactInput,
      priorityOrder: number
    ): Promise<ServiceResult<DbTrustedContactRow>> => {
      const auth = await requireAuthenticatedUserId();
      if (!auth.ok) {
        return auth;
      }

      const validation = validateTrustedContactInput(input);
      if (!validation.valid) {
        return {
          ok: false,
          code: 'VALIDATION_ERROR',
          message:
            validation.errors.name ??
            validation.errors.phone ??
            'Invalid contact input.',
        };
      }

      const { data, error } = await auth.data.db
        .from('trusted_contacts')
        .insert({
          owner_id: auth.data.userId,
          name: validation.value.name,
          phone: validation.value.phone,
          relationship: validation.value.relationship,
          priority_order: Math.min(10, Math.max(1, priorityOrder)),
        })
        .select()
        .single();

      if (error) {
        return { ok: false, ...mapSupabaseError(error) };
      }
      return { ok: true, data };
    },

    createEmergencySession: async (params: {
      readonly clientSessionKey: string;
      readonly emergencyType: EmergencyType;
      readonly bystanderMode: boolean;
      readonly silentMode: boolean;
      readonly latitude?: number | null;
      readonly longitude?: number | null;
      readonly accuracyMeters?: number | null;
      readonly locationConfidence?: LocationConfidenceTier;
      readonly manualLandmark?: string;
    }): Promise<ServiceResult<DbEmergencySessionRow>> => {
      const auth = await requireAuthenticatedUserId();
      if (!auth.ok) {
        return auth;
      }

      const { data, error } = await auth.data.db
        .from('emergency_sessions')
        .insert({
          victim_id: auth.data.userId,
          client_session_key: params.clientSessionKey,
          status: 'active',
          emergency_type: params.emergencyType,
          bystander_mode: params.bystanderMode,
          silent_mode: params.silentMode,
          latitude: params.latitude ?? null,
          longitude: params.longitude ?? null,
          accuracy_meters: params.accuracyMeters ?? null,
          location_confidence: params.locationConfidence ?? 'unavailable',
          location_updated_at:
            params.latitude !== undefined && params.latitude !== null
              ? new Date().toISOString()
              : null,
          manual_landmark: params.manualLandmark
            ? sanitizePlainText(params.manualLandmark, 140)
            : null,
        })
        .select()
        .single();

      if (error) {
        return { ok: false, ...mapSupabaseError(error) };
      }
      return { ok: true, data };
    },

    updateSessionLocation: async (params: {
      readonly sessionId: string;
      readonly latitude: number;
      readonly longitude: number;
      readonly accuracyMeters: number;
      readonly locationConfidence: LocationConfidenceTier;
    }): Promise<ServiceResult<DbEmergencySessionRow>> => {
      const auth = await requireAuthenticatedUserId();
      if (!auth.ok) {
        return auth;
      }

      const { data, error } = await auth.data.db
        .from('emergency_sessions')
        .update({
          latitude: params.latitude,
          longitude: params.longitude,
          accuracy_meters: params.accuracyMeters,
          location_confidence: params.locationConfidence,
          location_updated_at: new Date().toISOString(),
        })
        .eq('id', params.sessionId)
        .select()
        .single();

      if (error) {
        return { ok: false, ...mapSupabaseError(error) };
      }
      return { ok: true, data };
    },

    getSessionSnapshot: async (
      sessionId: string
    ): Promise<ServiceResult<SessionSnapshot>> => {
      const auth = await requireAuthenticatedUserId();
      if (!auth.ok) {
        return auth;
      }

      const { db } = auth.data;
      const [sessionRes, participantsRes, tasksRes, eventsRes] =
        await Promise.all([
          db
            .from('emergency_sessions')
            .select('*')
            .eq('id', sessionId)
            .single(),
          db
            .from('emergency_participants')
            .select('*')
            .eq('session_id', sessionId)
            .order('joined_at', { ascending: true }),
          db
            .from('rescue_tasks')
            .select('*')
            .eq('session_id', sessionId)
            .order('created_at', { ascending: true }),
          db
            .from('emergency_events')
            .select('*')
            .eq('session_id', sessionId)
            .order('created_at', { ascending: true }),
        ]);

      if (sessionRes.error) {
        return { ok: false, ...mapSupabaseError(sessionRes.error) };
      }
      if (participantsRes.error) {
        return { ok: false, ...mapSupabaseError(participantsRes.error) };
      }
      if (tasksRes.error) {
        return { ok: false, ...mapSupabaseError(tasksRes.error) };
      }
      if (eventsRes.error) {
        return { ok: false, ...mapSupabaseError(eventsRes.error) };
      }

      return {
        ok: true,
        data: {
          session: sessionRes.data,
          participants: participantsRes.data,
          tasks: tasksRes.data,
          events: eventsRes.data,
        },
      };
    },

    createRescueTask: async (params: {
      readonly sessionId: string;
      readonly title: string;
      readonly description?: string;
      readonly category?: DbRescueTaskRow['category'];
      readonly priority?: DbRescueTaskRow['priority'];
      readonly idempotencyKey?: string;
    }): Promise<ServiceResult<DbRescueTaskRow>> => {
      const auth = await requireAuthenticatedUserId();
      if (!auth.ok) {
        return auth;
      }

      const cleanTitle = sanitizePlainText(params.title, 80);
      if (cleanTitle.length < 3) {
        return {
          ok: false,
          code: 'VALIDATION_ERROR',
          message: 'Task title must be at least 3 characters.',
        };
      }

      const { data, error } = await auth.data.db
        .from('rescue_tasks')
        .insert({
          session_id: params.sessionId,
          title: cleanTitle,
          description: sanitizePlainText(params.description ?? '', 240),
          category: params.category ?? 'other',
          priority: params.priority ?? 'high',
          created_by_user_id: auth.data.userId,
          idempotency_key: params.idempotencyKey ?? null,
        })
        .select()
        .single();

      if (error) {
        return { ok: false, ...mapSupabaseError(error) };
      }
      return { ok: true, data };
    },

    acceptRescueTaskAtomic: async (
      taskId: string,
      idempotencyKey?: string
    ): Promise<ServiceResult<DbRescueTaskRow>> => {
      const auth = await requireAuthenticatedUserId();
      if (!auth.ok) {
        return auth;
      }

      const { data, error } = await auth.data.db.rpc('accept_rescue_task', {
        p_task_id: taskId,
        p_idempotency_key: idempotencyKey ?? null,
      });

      if (error) {
        return { ok: false, ...mapSupabaseError(error) };
      }
      return { ok: true, data };
    },

    transitionRescueTask: async (params: {
      readonly taskId: string;
      readonly nextStatus: 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
      readonly note?: string;
    }): Promise<ServiceResult<DbRescueTaskRow>> => {
      const auth = await requireAuthenticatedUserId();
      if (!auth.ok) {
        return auth;
      }

      const { data, error } = await auth.data.db.rpc('transition_rescue_task', {
        p_task_id: params.taskId,
        p_next_status: params.nextStatus,
        p_note: params.note ? sanitizePlainText(params.note, 160) : null,
      });

      if (error) {
        return { ok: false, ...mapSupabaseError(error) };
      }
      return { ok: true, data };
    },

    reconnectSession: async (
      sessionId: string,
      lastKnownVersion: number
    ): Promise<
      ServiceResult<{
        readonly snapshot: SessionSnapshot;
        readonly missedEvents: readonly DbEmergencyEventRow[];
      }>
    > => {
      const auth = await requireAuthenticatedUserId();
      if (!auth.ok) {
        return auth;
      }

      const { db } = auth.data;
      const snapshotRes = await db
        .from('emergency_sessions')
        .select('*')
        .eq('id', sessionId)
        .single();
      if (snapshotRes.error) {
        return { ok: false, ...mapSupabaseError(snapshotRes.error) };
      }

      const [participantsRes, tasksRes, eventsRes] = await Promise.all([
        db
          .from('emergency_participants')
          .select('*')
          .eq('session_id', sessionId)
          .order('joined_at', { ascending: true }),
        db
          .from('rescue_tasks')
          .select('*')
          .eq('session_id', sessionId)
          .order('created_at', { ascending: true }),
        db
          .from('emergency_events')
          .select('*')
          .eq('session_id', sessionId)
          .order('created_at', { ascending: true }),
      ]);

      if (participantsRes.error) {
        return { ok: false, ...mapSupabaseError(participantsRes.error) };
      }
      if (tasksRes.error) {
        return { ok: false, ...mapSupabaseError(tasksRes.error) };
      }
      if (eventsRes.error) {
        return { ok: false, ...mapSupabaseError(eventsRes.error) };
      }

      const missedEvents = eventsRes.data.filter(
        (evt) => evt.room_version > lastKnownVersion
      );

      return {
        ok: true,
        data: {
          snapshot: {
            session: snapshotRes.data,
            participants: participantsRes.data,
            tasks: tasksRes.data,
            events: eventsRes.data,
          },
          missedEvents,
        },
      };
    },

    logEmergencyNote: async (
      sessionId: string,
      note: string
    ): Promise<ServiceResult<DbEmergencyEventRow>> => {
      const auth = await requireAuthenticatedUserId();
      if (!auth.ok) {
        return auth;
      }

      const cleanNote = sanitizePlainText(note, 160);
      if (!cleanNote) {
        return {
          ok: false,
          code: 'VALIDATION_ERROR',
          message: 'Note must not be empty.',
        };
      }

      const { data, error } = await auth.data.db.rpc('log_emergency_note', {
        p_session_id: sessionId,
        p_note: cleanNote,
      });

      if (error) {
        return { ok: false, ...mapSupabaseError(error) };
      }

      return { ok: true, data };
    },

    subscribeToSessionRealtime: (
      sessionId: string,
      handlers: SessionRealtimeHandlers
    ): (() => void) => {
      if (!client) {
        handlers.onConnectionChange('disconnected');
        return () => undefined;
      }

      handlers.onConnectionChange('reconnecting');

      const channel = client
        .channel(`emergency-session-${sessionId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'emergency_sessions',
            filter: `id=eq.${sessionId}`,
          },
          (payload) => {
            if ('id' in payload.new) {
              handlers.onSessionChange(payload.new as DbEmergencySessionRow);
            }
          }
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'emergency_participants',
            filter: `session_id=eq.${sessionId}`,
          },
          (payload) => {
            if ('id' in payload.new) {
              handlers.onParticipantChange(
                payload.new as DbEmergencyParticipantRow
              );
            }
          }
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'rescue_tasks',
            filter: `session_id=eq.${sessionId}`,
          },
          (payload) => {
            if ('id' in payload.new) {
              handlers.onTaskChange(payload.new as DbRescueTaskRow);
            }
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'emergency_events',
            filter: `session_id=eq.${sessionId}`,
          },
          (payload) => {
            if ('id' in payload.new) {
              handlers.onEventInsert(payload.new as DbEmergencyEventRow);
            }
          }
        )
        .subscribe((status) => {
          if (status === REALTIME_SUBSCRIBE_STATES.SUBSCRIBED) {
            handlers.onConnectionChange('connected');
          } else {
            handlers.onConnectionChange('disconnected');
          }
        });

      return () => {
        void client.removeChannel(channel);
      };
    },
  };
}

export type SupabaseEmergencyService = ReturnType<
  typeof createSupabaseEmergencyService
>;
