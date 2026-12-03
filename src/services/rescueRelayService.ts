import { sanitizePlainText } from '@/lib/validation';
import type {
  CreateRelayTaskInput,
  ReconnectRoomResult,
  RelayParticipant,
  RelayParticipantRole,
  RelayResult,
  RelayRoom,
  RelayTask,
  RelayTaskStatus,
  RelayTimelineEvent,
  RelayTimelineEventType,
} from '@/types/relay';

const VALID_TASK_TRANSITIONS: Record<
  RelayTaskStatus,
  readonly RelayTaskStatus[]
> = {
  OFFERED: ['ACCEPTED', 'CANCELLED', 'EXPIRED'],
  ACCEPTED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
  EXPIRED: [],
};

const TASK_CREATOR_ROLES: ReadonlySet<RelayParticipantRole> = new Set([
  'victim',
  'family',
  'trusted_contact',
]);

const TASK_RESPONDER_ROLES: ReadonlySet<RelayParticipantRole> = new Set([
  'helper',
  'family',
  'trusted_contact',
]);

const TASK_ASSIGNER_ROLES: ReadonlySet<RelayParticipantRole> = new Set([
  'victim',
  'family',
  'trusted_contact',
]);

export type RoomListener = (room: RelayRoom) => void;

interface RoomInternalState {
  room: RelayRoom;
  idempotencyCache: Map<string, RelayResult<RelayTask>>;
  listeners: Set<RoomListener>;
  txChain: Promise<void>;
}

export interface RescueRelayService {
  readonly createOrGetRoom: (params: {
    readonly incidentId: string;
    readonly victimId: string;
    readonly victimName: string;
  }) => Promise<RelayRoom>;
  readonly getRoomSnapshot: (
    roomId: string,
    actorId: string
  ) => Promise<RelayResult<RelayRoom>>;
  readonly registerParticipant: (
    roomId: string,
    actorId: string,
    participant: {
      readonly id: string;
      readonly displayName: string;
      readonly role: RelayParticipantRole;
      readonly verified?: boolean;
    }
  ) => Promise<RelayResult<RelayParticipant>>;
  readonly createTask: (
    roomId: string,
    actorId: string,
    input: CreateRelayTaskInput
  ) => Promise<RelayResult<RelayTask>>;
  readonly discoverTasks: (
    roomId: string,
    actorId: string,
    filter?: { readonly status?: RelayTaskStatus }
  ) => Promise<RelayResult<readonly RelayTask[]>>;
  readonly acceptTask: (
    roomId: string,
    actorId: string,
    taskId: string,
    idempotencyKey?: string
  ) => Promise<RelayResult<RelayTask>>;
  readonly assignTask: (
    roomId: string,
    actorId: string,
    taskId: string,
    assigneeId: string,
    idempotencyKey?: string
  ) => Promise<RelayResult<RelayTask>>;
  readonly updateTaskProgress: (
    roomId: string,
    actorId: string,
    taskId: string,
    progressNote?: string,
    idempotencyKey?: string
  ) => Promise<RelayResult<RelayTask>>;
  readonly completeTask: (
    roomId: string,
    actorId: string,
    taskId: string,
    completionNote?: string,
    idempotencyKey?: string
  ) => Promise<RelayResult<RelayTask>>;
  readonly cancelTask: (
    roomId: string,
    actorId: string,
    taskId: string,
    reason?: string,
    idempotencyKey?: string
  ) => Promise<RelayResult<RelayTask>>;
  readonly expireStaleTasks: (
    roomId: string
  ) => Promise<RelayResult<RelayRoom>>;
  readonly reconnectRoom: (
    roomId: string,
    actorId: string,
    lastKnownVersion: number
  ) => Promise<RelayResult<ReconnectRoomResult>>;
  readonly subscribeToRoom: (
    roomId: string,
    listener: RoomListener
  ) => () => void;
}

