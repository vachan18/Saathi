import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock,
  ExternalLink,
  LocateFixed,
  Play,
  RotateCcw,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { FadeIn } from '@/components/motion/MotionPrimitives';
import { RescueOrbit } from '@/components/emergency/RescueOrbit';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { FocusedShellLayout } from '@/layouts/FocusedShellLayout';
import { formatCoordinates } from '@/lib/location';
import {
  createInitialSimulatorState,
  getSimulatedOrbitModel,
  loadSimulatorState,
  publishSimulatorState,
  simActivateSos,
  simFamilyAcknowledge,
  simHelperAcceptTask,
  simHelperCompleteTask,
  simHelperDiscoverAndOffer,
  simHelperUpdateProgress,
  simResolveIncident,
  simShareLocation,
  subscribeSimulatorState,
  SYNTHETIC_FAMILY,
  SYNTHETIC_HELPER,
  SYNTHETIC_VICTIM,
  type SimulatorRole,
  type SimulatorSessionState,
} from '@/services/rescueSimulatorEngine';
import { cn } from '@/utils/cn';

function parseRoleParam(raw: string | null): SimulatorRole {
  if (raw === 'victim' || raw === 'family' || raw === 'helper') {
    return raw;
  }
  return 'all';
}

export function SimulatorPage() {
  useDocumentTitle('Rescue Simulator');
  const [searchParams, setSearchParams] = useSearchParams();
  const activeRole = parseRoleParam(searchParams.get('role'));

  const [simState, setSimState] = useState<SimulatorSessionState>(() =>
    loadSimulatorState()
  );

  useEffect(() => {
    return subscribeSimulatorState((nextState) => {
      setSimState(nextState);
    });
  }, []);

  const applyTransition = useCallback(
    (updater: (prev: SimulatorSessionState) => SimulatorSessionState) => {
      setSimState((prev) => {
        const next = updater(prev);
        publishSimulatorState(next);
        return next;
      });
    },
    []
  );

  const handleResetDemo = () => {
    const fresh = createInitialSimulatorState();
    publishSimulatorState(fresh);
    setSimState(fresh);
  };

  const selectRole = (role: SimulatorRole) => {
    if (role === 'all') {
      setSearchParams({});
    } else {
      setSearchParams({ role });
    }
  };

  const orbitModel = getSimulatedOrbitModel(simState);
  const incident = simState.incident;

  return (
    <FocusedShellLayout
      title="Rescue Simulator"
      badgeText="SIMULATION • NO REAL ALERTS"
      maxWidth="5xl"
    >
      <div className="space-y-6">
        {/* Persistent Simulation Disclaimer Banner */}
        <Card
          surface="dark"
          role="region"
          aria-label="Simulation notice"
          className="border-info-blue/50 bg-info-blue/15 text-white"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-amber-300"
                aria-hidden="true"
              />
              <div>
                <h1 className="text-xl font-bold tracking-tight">
                  SAATHI 30 Rescue Simulator (S-12)
                </h1>
                <p className="mt-1 text-xs text-white/85">
                  [SIMULATION — NO REAL ALERTS SENT] All notifications,
                  incidents, and responders are synthetic. Syncs across tabs in
                  this browser only; separate physical devices require hosted
                  Supabase Realtime.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="info">Session v{String(simState.version)}</Badge>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleResetDemo}
                leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
              >
                Reset Demo
              </Button>
            </div>
          </div>
        </Card>

        {/* Role-Based Simulator Navigation & Multi-Session Links */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="Simulator role navigation"
            className="flex flex-wrap gap-2"
          >
            {(
              [
                { id: 'all', label: 'All 3 Roles (Judge View)' },
                { id: 'victim', label: 'Role 1: Victim' },
                { id: 'family', label: 'Role 2: Family' },
                { id: 'helper', label: 'Role 3: Helper' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  selectRole(tab.id);
                }}
                aria-pressed={activeRole === tab.id}
                className={cn(
                  'min-h-11 rounded-[var(--radius-md)] border px-3.5 py-2 text-xs font-semibold transition-[background-color,border-color,color,transform] duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)] active:scale-[0.98]',
                  activeRole === tab.id
                    ? 'border-white bg-white text-navy'
                    : 'border-navy-border bg-navy-elevated text-secondary hover:text-white'
                )}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-secondary">
              Open separate tab (same browser):
            </span>
            {(['victim', 'family', 'helper'] as const).map((role) => (
              <a
                key={role}
                href={`/simulator?role=${role}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-navy-border bg-navy-elevated px-2.5 py-1.5 font-medium text-white hover:bg-navy"
              >
                <span className="capitalize">{role}</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        {/* Role Panels */}
        <FadeIn key={activeRole}>
          <div
            className={cn(
              'grid gap-6',
              activeRole === 'all' ? 'lg:grid-cols-3' : 'grid-cols-1'
            )}
          >
            {/* ROLE 1 — VICTIM VIEW */}
            {activeRole === 'all' || activeRole === 'victim' ? (
              <Card
                surface="dark"
                role="region"
                aria-label="Victim View"
                className="space-y-4 border-emergency-red/30 text-white"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-navy-border pb-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold tracking-wider text-emergency-red uppercase">
                      Role 1 • Victim View
                    </p>
                    <h2 className="text-base font-bold">
                      {SYNTHETIC_VICTIM.name}
                    </h2>
                  </div>
                  <Badge
                    className="shrink-0"
                    tone={
                      incident?.status === 'active'
                        ? 'emergency'
                        : incident?.status === 'resolved_safe'
                          ? 'success'
                          : 'neutral'
                    }
                  >
                    {incident?.status === 'active'
                      ? 'SIMULATED SOS ACTIVE'
                      : incident?.status === 'resolved_safe'
                        ? 'RESOLVED SAFE'
                        : 'STANDBY'}
                  </Badge>
                </div>

                {!incident || incident.status === 'resolved_safe' ? (
                  <Button
                    variant="emergency"
                    fullWidth
                    size="lg"
                    onClick={() => {
                      applyTransition((prev) => simActivateSos(prev));
                    }}
                    leftIcon={
                      <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                    }
                  >
                    Activate Simulated SOS
                  </Button>
                ) : (
                  <div className="space-y-3">
                    <div className="rounded-[var(--radius-md)] border border-navy-border bg-navy p-3 text-xs">
                      <p className="font-semibold text-white">
                        Incident: {incident.id} (Simulated)
                      </p>
                      <p className="mt-1 font-mono text-secondary">
                        {incident.location
                          ? `${formatCoordinates(incident.location.latitude, incident.location.longitude)} (±${String(incident.location.accuracyMeters)}m)`
                          : 'Location pending'}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          applyTransition((prev) => simShareLocation(prev));
                        }}
                        leftIcon={
                          <LocateFixed className="h-4 w-4" aria-hidden="true" />
                        }
                      >
                        Share Location
                      </Button>
                      <Button
                        variant="success"
                        size="sm"
                        onClick={() => {
                          applyTransition((prev) => simResolveIncident(prev));
                        }}
                        leftIcon={
                          <CheckCircle2
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                        }
                      >
                        Mark Safe
                      </Button>
                    </div>

                    {simState.task ? (
                      <div className="rounded-[var(--radius-md)] border border-navy-border bg-navy p-3 text-xs">
                        <p className="text-secondary">Assistance Progress</p>
                        <p className="mt-1 font-semibold text-white">
                          {simState.task.title}
                        </p>
                        <p className="mt-1 text-emerald-300">
                          Status: {simState.task.status}
                          {simState.task.assignedTo
                            ? ` • ${simState.task.assignedTo}`
                            : ''}
                        </p>
                      </div>
                    ) : null}
                  </div>
                )}
              </Card>
            ) : null}

            {/* ROLE 2 — FAMILY VIEW */}
            {activeRole === 'all' || activeRole === 'family' ? (
              <Card
                surface="dark"
                role="region"
                aria-label="Family View"
                className="space-y-4 border-info-blue/30 text-white"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-navy-border pb-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold tracking-wider text-info-blue uppercase">
                      Role 2 • Family View
                    </p>
                    <h2 className="text-base font-bold">
                      {SYNTHETIC_FAMILY.name}
                    </h2>
                  </div>
                  <Badge
                    className="shrink-0"
                    tone={
                      simState.familyAcknowledged
                        ? 'success'
                        : simState.familyAlertReceived
                          ? 'warning'
                          : 'neutral'
                    }
                  >
                    {simState.familyAcknowledged
                      ? 'Acknowledged'
                      : simState.familyAlertReceived
                        ? 'Simulated Alert Received'
                        : 'Waiting'}
                  </Badge>
                </div>

                {!incident ? (
                  <p className="text-xs text-secondary">
                    No active simulated alerts. Waiting for Victim to trigger
                    SOS.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <div
                      role="status"
                      className="rounded-[var(--radius-md)] border border-navy-border bg-navy p-3 text-xs"
                    >
                      <p className="flex items-center gap-1.5 font-semibold text-amber-200">
                        <BellRing className="h-4 w-4" aria-hidden="true" />
                        <span>
                          [SIMULATED] Emergency Alert for{' '}
                          {SYNTHETIC_VICTIM.name}
                        </span>
                      </p>
                      <p className="mt-1 font-mono text-secondary">
                        {incident.location
                          ? formatCoordinates(
                              incident.location.latitude,
                              incident.location.longitude
                            )
                          : 'Location unavailable'}
                      </p>
                    </div>

                    {!simState.familyAcknowledged &&
                    incident.status === 'active' ? (
                      <Button
                        variant="primary"
                        fullWidth
                        size="sm"
                        onClick={() => {
                          applyTransition((prev) => simFamilyAcknowledge(prev));
                        }}
                        leftIcon={
                          <UserCheck className="h-4 w-4" aria-hidden="true" />
                        }
                      >
                        Acknowledge Simulated Alert
                      </Button>
                    ) : null}

                    <div className="rounded-[var(--radius-md)] border border-navy-border bg-navy p-3 text-xs">
                      <p className="font-semibold text-white">
                        Helper Activity
                      </p>
                      <p className="mt-1 text-secondary">
                        {simState.task?.assignedTo
                          ? `${simState.task.assignedTo} — ${simState.task.status}`
                          : 'No helper assigned yet'}
                      </p>
                    </div>
                  </div>
                )}
              </Card>
            ) : null}

            {/* ROLE 3 — HELPER VIEW */}
            {activeRole === 'all' || activeRole === 'helper' ? (
              <Card
                surface="dark"
                role="region"
                aria-label="Helper View"
                className="space-y-4 border-success-green/30 text-white"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-navy-border pb-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold tracking-wider text-success-green uppercase">
                      Role 3 • Helper View
                    </p>
                    <h2 className="text-base font-bold">
                      {SYNTHETIC_HELPER.name}
                    </h2>
                  </div>
                  <Badge
                    className="shrink-0"
                    tone={simState.task?.assignedTo ? 'success' : 'neutral'}
                  >
                    {simState.task?.status ?? 'Standby'}
                  </Badge>
                </div>

                {!incident ? (
                  <p className="text-xs text-secondary">
                    Scanning for nearby [SIMULATED] test incidents…
                  </p>
                ) : (
                  <div className="space-y-3">
                    <div className="rounded-[var(--radius-md)] border border-navy-border bg-navy p-3 text-xs">
                      <p className="font-semibold text-white">
                        Discovered: {incident.id} (
                        {String(SYNTHETIC_HELPER.distanceMeters)}m away)
                      </p>
                      <p className="mt-1 text-secondary">
                        Task: {simState.task?.title ?? 'None'}
                      </p>
                      {simState.task?.progressNote ? (
                        <p className="mt-1 text-emerald-300">
                          {simState.task.progressNote}
                        </p>
                      ) : null}
                    </div>

                    {incident.status === 'active' ? (
                      <div className="flex flex-wrap gap-2">
                        {!simState.helperOffered ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              applyTransition((prev) =>
                                simHelperDiscoverAndOffer(prev)
                              );
                            }}
                            leftIcon={
                              <Users className="h-4 w-4" aria-hidden="true" />
                            }
                          >
                            Offer Assistance
                          </Button>
                        ) : null}

                        {simState.task?.status === 'OFFERED' ? (
                          <Button
                            variant="success"
                            size="sm"
                            onClick={() => {
                              applyTransition((prev) =>
                                simHelperAcceptTask(prev)
                              );
                            }}
                          >
                            Accept Task
                          </Button>
                        ) : null}

                        {simState.task?.status === 'ACCEPTED' ? (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => {
                              applyTransition((prev) =>
                                simHelperUpdateProgress(prev)
                              );
                            }}
                            leftIcon={
                              <Play
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            }
                          >
                            Start Progress
                          </Button>
                        ) : null}

                        {simState.task?.status === 'IN_PROGRESS' ? (
                          <Button
                            variant="success"
                            size="sm"
                            onClick={() => {
                              applyTransition((prev) =>
                                simHelperCompleteTask(prev)
                              );
                            }}
                            leftIcon={
                              <CheckCircle2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            }
                          >
                            Complete Assistance
                          </Button>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                )}
              </Card>
            ) : null}
          </div>
        </FadeIn>

        {/* Shared Rescue Orbit & Timeline (Visible to all synchronized roles) */}
        {orbitModel ? <RescueOrbit model={orbitModel} /> : null}

        {incident ? (
          <Card surface="dark" className="text-white">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-info-blue" aria-hidden="true" />
              <h2 className="text-sm font-semibold">
                Synchronized Simulation Timeline
              </h2>
            </div>
            <ol
              aria-label="Simulated emergency timeline"
              aria-live="polite"
              className="mt-3 space-y-2"
            >
              {incident.timeline.map((evt) => (
                <li
                  key={evt.id}
                  className="animate-saathi-fade-up flex items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-navy-border bg-navy px-3 py-2 text-xs"
                >
                  <span>{evt.label}</span>
                  <span className="shrink-0 font-mono text-secondary">
                    {new Date(evt.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        ) : null}
      </div>
    </FocusedShellLayout>
  );
}
