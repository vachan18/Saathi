import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  LocateFixed,
  MapPinOff,
  Radio,
  ShieldAlert,
  UserCheck,
  Users,
  WifiOff,
} from 'lucide-react';
import { m } from 'motion/react';
import {
  AnimatedPresence,
  FadeIn,
  SlideIn,
} from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { formatRelativeTimestamp } from '@/lib/location';
import { orbitNodeVariants } from '@/lib/motion';
import {
  ORBIT_CENTER,
  ORBIT_VIEWBOX_SIZE,
  type RescueOrbitModel,
} from '@/lib/rescueOrbit';
import type {
  OrbitParticipant,
  OrbitParticipantStatus,
} from '@/types/emergency';
import { cn } from '@/utils/cn';

export interface RescueOrbitProps {
  readonly model: RescueOrbitModel;
  readonly silentMode?: boolean;
}

const STATUS_DISPLAY: Record<
  OrbitParticipantStatus,
  {
    readonly label: string;
    readonly tone: 'success' | 'warning' | 'emergency' | 'info' | 'neutral';
    readonly strokeColor: string;
    readonly strokeDasharray?: string;
    readonly nodeClasses: string;
  }
> = {
  accepted: {
    label: 'Accepted • Active Responder',
    tone: 'success',
    strokeColor: '#16A37A',
    nodeClasses:
      'border-success-green bg-success-green/20 text-white shadow-safe-glow',
  },
  en_route: {
    label: 'En Route • Active Responder',
    tone: 'success',
    strokeColor: '#16A37A',
    nodeClasses:
      'border-success-green bg-success-green/25 text-white shadow-safe-glow',
  },
  arrived: {
    label: 'Arrived • Active Responder',
    tone: 'success',
    strokeColor: '#16A37A',
    nodeClasses:
      'border-success-green bg-success-green text-white shadow-safe-glow',
  },
  completed: {
    label: 'Completed Assistance',
    tone: 'success',
    strokeColor: 'rgba(22, 163, 122, 0.55)',
    nodeClasses: 'border-success-green/70 bg-success-green/35 text-white',
  },
  notified: {
    label: 'Notified (Unconfirmed)',
    tone: 'info',
    strokeColor: '#2563EB',
    strokeDasharray: '5 4',
    nodeClasses: 'border-info-blue/80 bg-navy-elevated text-white',
  },
  pending: {
    label: 'Sending Alert (Unconfirmed)',
    tone: 'neutral',
    strokeColor: '#8B9BB0',
    strokeDasharray: '3 4',
    nodeClasses: 'border-secondary/60 bg-navy-elevated text-secondary',
  },
  inactive: {
    label: 'Inactive / Passed',
    tone: 'neutral',
    strokeColor: '#24344D',
    strokeDasharray: '2 4',
    nodeClasses: 'border-navy-border bg-navy text-secondary opacity-70',
  },
  queued_offline: {
    label: 'Not Delivered (Offline)',
    tone: 'warning',
    strokeColor: '#D97706',
    strokeDasharray: '3 4',
    nodeClasses: 'border-warning-amber/70 bg-warning-amber/15 text-amber-200',
  },
  failed: {
    label: 'Delivery Failed',
    tone: 'emergency',
    strokeColor: '#F04444',
    strokeDasharray: '3 4',
    nodeClasses: 'border-emergency-red/70 bg-emergency-red/15 text-red-200',
  },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  const first = parts[0]?.[0] ?? '';
  const second = parts.length > 1 ? (parts[1]?.[0] ?? '') : '';
  return `${first}${second}`.toUpperCase();
}