function canTransition(from: RelayTaskStatus, to: RelayTaskStatus): boolean {
  return VALID_TASK_TRANSITIONS[from].includes(to);
}

function createEvent(
  roomId: string,
  version: number,
  type: RelayTimelineEventType,
  actorId: string,
  actorRole: RelayParticipantRole | 'system',
  summary: string,
  timestamp: number,
  taskId?: string
): RelayTimelineEvent {
  return {
    id: `EVT-${String(version)}-${Math.random().toString(36).slice(2, 6)}`,
    roomId,
    version,
    type,
    actorId,
    actorRole,
    summary,
    taskId,
    timestamp,
  };
}

export function createRescueRelayService(
  now: () => number = () => Date.now()
): RescueRelayService {
  const rooms = new Map<string, RoomInternalState>();

  function notifyListeners(state: RoomInternalState): void {
    state.listeners.forEach((listener) => {
      listener(state.room);
    });
  }

  async function runAtomicTransaction<T>(
    roomId: string,
    fn: (state: RoomInternalState) => RelayResult<T>
  ): Promise<RelayResult<T>> {
    const state = rooms.get(roomId);
    if (!state) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: `Coordination room ${roomId} does not exist.`,
      };
    }

    let result: RelayResult<T> = {
      ok: false,
      code: 'CONFLICT',
      message: 'Transaction aborted.',
    };

    const nextTx = state.txChain.then(() => {
      result = fn(state);
      if (result.ok) {
        notifyListeners(state);
      }
    });

    state.txChain = nextTx.catch(() => undefined);
    await nextTx;
    return result;
  }

  function resolveAuthorizedActor(
    room: RelayRoom,
    actorId: string
  ): RelayParticipant | null {
    return room.participants.find((p) => p.id === actorId && p.active) ?? null;
  }

  return {
    createOrGetRoom: async ({ incidentId, victimId, victimName }) => {
      const roomId = `RELAY-${incidentId}`;
      const existing = rooms.get(roomId);
      if (existing) {
        return existing.room;
      }

      const ts = now();
      const cleanVictimName = sanitizePlainText(victimName, 60) || 'Victim';
      const victimParticipant: RelayParticipant = {
        id: victimId,
        displayName: cleanVictimName,
        role: 'victim',
        verified: true,
        joinedAt: ts,
        active: true,
      };

      const initialRoom: RelayRoom = {
        id: roomId,
        incidentId,
        version: 1,
        createdAt: ts,
        updatedAt: ts,
        participants: [victimParticipant],
        tasks: [],
        timeline: [
          createEvent(
            roomId,
            1,
            'ROOM_CREATED',
            victimId,
            'victim',
            `Coordination room opened for incident ${incidentId}`,
            ts
          ),
        ],
      };

      const state: RoomInternalState = {
        room: initialRoom,
        idempotencyCache: new Map(),
        listeners: new Set(),
        txChain: Promise.resolve(),
      };
      rooms.set(roomId, state);
      await Promise.resolve();
      return initialRoom;
    },

    getRoomSnapshot: async (roomId, actorId) => {
      const state = rooms.get(roomId);
      if (!state) {
        return {
          ok: false,
          code: 'NOT_FOUND',
          message: `Coordination room ${roomId} not found.`,
        };
      }
      const actor = resolveAuthorizedActor(state.room, actorId);
      if (!actor) {
        return {
          ok: false,
          code: 'UNAUTHORIZED',
          message: 'Caller is not a registered participant in this room.',
        };
      }
      await Promise.resolve();
      return { ok: true, data: state.room };
    },

    registerParticipant: (roomId, actorId, participant) =>
      runAtomicTransaction(roomId, (state) => {
        const actor = resolveAuthorizedActor(state.room, actorId);
        // Only existing room organizers (victim/family/trusted_contact) can register others,
        // or a verified helper can self-register into the room.
        const isSelfHelperJoin =
          actorId === participant.id &&
          participant.role === 'helper' &&
          Boolean(participant.verified);

        if (!actor && !isSelfHelperJoin) {
          return {
            ok: false,
            code: 'UNAUTHORIZED',
            message: 'Unauthorized participant registration attempt.',
          };
        }

        if (
          actor &&
          !TASK_ASSIGNER_ROLES.has(actor.role) &&
          actor.id !== participant.id
        ) {
          return {
            ok: false,
            code: 'FORBIDDEN',
            message: 'Your role cannot register other participants.',
          };
        }

        const existing = state.room.participants.find(
          (p) => p.id === participant.id
        );
        if (existing) {
          return { ok: true, data: existing, deduplicated: true };
        }

        const cleanName = sanitizePlainText(participant.displayName, 60);
        if (cleanName.length < 2) {
          return {
            ok: false,
            code: 'VALIDATION_ERROR',
            message: 'Participant name must be at least 2 characters.',
          };
        }

        const ts = now();
        const nextVersion = state.room.version + 1;
        const created: RelayParticipant = {
          id: participant.id,
          displayName: cleanName,
          role: participant.role,
          verified: Boolean(participant.verified),
          joinedAt: ts,
          active: true,
        };

        state.room = {
          ...state.room,
          version: nextVersion,
          updatedAt: ts,
          participants: [...state.room.participants, created],
          timeline: [
            ...state.room.timeline,
            createEvent(
              roomId,
              nextVersion,
              'PARTICIPANT_REGISTERED',
              created.id,
              created.role,
              `${created.displayName} joined as ${created.role.replace('_', ' ')}`,
              ts
            ),
          ],
        };

        return { ok: true, data: created };
      }),

    createTask: (roomId, actorId, input) =>
      runAtomicTransaction(roomId, (state) => {
        if (input.idempotencyKey) {
          const cached = state.idempotencyCache.get(
            `create:${actorId}:${input.idempotencyKey}`
          );
          if (cached) {
            return cached.ok ? { ...cached, deduplicated: true } : cached;
          }
        }

        const actor = resolveAuthorizedActor(state.room, actorId);
        if (!actor) {
          return {
            ok: false,
            code: 'UNAUTHORIZED',
            message: 'Only registered participants can create tasks.',
          };
        }

        if (!TASK_CREATOR_ROLES.has(actor.role)) {
          return {
            ok: false,
            code: 'FORBIDDEN',
            message: `Role '${actor.role}' is not permitted to create tasks.`,
          };
        }

        const cleanTitle = sanitizePlainText(input.title, 80);
        if (cleanTitle.length < 3) {
          return {
            ok: false,
            code: 'VALIDATION_ERROR',
            message: 'Task title must be at least 3 characters.',
          };
        }

        const ts = now();
        const nextVersion = state.room.version + 1;
        const taskId = `TSK-${String(nextVersion)}-${Math.random().toString(36).slice(2, 6)}`;
        const task: RelayTask = {
          id: taskId,
          roomId,
          title: cleanTitle,
          description: sanitizePlainText(input.description ?? '', 240),
          category: input.category ?? 'other',
          priority: input.priority ?? 'high',
          status: 'OFFERED',
          createdByParticipantId: actor.id,
          assignedToParticipantId: null,
          version: 1,
          createdAt: ts,
          updatedAt: ts,
          expiresAt:
            input.ttlMs !== undefined && input.ttlMs > 0
              ? ts + input.ttlMs
              : null,
        };

        state.room = {
          ...state.room,
          version: nextVersion,
          updatedAt: ts,
          tasks: [...state.room.tasks, task],
          timeline: [
            ...state.room.timeline,
            createEvent(
              roomId,
              nextVersion,
              'TASK_OFFERED',
              actor.id,
              actor.role,
              `Task offered: ${task.title}`,
              ts,
              task.id
            ),
          ],
        };

        const res: RelayResult<RelayTask> = { ok: true, data: task };
        if (input.idempotencyKey) {
          state.idempotencyCache.set(
            `create:${actorId}:${input.idempotencyKey}`,
            res
          );
        }
        return res;
      }),

    discoverTasks: async (roomId, actorId, filter) => {
      const state = rooms.get(roomId);
      if (!state) {
        return {
          ok: false,
          code: 'NOT_FOUND',
          message: `Coordination room ${roomId} not found.`,
        };
      }
      const actor = resolveAuthorizedActor(state.room, actorId);
      if (!actor) {
        return {
          ok: false,
          code: 'UNAUTHORIZED',
          message: 'Unregistered users cannot discover room tasks.',
        };
      }

      const tasks = filter?.status
        ? state.room.tasks.filter((t) => t.status === filter.status)
        : state.room.tasks;

      await Promise.resolve();
      return { ok: true, data: tasks };
    },

    acceptTask: (roomId, actorId, taskId, idempotencyKey) =>
      runAtomicTransaction(roomId, (state) => {
        if (idempotencyKey) {
          const cached = state.idempotencyCache.get(
            `accept:${actorId}:${taskId}:${idempotencyKey}`
          );
          if (cached) {
            return cached.ok ? { ...cached, deduplicated: true } : cached;
          }
        }

        const actor = resolveAuthorizedActor(state.room, actorId);
        if (!actor) {
          return {
            ok: false,
            code: 'UNAUTHORIZED',
            message: 'Caller is not registered in this room.',
          };
        }

        if (!TASK_RESPONDER_ROLES.has(actor.role)) {
          return {
            ok: false,
            code: 'FORBIDDEN',
            message: `Role '${actor.role}' cannot accept tasks.`,
          };
        }

        const task = state.room.tasks.find((t) => t.id === taskId);
        if (!task) {
          return {
            ok: false,
            code: 'NOT_FOUND',
            message: `Task ${taskId} not found.`,
          };
        }

        const ts = now();
        if (
          task.expiresAt !== null &&
          ts > task.expiresAt &&
          task.status === 'OFFERED'
        ) {
          return {
            ok: false,
            code: 'INVALID_TRANSITION',
            message: 'Task has expired and can no longer be accepted.',
          };
        }

        if (
          task.status !== 'OFFERED' ||
          task.assignedToParticipantId !== null
        ) {
          if (
            task.assignedToParticipantId === actor.id &&
            task.status === 'ACCEPTED'
          ) {
            return { ok: true, data: task, deduplicated: true };
          }
          return {
            ok: false,
            code: 'CONFLICT',
            message: 'Task has already been accepted by another responder.',
          };
        }

        const nextVersion = state.room.version + 1;
        const updatedTask: RelayTask = {
          ...task,
          status: 'ACCEPTED',
          assignedToParticipantId: actor.id,
          version: task.version + 1,
          updatedAt: ts,
        };

        state.room = {
          ...state.room,
          version: nextVersion,
          updatedAt: ts,
          tasks: state.room.tasks.map((t) =>
            t.id === taskId ? updatedTask : t
          ),
          timeline: [
            ...state.room.timeline,
            createEvent(
              roomId,
              nextVersion,
              'TASK_ACCEPTED',
              actor.id,
              actor.role,
              `${actor.displayName} accepted "${task.title}"`,
              ts,
              task.id
            ),
          ],
        };

        const res: RelayResult<RelayTask> = { ok: true, data: updatedTask };
        if (idempotencyKey) {
          state.idempotencyCache.set(
            `accept:${actorId}:${taskId}:${idempotencyKey}`,
            res
          );
        }
        return res;
      }),

    assignTask: (roomId, actorId, taskId, assigneeId, idempotencyKey) =>
      runAtomicTransaction(roomId, (state) => {
        if (idempotencyKey) {
          const cached = state.idempotencyCache.get(
            `assign:${actorId}:${taskId}:${idempotencyKey}`
          );
          if (cached) {
            return cached.ok ? { ...cached, deduplicated: true } : cached;
          }
        }

        const actor = resolveAuthorizedActor(state.room, actorId);
        if (!actor) {
          return {
            ok: false,
            code: 'UNAUTHORIZED',
            message: 'Caller is not registered in this room.',
          };
        }

        if (!TASK_ASSIGNER_ROLES.has(actor.role)) {
          return {
            ok: false,
            code: 'FORBIDDEN',
            message: `Role '${actor.role}' cannot assign tasks.`,
          };
        }

        const assignee = resolveAuthorizedActor(state.room, assigneeId);
        if (!assignee || !TASK_RESPONDER_ROLES.has(assignee.role)) {
          return {
            ok: false,
            code: 'VALIDATION_ERROR',
            message: 'Assignee must be a registered responder in this room.',
          };
        }

        const task = state.room.tasks.find((t) => t.id === taskId);
        if (!task) {
          return {
            ok: false,
            code: 'NOT_FOUND',
            message: `Task ${taskId} not found.`,
          };
        }

        if (
          task.status !== 'OFFERED' ||
          task.assignedToParticipantId !== null
        ) {
          return {
            ok: false,
            code: 'CONFLICT',
            message: 'Task is already assigned or no longer offered.',
          };
        }

        const ts = now();
        const nextVersion = state.room.version + 1;
        const updatedTask: RelayTask = {
          ...task,
          status: 'ACCEPTED',
          assignedToParticipantId: assignee.id,
          version: task.version + 1,
          updatedAt: ts,
        };

        state.room = {
          ...state.room,
          version: nextVersion,
          updatedAt: ts,
          tasks: state.room.tasks.map((t) =>
            t.id === taskId ? updatedTask : t
          ),
          timeline: [
            ...state.room.timeline,
            createEvent(
              roomId,
              nextVersion,
              'TASK_ASSIGNED',
              actor.id,
              actor.role,
              `${actor.displayName} assigned "${task.title}" to ${assignee.displayName}`,
              ts,
              task.id
            ),
          ],
        };

        const res: RelayResult<RelayTask> = { ok: true, data: updatedTask };
        if (idempotencyKey) {
          state.idempotencyCache.set(
            `assign:${actorId}:${taskId}:${idempotencyKey}`,
            res
          );
        }
        return res;
      }),

    updateTaskProgress: (
      roomId,
      actorId,
      taskId,
      progressNote,
      idempotencyKey
    ) =>
      runAtomicTransaction(roomId, (state) => {
        if (idempotencyKey) {
          const cached = state.idempotencyCache.get(
            `progress:${actorId}:${taskId}:${idempotencyKey}`
          );
          if (cached) {
            return cached.ok ? { ...cached, deduplicated: true } : cached;
          }
        }

        const actor = resolveAuthorizedActor(state.room, actorId);
        if (!actor) {
          return {
            ok: false,
            code: 'UNAUTHORIZED',
            message: 'Caller is not registered in this room.',
          };
        }

        const task = state.room.tasks.find((t) => t.id === taskId);
        if (!task) {
          return {
            ok: false,
            code: 'NOT_FOUND',
            message: `Task ${taskId} not found.`,
          };
        }

        if (task.assignedToParticipantId !== actor.id) {
          return {
            ok: false,
            code: 'FORBIDDEN',
            message: 'Only the assigned responder can update task progress.',
          };
        }

        if (!canTransition(task.status, 'IN_PROGRESS')) {
          return {
            ok: false,
            code: 'INVALID_TRANSITION',
            message: `Cannot transition task from ${task.status} to IN_PROGRESS.`,
          };
        }

        const ts = now();
        const nextVersion = state.room.version + 1;
        const cleanNote = progressNote
          ? sanitizePlainText(progressNote, 160)
          : undefined;

        const updatedTask: RelayTask = {
          ...task,
          status: 'IN_PROGRESS',
          progressNote: cleanNote ?? task.progressNote,
          version: task.version + 1,
          updatedAt: ts,
        };

        state.room = {
          ...state.room,
          version: nextVersion,
          updatedAt: ts,
          tasks: state.room.tasks.map((t) =>
            t.id === taskId ? updatedTask : t
          ),
          timeline: [
            ...state.room.timeline,
            createEvent(
              roomId,
              nextVersion,
              'TASK_IN_PROGRESS',
              actor.id,
              actor.role,
              `${actor.displayName} started "${task.title}"`,
              ts,
              task.id
            ),
          ],
        };

        const res: RelayResult<RelayTask> = { ok: true, data: updatedTask };
        if (idempotencyKey) {
          state.idempotencyCache.set(
            `progress:${actorId}:${taskId}:${idempotencyKey}`,
            res
          );
        }
        return res;
      }),

    completeTask: (roomId, actorId, taskId, completionNote, idempotencyKey) =>
      runAtomicTransaction(roomId, (state) => {
        if (idempotencyKey) {
          const cached = state.idempotencyCache.get(
            `complete:${actorId}:${taskId}:${idempotencyKey}`
          );
          if (cached) {
            return cached.ok ? { ...cached, deduplicated: true } : cached;
          }
        }

        const actor = resolveAuthorizedActor(state.room, actorId);
        if (!actor) {
          return {
            ok: false,
            code: 'UNAUTHORIZED',
            message: 'Caller is not registered in this room.',
          };
        }

        const task = state.room.tasks.find((t) => t.id === taskId);
        if (!task) {
          return {
            ok: false,
            code: 'NOT_FOUND',
            message: `Task ${taskId} not found.`,
          };
        }

        const canComplete =
          task.assignedToParticipantId === actor.id || actor.role === 'victim';
        if (!canComplete) {
          return {
            ok: false,
            code: 'FORBIDDEN',
            message:
              'Only the assigned responder or victim can complete this task.',
          };
        }

        if (!canTransition(task.status, 'COMPLETED')) {
          return {
            ok: false,
            code: 'INVALID_TRANSITION',
            message: `Cannot transition task from ${task.status} to COMPLETED.`,
          };
        }

        const ts = now();
        const nextVersion = state.room.version + 1;
        const cleanNote = completionNote
          ? sanitizePlainText(completionNote, 160)
          : undefined;

        const updatedTask: RelayTask = {
          ...task,
          status: 'COMPLETED',
          progressNote: cleanNote ?? task.progressNote,
          completedAt: ts,
          version: task.version + 1,
          updatedAt: ts,
        };

        state.room = {
          ...state.room,
          version: nextVersion,
          updatedAt: ts,
          tasks: state.room.tasks.map((t) =>
            t.id === taskId ? updatedTask : t
          ),
          timeline: [
            ...state.room.timeline,
            createEvent(
              roomId,
              nextVersion,
              'TASK_COMPLETED',
              actor.id,
              actor.role,
              `${actor.displayName} completed "${task.title}"`,
              ts,
              task.id
            ),
          ],
        };

        const res: RelayResult<RelayTask> = { ok: true, data: updatedTask };
        if (idempotencyKey) {
          state.idempotencyCache.set(
            `complete:${actorId}:${taskId}:${idempotencyKey}`,
            res
          );
        }
        return res;
      }),

    cancelTask: (roomId, actorId, taskId, reason, idempotencyKey) =>
      runAtomicTransaction(roomId, (state) => {
        if (idempotencyKey) {
          const cached = state.idempotencyCache.get(
            `cancel:${actorId}:${taskId}:${idempotencyKey}`
          );
          if (cached) {
            return cached.ok ? { ...cached, deduplicated: true } : cached;
          }
        }

        const actor = resolveAuthorizedActor(state.room, actorId);
        if (!actor) {
          return {
            ok: false,
            code: 'UNAUTHORIZED',
            message: 'Caller is not registered in this room.',
          };
        }

        const task = state.room.tasks.find((t) => t.id === taskId);
        if (!task) {
          return {
            ok: false,
            code: 'NOT_FOUND',
            message: `Task ${taskId} not found.`,
          };
        }

        const canCancel =
          task.createdByParticipantId === actor.id || actor.role === 'victim';
        if (!canCancel) {
          return {
            ok: false,
            code: 'FORBIDDEN',
            message: 'Only the task creator or victim can cancel this task.',
          };
        }

        if (!canTransition(task.status, 'CANCELLED')) {
          return {
            ok: false,
            code: 'INVALID_TRANSITION',
            message: `Cannot cancel task in ${task.status} state.`,
          };
        }

        const ts = now();
        const nextVersion = state.room.version + 1;
        const cleanReason = reason ? sanitizePlainText(reason, 160) : undefined;
        const updatedTask: RelayTask = {
          ...task,
          status: 'CANCELLED',
          progressNote: cleanReason ?? task.progressNote,
          version: task.version + 1,
          updatedAt: ts,
        };

        state.room = {
          ...state.room,
          version: nextVersion,
          updatedAt: ts,
          tasks: state.room.tasks.map((t) =>
            t.id === taskId ? updatedTask : t
          ),
          timeline: [
            ...state.room.timeline,
            createEvent(
              roomId,
              nextVersion,
              'TASK_CANCELLED',
              actor.id,
              actor.role,
              `Task "${task.title}" cancelled`,
              ts,
              task.id
            ),
          ],
        };

        const res: RelayResult<RelayTask> = { ok: true, data: updatedTask };
        if (idempotencyKey) {
          state.idempotencyCache.set(
            `cancel:${actorId}:${taskId}:${idempotencyKey}`,
            res
          );
        }
        return res;
      }),

    expireStaleTasks: (roomId) =>
      runAtomicTransaction(roomId, (state) => {
        const ts = now();
        let currentVersion = state.room.version;
        const nextEvents = [...state.room.timeline];

        const nextTasks = state.room.tasks.map((task) => {
          if (
            task.status === 'OFFERED' &&
            task.expiresAt !== null &&
            ts > task.expiresAt
          ) {
            currentVersion += 1;
            nextEvents.push(
              createEvent(
                roomId,
                currentVersion,
                'TASK_EXPIRED',
                'system',
                'system',
                `Task "${task.title}" expired`,
                ts,
                task.id
              )
            );
            return {
              ...task,
              status: 'EXPIRED' as const,
              version: task.version + 1,
              updatedAt: ts,
            };
          }
          return task;
        });

        if (currentVersion > state.room.version) {
          state.room = {
            ...state.room,
            version: currentVersion,
            updatedAt: ts,
            tasks: nextTasks,
            timeline: nextEvents,
          };
        }

        return { ok: true, data: state.room };
      }),

    reconnectRoom: (roomId, actorId, lastKnownVersion) =>
      runAtomicTransaction(roomId, (state) => {
        const actor = resolveAuthorizedActor(state.room, actorId);
        if (!actor) {
          return {
            ok: false,
            code: 'UNAUTHORIZED',
            message: 'Caller is not registered in this room.',
          };
        }

        const missedEvents = state.room.timeline.filter(
          (evt) => evt.version > lastKnownVersion
        );

        const ts = now();
        const nextVersion = state.room.version + 1;
        state.room = {
          ...state.room,
          version: nextVersion,
          updatedAt: ts,
          timeline: [
            ...state.room.timeline,
            createEvent(
              roomId,
              nextVersion,
              'ROOM_RECONNECTED',
              actor.id,
              actor.role,
              `${actor.displayName} resynchronized room state`,
              ts
            ),
          ],
        };

        return {
          ok: true,
          data: {
            room: state.room,
            missedEvents,
          },
        };
      }),

    subscribeToRoom: (roomId, listener) => {
      const state = rooms.get(roomId);
      if (!state) {
        return () => undefined;
      }
      state.listeners.add(listener);
      return () => {
        state.listeners.delete(listener);
      };
    },
  };
}

export const rescueRelayService = createRescueRelayService();
