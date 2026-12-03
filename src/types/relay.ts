export type RelayParticipantRole =
  'victim' | 'family' | 'trusted_contact' | 'helper';

export type RelayTaskStatus =
  | 'OFFERED'
  | 'ACCEPTED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED';

export type RelayTaskPriority = 'critical' | 'high' | 'normal';

export type RelayTaskCategory =
  | 'medical_aid'
  | 'transport'
  | 'shelter'
  | 'family_comms'
  | 'emergency_services'
  | 'other';

export interface RelayParticipant {
  readonly id: string;
  readonly displayName: string;
  readonly role: RelayParticipantRole;
  readonly verified: boolean;
  readonly joinedAt: number;
  readonly active: boolean;
}

export interface RelayTask {
  readonly id: string;
  readonly roomId: string;
  readonly title: string;
  readonly description: string;
  readonly category: RelayTaskCategory;
  readonly priority: RelayTaskPriority;
  readonly status: RelayTaskStatus;
  readonly createdByParticipantId: string;
  readonly assignedToParticipantId: string | null;
  readonly version: number;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly expiresAt: number | null;
  readonly progressNote?: string;
  readonly completedAt?: number;
}

export type RelayTimelineEventType =
  | 'ROOM_CREATED'
  | 'PARTICIPANT_REGISTERED'
  | 'TASK_OFFERED'
  | 'TASK_ACCEPTED'
  | 'TASK_ASSIGNED'
  | 'TASK_IN_PROGRESS'
  | 'TASK_COMPLETED'
  | 'TASK_CANCELLED'
  | 'TASK_EXPIRED'
  | 'ROOM_RECONNECTED';

export interface RelayTimelineEvent {
  readonly id: string;
  readonly roomId: string;
  readonly version: number;
  readonly type: RelayTimelineEventType;
  readonly actorId: string;
  readonly actorRole: RelayParticipantRole | 'system';
  readonly summary: string;
  readonly taskId?: string;
  readonly timestamp: number;
}

export interface RelayRoom {
  readonly id: string;
  readonly incidentId: string;
  readonly version: number;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly participants: readonly RelayParticipant[];
  readonly tasks: readonly RelayTask[];
  readonly timeline: readonly RelayTimelineEvent[];
}

export type RelayErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'INVALID_TRANSITION'
  | 'VALIDATION_ERROR';

export type RelayResult<T> =
  | {
      readonly ok: true;
      readonly data: T;
      readonly deduplicated?: boolean;
    }
  | {
      readonly ok: false;
      readonly code: RelayErrorCode;
      readonly message: string;
    };

export interface CreateRelayTaskInput {
  readonly title: string;
  readonly description?: string;
  readonly category?: RelayTaskCategory;
  readonly priority?: RelayTaskPriority;
  readonly ttlMs?: number;
  readonly idempotencyKey?: string;
}

export interface ReconnectRoomResult {
  readonly room: RelayRoom;
  readonly missedEvents: readonly RelayTimelineEvent[];
}
