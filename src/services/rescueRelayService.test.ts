import { describe, expect, it } from 'vitest';
import { createRescueRelayService } from '@/services/rescueRelayService';

describe('RescueRelayService', () => {
  async function setupRoomWithHelpers() {
    let clock = 100_000;
    const service = createRescueRelayService(() => clock);
    const advanceClock = (ms: number) => {
      clock += ms;
    };

    const room = await service.createOrGetRoom({
      incidentId: 'INC-100',
      victimId: 'victim-1',
      victimName: 'Priya',
    });

    await service.registerParticipant(room.id, 'victim-1', {
      id: 'family-1',
      displayName: 'Meera',
      role: 'family',
      verified: true,
    });

    await service.registerParticipant(room.id, 'helper-1', {
      id: 'helper-1',
      displayName: 'Dr. Kavita',
      role: 'helper',
      verified: true,
    });

    await service.registerParticipant(room.id, 'helper-2', {
      id: 'helper-2',
      displayName: 'Vikram',
      role: 'helper',
      verified: true,
    });

    return { service, roomId: room.id, advanceClock };
  }

  it('1. Supports multiple helpers and full OFFERED -> ACCEPTED -> IN_PROGRESS -> COMPLETED lifecycle', async () => {
    const { service, roomId } = await setupRoomWithHelpers();

    const created = await service.createTask(roomId, 'family-1', {
      title: 'Bring trauma kit',
      category: 'medical_aid',
      priority: 'critical',
    });
    expect(created.ok).toBe(true);
    if (!created.ok) {
      return;
    }
    expect(created.data.status).toBe('OFFERED');

    const discovered = await service.discoverTasks(roomId, 'helper-1', {
      status: 'OFFERED',
    });
    expect(discovered.ok).toBe(true);
    if (discovered.ok) {
      expect(discovered.data).toHaveLength(1);
    }

    const accepted = await service.acceptTask(
      roomId,
      'helper-1',
      created.data.id
    );
    expect(accepted.ok).toBe(true);
    if (accepted.ok) {
      expect(accepted.data.status).toBe('ACCEPTED');
      expect(accepted.data.assignedToParticipantId).toBe('helper-1');
    }

    const started = await service.updateTaskProgress(
      roomId,
      'helper-1',
      created.data.id,
      '2 minutes away'
    );
    expect(started.ok).toBe(true);
    if (started.ok) {
      expect(started.data.status).toBe('IN_PROGRESS');
    }

    const completed = await service.completeTask(
      roomId,
      'helper-1',
      created.data.id,
      'Kit delivered'
    );
    expect(completed.ok).toBe(true);
    if (completed.ok) {
      expect(completed.data.status).toBe('COMPLETED');
    }
  });

  it('2. Simultaneous task acceptance: allows only one winner and rejects concurrent second helper with CONFLICT', async () => {
    const { service, roomId } = await setupRoomWithHelpers();

    const created = await service.createTask(roomId, 'victim-1', {
      title: 'Escort to ambulance',
    });
    expect(created.ok).toBe(true);
    if (!created.ok) {
      return;
    }

    const [res1, res2] = await Promise.all([
      service.acceptTask(roomId, 'helper-1', created.data.id),
      service.acceptTask(roomId, 'helper-2', created.data.id),
    ]);

    const successes = [res1, res2].filter((r) => r.ok);
    const conflicts = [res1, res2].filter(
      (r) => !r.ok && r.code === 'CONFLICT'
    );

    expect(successes).toHaveLength(1);
    expect(conflicts).toHaveLength(1);
  });

  it('3. Rejects unauthorized task creation, acceptance, progress updates, and unregistered callers', async () => {
    const { service, roomId } = await setupRoomWithHelpers();

    // Unregistered user cannot discover or create
    const unauth = await service.discoverTasks(roomId, 'intruder-99');
    expect(unauth.ok).toBe(false);
    if (!unauth.ok) {
      expect(unauth.code).toBe('UNAUTHORIZED');
    }

    // Helper cannot create tasks
    const helperCreate = await service.createTask(roomId, 'helper-1', {
      title: 'Unauthorized task',
    });
    expect(helperCreate.ok).toBe(false);
    if (!helperCreate.ok) {
      expect(helperCreate.code).toBe('FORBIDDEN');
    }

    // Victim creates task, helper-1 accepts
    const created = await service.createTask(roomId, 'victim-1', {
      title: 'Call 112',
    });
    if (!created.ok) {
      return;
    }

    // Victim cannot accept responder task
    const victimAccept = await service.acceptTask(
      roomId,
      'victim-1',
      created.data.id
    );
    expect(victimAccept.ok).toBe(false);
    if (!victimAccept.ok) {
      expect(victimAccept.code).toBe('FORBIDDEN');
    }

    await service.acceptTask(roomId, 'helper-1', created.data.id);

    // helper-2 cannot update progress on helper-1's task
    const wrongHelperProgress = await service.updateTaskProgress(
      roomId,
      'helper-2',
      created.data.id
    );
    expect(wrongHelperProgress.ok).toBe(false);
    if (!wrongHelperProgress.ok) {
      expect(wrongHelperProgress.code).toBe('FORBIDDEN');
    }

    // helper-2 cannot cancel victim's task
    const wrongHelperCancel = await service.cancelTask(
      roomId,
      'helper-2',
      created.data.id
    );
    expect(wrongHelperCancel.ok).toBe(false);
    if (!wrongHelperCancel.ok) {
      expect(wrongHelperCancel.code).toBe('FORBIDDEN');
    }
  });

  it('4. Rejects invalid state transitions and handles task expiration', async () => {
    const { service, roomId, advanceClock } = await setupRoomWithHelpers();

    const created = await service.createTask(roomId, 'victim-1', {
      title: 'Bring water',
      ttlMs: 5_000,
    });
    if (!created.ok) {
      return;
    }

    // Cannot complete OFFERED task directly
    const invalidComplete = await service.completeTask(
      roomId,
      'victim-1',
      created.data.id
    );
    expect(invalidComplete.ok).toBe(false);
    if (!invalidComplete.ok) {
      expect(invalidComplete.code).toBe('INVALID_TRANSITION');
    }

    // Expire task after TTL
    advanceClock(10_000);
    const expiredRoom = await service.expireStaleTasks(roomId);
    expect(expiredRoom.ok).toBe(true);
    if (expiredRoom.ok) {
      expect(expiredRoom.data.tasks[0]?.status).toBe('EXPIRED');
    }

    // Cannot accept EXPIRED task
    const acceptExpired = await service.acceptTask(
      roomId,
      'helper-1',
      created.data.id
    );
    expect(acceptExpired.ok).toBe(false);
    if (!acceptExpired.ok) {
      expect(acceptExpired.code).toBe('CONFLICT');
    }
  });

  it('5. Supports reconnection with missed events resynchronization', async () => {
    const { service, roomId } = await setupRoomWithHelpers();

    const snapBefore = await service.getRoomSnapshot(roomId, 'helper-2');
    expect(snapBefore.ok).toBe(true);
    if (!snapBefore.ok) {
      return;
    }
    const lastKnownVersion = snapBefore.data.version;

    // While helper-2 was disconnected, family-1 creates and helper-1 accepts
    const t = await service.createTask(roomId, 'family-1', {
      title: 'Meet at main gate',
    });
    if (!t.ok) {
      return;
    }
    await service.acceptTask(roomId, 'helper-1', t.data.id);

    const reconnected = await service.reconnectRoom(
      roomId,
      'helper-2',
      lastKnownVersion
    );
    expect(reconnected.ok).toBe(true);
    if (reconnected.ok) {
      expect(reconnected.data.missedEvents.length).toBeGreaterThanOrEqual(2);
      expect(reconnected.data.room.tasks).toHaveLength(1);
    }
  });

  it('6. Deduplicates duplicate requests using idempotency keys', async () => {
    const { service, roomId } = await setupRoomWithHelpers();

    const first = await service.createTask(roomId, 'victim-1', {
      title: 'Need inhaler',
      idempotencyKey: 'idem-create-1',
    });
    const second = await service.createTask(roomId, 'victim-1', {
      title: 'Need inhaler',
      idempotencyKey: 'idem-create-1',
    });

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(second.deduplicated).toBe(true);
      expect(second.data.id).toBe(first.data.id);
    }

    const tasks = await service.discoverTasks(roomId, 'victim-1');
    if (tasks.ok) {
      expect(tasks.data).toHaveLength(1);
    }
  });
});
