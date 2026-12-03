import { useCallback, useEffect, useState, type SyntheticEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  Play,
  Plus,
  RefreshCw,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import {
  AnimatedPresence,
  SlideIn,
} from '@/components/motion/MotionPrimitives';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SelectField, TextField } from '@/components/ui/FormField';
import {
  rescueRelayService,
  type RescueRelayService,
} from '@/services/rescueRelayService';
import type { TrustedContact } from '@/types/emergency';
import type {
  RelayParticipantRole,
  RelayRoom,
  RelayTaskCategory,
  RelayTaskPriority,
  RelayTaskStatus,
} from '@/types/relay';

export interface RescueRelayRoomProps {
  readonly incidentId: string;
  readonly contacts: readonly TrustedContact[];
  readonly service?: RescueRelayService;
}

const TASK_STATUS_META: Record<
  RelayTaskStatus,
  {
    readonly label: string;
    readonly tone: 'info' | 'warning' | 'success' | 'neutral' | 'emergency';
  }
> = {
  OFFERED: { label: 'Offered', tone: 'info' },
  ACCEPTED: { label: 'Accepted', tone: 'warning' },
  IN_PROGRESS: { label: 'In Progress', tone: 'warning' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
  EXPIRED: { label: 'Expired', tone: 'emergency' },
};

const ROLE_OPTIONS: {
  readonly value: RelayParticipantRole;
  readonly label: string;
}[] = [
  { value: 'helper', label: 'Nearby Helper' },
  { value: 'family', label: 'Family Member' },
  { value: 'trusted_contact', label: 'Trusted Contact' },
];

const CATEGORY_OPTIONS: {
  readonly value: RelayTaskCategory;
  readonly label: string;
}[] = [
  { value: 'medical_aid', label: 'Medical Aid' },
  { value: 'transport', label: 'Transport / Evacuation' },
  { value: 'family_comms', label: 'Family Coordination' },
  { value: 'emergency_services', label: '112 / Emergency Services' },
  { value: 'shelter', label: 'Safe Shelter' },
  { value: 'other', label: 'Other' },
];

const PRIORITY_OPTIONS: {
  readonly value: RelayTaskPriority;
  readonly label: string;
}[] = [
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'normal', label: 'Normal' },
];