export function RescueOrbit({ model, silentMode = false }: RescueOrbitProps) {
  const [selectedId, setSelectedId] = useState<string>('center');

  const selectedParticipant: OrbitParticipant | null =
    selectedId === 'center'
      ? null
      : (model.nodes.find((node) => node.participant.id === selectedId)
          ?.participant ?? null);

  const centerRingColor =
    model.center.confidence === 'high'
      ? '#16A37A'
      : model.center.confidence === 'medium' || model.center.isStale
        ? '#D97706'
        : '#F04444';

  return (
    <Card
      surface="dark"
      role="region"
      aria-label="Rescue Orbit Network Visualization"
      className="overflow-hidden text-white"
    >
      {/* Header & Realtime Status */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="h-5 w-5 text-emergency-red" aria-hidden="true" />
            <h2 className="text-lg font-semibold tracking-tight text-white">
              Rescue Orbit
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-secondary">
            Live assistance network centered on your emergency location
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="navy" className="border border-navy-border">
            Orbit {String(model.currentOrbit)}
          </Badge>

          {model.realtimeState === 'connected' ? (
            <Badge
              tone="success"
              className="transition-colors duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)]"
            >
              Realtime Live
            </Badge>
          ) : model.realtimeState === 'reconnecting' ? (
            <Badge
              tone="warning"
              className="transition-colors duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)]"
            >
              Reconnecting…
            </Badge>
          ) : (
            <Badge
              tone="warning"
              className="transition-colors duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)]"
              icon={<WifiOff className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Realtime Disconnected
            </Badge>
          )}
        </div>
      </div>

      {/* Screen-reader live summary */}
      <p className="sr-only" aria-live="polite">
        {model.summaryText}
      </p>

      {/* Realtime Disconnect Notice */}
      <AnimatedPresence>
        {model.realtimeState === 'disconnected' ? (
          <SlideIn>
            <div
              role="status"
              className="mt-3 flex items-center gap-2 rounded-[var(--radius-md)] border border-warning-amber/40 bg-warning-amber/10 px-3 py-2 text-xs text-amber-200"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Realtime connection lost. Displaying last known orbit state.
              </span>
            </div>
          </SlideIn>
        ) : null}
      </AnimatedPresence>

      {/* Main Responsive Layout: Orbit Canvas + Interactive Detail Panel */}
      <div className="mt-5 grid items-center gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        {/* Orbit Canvas */}
        <div className="relative mx-auto aspect-square w-full max-w-[360px] sm:max-w-[400px]">
          <svg
            viewBox={`0 0 ${String(ORBIT_VIEWBOX_SIZE)} ${String(ORBIT_VIEWBOX_SIZE)}`}
            className="h-full w-full select-none"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="saathi-orbit-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(240, 68, 68, 0.22)" />
                <stop offset="55%" stopColor="rgba(37, 99, 235, 0.08)" />
                <stop offset="100%" stopColor="rgba(16, 27, 45, 0)" />
              </radialGradient>
            </defs>

            {/* Controlled ambient depth glow */}
            <circle
              cx={ORBIT_CENTER}
              cy={ORBIT_CENTER}
              r={180}
              fill="url(#saathi-orbit-glow)"
            />

            {/* Subtle Precision Radar Crosshairs */}
            <line
              x1={24}
              y1={ORBIT_CENTER}
              x2={ORBIT_VIEWBOX_SIZE - 24}
              y2={ORBIT_CENTER}
              stroke="#1E2D45"
              strokeWidth="1"
            />
            <line
              x1={ORBIT_CENTER}
              y1={24}
              x2={ORBIT_CENTER}
              y2={ORBIT_VIEWBOX_SIZE - 24}
              stroke="#1E2D45"
              strokeWidth="1"
            />

            {/* Concentric Orbit Rings */}
            <circle
              cx={ORBIT_CENTER}
              cy={ORBIT_CENTER}
              r={168}
              fill="none"
              stroke="#24344D"
              strokeWidth="1.25"
              strokeDasharray="4 4"
            />
            <circle
              cx={ORBIT_CENTER}
              cy={ORBIT_CENTER}
              r={120}
              fill="none"
              stroke="#24344D"
              strokeWidth="1.25"
              strokeDasharray="4 4"
            />
            <circle
              cx={ORBIT_CENTER}
              cy={ORBIT_CENTER}
              r={72}
              fill="none"
              stroke={model.activeResponderCount > 0 ? '#16A37A' : '#334866'}
              strokeWidth="1.5"
              className="transition-colors duration-[var(--motion-duration-moderate)] ease-[var(--motion-ease-standard)]"
            />

            {/* Ring distance labels */}
            <text
              x={ORBIT_CENTER}
              y={ORBIT_CENTER - 76}
              textAnchor="middle"
              fill="#8B9BB0"
              fontSize="9.5"
              fontWeight="600"
            >
              Orbit 1 (250m)
            </text>
            <text
              x={ORBIT_CENTER}
              y={ORBIT_CENTER - 124}
              textAnchor="middle"
              fill="#8B9BB0"
              fontSize="9.5"
              fontWeight="600"
            >
              Orbit 2 (1km)
            </text>
            <text
              x={ORBIT_CENTER}
              y={ORBIT_CENTER - 172}
              textAnchor="middle"
              fill="#8B9BB0"
              fontSize="9.5"
              fontWeight="600"
            >
              Orbit 3 (2km)
            </text>

            {/* Visual Connection Lines from Emergency Center to Participants */}
            {model.nodes.map((node) => {
              const meta = STATUS_DISPLAY[node.participant.status];
              return (
                <line
                  key={`line-${node.participant.id}`}
                  x1={ORBIT_CENTER}
                  y1={ORBIT_CENTER}
                  x2={node.x}
                  y2={node.y}
                  stroke={meta.strokeColor}
                  strokeOpacity={
                    node.participant.isActiveResponder ? 0.95 : 0.72
                  }
                  strokeWidth={
                    node.participant.isActiveResponder ? '2.5' : '1.5'
                  }
                  strokeDasharray={meta.strokeDasharray}
                  className="transition-[stroke,stroke-opacity,stroke-width] duration-[var(--motion-duration-moderate)] ease-[var(--motion-ease-standard)]"
                />
              );
            })}

            {/* Center Location Confidence Pulse Ring */}
            <circle
              cx={ORBIT_CENTER}
              cy={ORBIT_CENTER}
              r={34}
              fill="none"
              stroke={centerRingColor}
              strokeWidth="2"
              strokeDasharray={
                model.center.confidence === 'unavailable' ||
                model.center.isStale
                  ? '4 3'
                  : undefined
              }
              className={cn(
                'transition-colors duration-[var(--motion-duration-moderate)] ease-[var(--motion-ease-standard)]',
                !silentMode && 'animate-saathi-orbit-ring'
              )}
            />
          </svg>

          {/* Interactive Central Emergency Location Node */}
          <button
            type="button"
            onClick={() => {
              setSelectedId('center');
            }}
            aria-pressed={selectedId === 'center'}
            aria-label={`Central Emergency Node: ${model.center.label}`}
            style={{ left: '50%', top: '50%' }}
            className={cn(
              'absolute flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-2 bg-emergency-red text-white shadow-sos-glow transition-transform duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)] hover:scale-105 active:scale-95 focus-visible:outline-white',
              selectedId === 'center'
                ? 'border-white ring-2 ring-white/40'
                : 'border-emergency-red-hover'
            )}
          >
            {model.center.confidence === 'unavailable' ? (
              <MapPinOff className="h-5 w-5" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            )}
            <span className="mt-0.5 text-[9px] font-bold tracking-wider uppercase">
              SOS
            </span>
          </button>

          {/* Interactive Participant Nodes */}
          <AnimatedPresence>
            {model.nodes.map((node) => {
              const { participant } = node;
              const meta = STATUS_DISPLAY[participant.status];
              const isSelected = selectedId === participant.id;

              return (
                <m.button
                  key={participant.id}
                  type="button"
                  variants={orbitNodeVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    setSelectedId(participant.id);
                  }}
                  aria-pressed={isSelected}
                  aria-label={`${participant.name}, ${participant.role === 'trusted_contact' ? 'Trusted Contact' : 'Nearby Helper'}, ${meta.label}`}
                  style={{
                    left: `${String(node.xPercent)}%`,
                    top: `${String(node.yPercent)}%`,
                  }}
                  className={cn(
                    'absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 text-xs font-bold transition-[left,top,background-color,border-color,box-shadow] duration-[var(--motion-duration-moderate)] ease-[var(--motion-ease-standard)] focus-visible:outline-white',
                    meta.nodeClasses,
                    isSelected &&
                      'ring-2 ring-white ring-offset-2 ring-offset-navy'
                  )}
                >
                  <span>{getInitials(participant.name)}</span>
                  {participant.isCompleted ? (
                    <span
                      aria-hidden="true"
                      className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-success-green text-white"
                    >
                      <Check className="h-3 w-3" />
                    </span>
                  ) : participant.isActiveResponder ? (
                    <span
                      aria-hidden="true"
                      className="absolute -right-1 -bottom-1 flex h-4 w-4 items-center justify-center rounded-full bg-success-green text-white"
                    >
                      <UserCheck className="h-2.5 w-2.5" />
                    </span>
                  ) : null}
                </m.button>
              );
            })}
          </AnimatedPresence>
        </div>

        {/* Interactive Details & Legend Panel */}
        <div className="space-y-4">
          {/* Status Counts */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-[var(--radius-md)] border border-navy-border bg-navy p-2.5">
              <p className="font-mono text-lg font-bold tabular-nums text-white">
                {String(model.totalCount)}
              </p>
              <p className="text-[11px] text-secondary">Connected</p>
            </div>
            <div className="rounded-[var(--radius-md)] border border-navy-border bg-navy p-2.5">
              <p className="font-mono text-lg font-bold tabular-nums text-success-green">
                {String(model.activeResponderCount)}
              </p>
              <p className="text-[11px] text-secondary">Active</p>
            </div>
            <div className="rounded-[var(--radius-md)] border border-navy-border bg-navy p-2.5">
              <p className="font-mono text-lg font-bold tabular-nums text-emerald-300">
                {String(model.completedCount)}
              </p>
              <p className="text-[11px] text-secondary">Completed</p>
            </div>
          </div>

          {/* Selected Node Detail Card */}
          <div
            aria-live="polite"
            className="rounded-[var(--radius-md)] border border-navy-border bg-navy p-4"
          >
            {selectedParticipant ? (
              <FadeIn key={selectedParticipant.id} className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-secondary">
                      {selectedParticipant.role === 'trusted_contact'
                        ? 'Trusted Contact (Inner Orbit)'
                        : `Nearby Helper (Orbit ${String(selectedParticipant.orbitTier)})`}
                    </p>
                    <h3 className="text-base font-semibold text-white">
                      {selectedParticipant.name}
                    </h3>
                  </div>
                  <Badge tone={STATUS_DISPLAY[selectedParticipant.status].tone}>
                    {STATUS_DISPLAY[selectedParticipant.status].label}
                  </Badge>
                </div>

                <div className="space-y-1 text-xs text-secondary">
                  {selectedParticipant.distanceMeters !== undefined ? (
                    <p>
                      Distance:{' '}
                      <span className="font-mono text-white">
                        {String(selectedParticipant.distanceMeters)}m
                      </span>
                    </p>
                  ) : null}
                  {selectedParticipant.etaSeconds !== undefined ? (
                    <p>
                      Estimated Arrival:{' '}
                      <span className="font-mono text-white">
                        ~
                        {String(
                          Math.max(
                            1,
                            Math.ceil(selectedParticipant.etaSeconds / 60)
                          )
                        )}{' '}
                        min
                      </span>
                    </p>
                  ) : null}
                  {selectedParticipant.phone ? (
                    <p>
                      Channel:{' '}
                      <span className="font-mono text-white">
                        {selectedParticipant.phone}
                      </span>
                    </p>
                  ) : null}
                  <p className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Updated{' '}
                      {formatRelativeTimestamp(selectedParticipant.updatedAt)}
                    </span>
                  </p>
                </div>

                {selectedParticipant.detail ? (
                  <p className="rounded-[var(--radius-sm)] bg-navy-elevated px-2.5 py-1.5 text-xs text-amber-200">
                    {selectedParticipant.detail}
                  </p>
                ) : null}
              </FadeIn>
            ) : (
              <FadeIn key="center" className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <LocateFixed
                      className="h-4 w-4 text-emergency-red"
                      aria-hidden="true"
                    />
                    <h3 className="text-sm font-semibold text-white">
                      {model.center.label}
                    </h3>
                  </div>
                  <Badge
                    tone={
                      model.center.confidence === 'high'
                        ? 'success'
                        : model.center.confidence === 'medium'
                          ? 'warning'
                          : 'emergency'
                    }
                  >
                    {model.center.confidence === 'unavailable'
                      ? 'No GPS'
                      : `±${String(model.center.accuracyMeters ?? 0)}m`}
                  </Badge>
                </div>
                {model.center.coordinatesText ? (
                  <p className="font-mono text-xs text-white/90">
                    {model.center.coordinatesText}
                  </p>
                ) : (
                  <p className="text-xs text-secondary">
                    GPS signal unavailable. Manual landmark or retry ready.
                  </p>
                )}
                {model.center.manualLandmark ? (
                  <p className="text-xs text-secondary">
                    Landmark: {model.center.manualLandmark}
                  </p>
                ) : null}
              </FadeIn>
            )}
          </div>

          {/* Zero-participant honest state OR accessible participant selector */}
          {model.totalCount === 0 ? (
            <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-navy-border bg-navy/60 px-3 py-2.5 text-xs text-secondary">
              <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                No connected participants in this session yet. Orbit awaits
                confirmed helpers or trusted contacts.
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5" aria-label="Orbit legend">
              <span className="inline-flex items-center gap-1 text-[11px] text-secondary">
                <CheckCircle2
                  className="h-3 w-3 text-success-green"
                  aria-hidden="true"
                />
                Confirmed Responder / Completed
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-secondary">
                • Dashed: Unconfirmed / Offline
              </span>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