export function RescueRelayRoom({
  incidentId,
  contacts,
  service = rescueRelayService,
}: RescueRelayRoomProps) {
  const [room, setRoom] = useState<RelayRoom | null>(null);
  const [activeActorId, setActiveActorId] = useState<string>('victim-self');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [isResyncing, setIsResyncing] = useState(false);

  // New participant form state
  const [participantName, setParticipantName] = useState('');
  const [participantRole, setParticipantRole] =
    useState<RelayParticipantRole>('helper');

  // New task form state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskCategory, setTaskCategory] =
    useState<RelayTaskCategory>('medical_aid');
  const [taskPriority, setTaskPriority] = useState<RelayTaskPriority>('high');

  const [selectedAssignees, setSelectedAssignees] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    const init = async () => {
      const created = await service.createOrGetRoom({
        incidentId,
        victimId: 'victim-self',
        victimName: 'Primary User',
      });

      for (const contact of contacts) {
        await service.registerParticipant(created.id, 'victim-self', {
          id: contact.id,
          displayName: contact.name,
          role: 'trusted_contact',
          verified: contact.status === 'verified',
        });
      }

      const snap = await service.getRoomSnapshot(created.id, 'victim-self');
      if (!active) {
        return;
      }
      if (snap.ok) {
        setRoom(snap.data);
      }

      unsubscribe = service.subscribeToRoom(created.id, (updatedRoom) => {
        if (active) {
          setRoom(updatedRoom);
        }
      });
    };

    void init();

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [contacts, incidentId, service]);

  const handleRegisterParticipant = useCallback(
    async (event: SyntheticEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!room) {
        return;
      }
      setErrorBanner(null);
      const newId = `PRT-${String(Date.now())}-${Math.random().toString(36).slice(2, 5)}`;
      const res = await service.registerParticipant(room.id, activeActorId, {
        id: newId,
        displayName: participantName,
        role: participantRole,
        verified: true,
      });

      if (!res.ok) {
        setErrorBanner(res.message);
        return;
      }
      setParticipantName('');
    },
    [activeActorId, participantName, participantRole, room, service]
  );

  const handleCreateTask = useCallback(
    async (event: SyntheticEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!room) {
        return;
      }
      setErrorBanner(null);
      const res = await service.createTask(room.id, activeActorId, {
        title: taskTitle,
        category: taskCategory,
        priority: taskPriority,
      });

      if (!res.ok) {
        setErrorBanner(res.message);
        return;
      }
      setTaskTitle('');
    },
    [activeActorId, room, service, taskCategory, taskPriority, taskTitle]
  );

  const handleReconnect = useCallback(async () => {
    if (!room) {
      return;
    }
    setErrorBanner(null);
    setIsResyncing(true);
    try {
      const res = await service.reconnectRoom(
        room.id,
        activeActorId,
        room.version
      );
      if (!res.ok) {
        setErrorBanner(res.message);
        return;
      }
      setRoom(res.data.room);
    } finally {
      setIsResyncing(false);
    }
  }, [activeActorId, room, service]);

  if (!room) {
    return (
      <Card surface="dark" className="text-white">
        <p className="text-sm text-secondary">
          Initializing Rescue Relay coordination room…
        </p>
      </Card>
    );
  }

  const activeActor =
    room.participants.find((p) => p.id === activeActorId) ??
    room.participants[0];

  const responders = room.participants.filter((p) => p.role !== 'victim');

  return (
    <Card
      surface="dark"
      role="region"
      aria-label="Rescue Relay Coordination Room"
      className="space-y-6 text-white"
    >
      {/* Room Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <ClipboardList
              className="h-5 w-5 text-info-blue"
              aria-hidden="true"
            />
            <h2 className="text-lg font-semibold">Rescue Relay Room</h2>
          </div>
          <p className="mt-0.5 font-mono text-xs text-secondary">
            {room.id} • Version {String(room.version)}
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <SelectField
            label="Acting As"
            surface="dark"
            options={room.participants.map((p) => ({
              value: p.id,
              label: `${p.displayName} (${p.role.replace('_', ' ')})`,
            }))}
            value={activeActor?.id ?? 'victim-self'}
            onChange={(event) => {
              setActiveActorId(event.target.value);
              setErrorBanner(null);
            }}
            className="text-xs"
          />
          <Button
            variant="secondary"
            size="sm"
            isLoading={isResyncing}
            onClick={() => {
              void handleReconnect();
            }}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
          >
            {isResyncing ? 'Resyncing…' : 'Resync Room'}
          </Button>
        </div>
      </div>

      <AnimatedPresence>
        {errorBanner ? (
          <SlideIn>
            <div
              role="alert"
              className="flex items-center gap-2 rounded-[var(--radius-md)] border border-emergency-red/50 bg-emergency-red/15 px-3.5 py-2.5 text-sm text-red-100"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorBanner}</span>
            </div>
          </SlideIn>
        ) : null}
      </AnimatedPresence>

      {/* Participants & Registration */}
      <section aria-label="Coordination participants" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <Users className="h-4 w-4 text-success-green" aria-hidden="true" />
            <span>
              Registered Participants ({String(room.participants.length)})
            </span>
          </h3>
        </div>

        <div aria-live="polite" className="flex flex-wrap gap-2">
          {room.participants.map((participant) => (
            <Badge
              key={participant.id}
              tone={participant.role === 'victim' ? 'emergency' : 'info'}
              className="animate-saathi-fade-up"
            >
              {participant.displayName} • {participant.role.replace('_', ' ')}
            </Badge>
          ))}
        </div>

        <form
          onSubmit={(event) => {
            void handleRegisterParticipant(event);
          }}
          className="grid gap-2 rounded-[var(--radius-md)] border border-navy-border bg-navy p-3 sm:grid-cols-[1fr_180px_auto] sm:items-end"
        >
          <TextField
            label="Add Participant"
            surface="dark"
            placeholder="e.g. Responder Vikram"
            value={participantName}
            onChange={(event) => {
              setParticipantName(event.target.value);
            }}
          />
          <SelectField
            label="Role"
            surface="dark"
            options={ROLE_OPTIONS}
            value={participantRole}
            onChange={(event) => {
              setParticipantRole(event.target.value as RelayParticipantRole);
            }}
          />
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            leftIcon={<UserPlus className="h-4 w-4" aria-hidden="true" />}
          >
            Register
          </Button>
        </form>
      </section>

      {/* Task Creation */}
      <section aria-label="Create coordination task" className="space-y-3">
        <h3 className="text-sm font-semibold text-white">
          Create Coordination Task
        </h3>
        <form
          onSubmit={(event) => {
            void handleCreateTask(event);
          }}
          className="space-y-3 rounded-[var(--radius-md)] border border-navy-border bg-navy p-3"
        >
          <TextField
            label="Task Title"
            surface="dark"
            placeholder="e.g. Bring first-aid kit to Gate 2"
            value={taskTitle}
            onChange={(event) => {
              setTaskTitle(event.target.value);
            }}
          />
          <div className="grid gap-2 sm:grid-cols-[1fr_130px_auto] sm:items-end">
            <SelectField
              label="Category"
              surface="dark"
              options={CATEGORY_OPTIONS}
              value={taskCategory}
              onChange={(event) => {
                setTaskCategory(event.target.value as RelayTaskCategory);
              }}
            />
            <SelectField
              label="Priority"
              surface="dark"
              options={PRIORITY_OPTIONS}
              value={taskPriority}
              onChange={(event) => {
                setTaskPriority(event.target.value as RelayTaskPriority);
              }}
            />
            <Button
              type="submit"
              variant="secondary"
              size="sm"
              leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
            >
              Offer Task
            </Button>
          </div>
        </form>
      </section>

      {/* Task Discovery & Lifecycle */}
      <section aria-label="Coordination tasks" className="space-y-3">
        <h3 className="text-sm font-semibold text-white">
          Coordination Tasks ({String(room.tasks.length)})
        </h3>

        {room.tasks.length === 0 ? (
          <p className="rounded-[var(--radius-md)] border border-navy-border bg-navy p-4 text-sm text-secondary">
            No coordination tasks offered yet. Create a task above to coordinate
            assistance.
          </p>
        ) : (
          <ul aria-live="polite" className="space-y-3">
            {room.tasks.map((task) => {
              const meta = TASK_STATUS_META[task.status];
              const assignee = room.participants.find(
                (p) => p.id === task.assignedToParticipantId
              );
              const candidateAssigneeId =
                selectedAssignees[task.id] ?? responders[0]?.id ?? '';

              return (
                <li
                  key={task.id}
                  className="animate-saathi-fade-up space-y-3 rounded-[var(--radius-md)] border border-navy-border bg-navy p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-white">
                          {task.title}
                        </span>
                        <Badge
                          tone={meta.tone}
                          className="transition-colors duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)]"
                        >
                          {meta.label}
                        </Badge>
                        <Badge tone="neutral">{task.priority}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-secondary">
                        {assignee
                          ? `Assigned to: ${assignee.displayName}`
                          : 'Unassigned • Open for responders'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {task.status === 'OFFERED' ? (
                      <>
                        <Button
                          variant="success"
                          size="sm"
                          onClick={() => {
                            void service
                              .acceptTask(room.id, activeActorId, task.id)
                              .then((res) => {
                                if (!res.ok) {
                                  setErrorBanner(res.message);
                                }
                              });
                          }}
                        >
                          Accept Task
                        </Button>

                        {responders.length > 0 ? (
                          <div className="flex items-center gap-1.5">
                            <select
                              aria-label={`Assign ${task.title} to responder`}
                              value={candidateAssigneeId}
                              onChange={(event) => {
                                setSelectedAssignees((prev) => ({
                                  ...prev,
                                  [task.id]: event.target.value,
                                }));
                              }}
                              className="min-h-11 rounded-[var(--radius-sm)] border border-navy-border bg-navy-elevated px-2.5 text-xs text-white"
                            >
                              {responders.map((r) => (
                                <option key={r.id} value={r.id}>
                                  {r.displayName}
                                </option>
                              ))}
                            </select>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                if (!candidateAssigneeId) {
                                  return;
                                }
                                void service
                                  .assignTask(
                                    room.id,
                                    activeActorId,
                                    task.id,
                                    candidateAssigneeId
                                  )
                                  .then((res) => {
                                    if (!res.ok) {
                                      setErrorBanner(res.message);
                                    }
                                  });
                              }}
                            >
                              Assign
                            </Button>
                          </div>
                        ) : null}
                      </>
                    ) : null}

                    {task.status === 'ACCEPTED' ? (
                      <Button
                        variant="primary"
                        size="sm"
                        leftIcon={<Play className="h-3.5 w-3.5" />}
                        onClick={() => {
                          void service
                            .updateTaskProgress(room.id, activeActorId, task.id)
                            .then((res) => {
                              if (!res.ok) {
                                setErrorBanner(res.message);
                              }
                            });
                        }}
                      >
                        Start Progress
                      </Button>
                    ) : null}

                    {task.status === 'IN_PROGRESS' ? (
                      <Button
                        variant="success"
                        size="sm"
                        leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                        onClick={() => {
                          void service
                            .completeTask(room.id, activeActorId, task.id)
                            .then((res) => {
                              if (!res.ok) {
                                setErrorBanner(res.message);
                              }
                            });
                        }}
                      >
                        Complete Task
                      </Button>
                    ) : null}

                    {task.status === 'OFFERED' ||
                    task.status === 'ACCEPTED' ||
                    task.status === 'IN_PROGRESS' ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-secondary hover:text-white"
                        leftIcon={<XCircle className="h-3.5 w-3.5" />}
                        onClick={() => {
                          void service
                            .cancelTask(room.id, activeActorId, task.id)
                            .then((res) => {
                              if (!res.ok) {
                                setErrorBanner(res.message);
                              }
                            });
                        }}
                      >
                        Cancel
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Relay Event Timeline */}
      <section aria-label="Relay coordination timeline" className="space-y-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <Clock className="h-4 w-4 text-info-blue" aria-hidden="true" />
          <span>Relay Timeline</span>
        </h3>
        <ol
          aria-live="polite"
          className="max-h-56 space-y-1.5 overflow-y-auto pr-1"
        >
          {room.timeline.map((evt) => (
            <li
              key={evt.id}
              className="animate-saathi-fade-up flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-navy-border bg-navy px-3 py-2 text-xs"
            >
              <span className="text-white/90">{evt.summary}</span>
              <span className="shrink-0 font-mono text-secondary">
                v{String(evt.version)}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </Card>
  );
}
