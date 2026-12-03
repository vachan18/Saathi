import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useEmergency } from '@/app/EmergencyContext';
import {
  AnimatedPresence,
  FadeIn,
  SlideIn,
} from '@/components/motion/MotionPrimitives';
import { LocationStatusCard } from '@/components/emergency/LocationStatusCard';
import { NetworkFailureBanner } from '@/components/emergency/NetworkFailureBanner';
import { RescueOrbit } from '@/components/emergency/RescueOrbit';
import { SilentRescuePanel } from '@/components/emergency/SilentRescuePanel';
import { RescueRelayRoom } from '@/components/relay/RescueRelayRoom';
import { EmptyState } from '@/components/feedback/StateViews';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SelectField } from '@/components/ui/FormField';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { EMERGENCY_TYPE_LABELS, getLocalizedStrings } from '@/lib/i18n';
import { buildRescueOrbitModel } from '@/lib/rescueOrbit';
import { APP_ROUTES } from '@/lib/routes';
import { isValidEmergencyType } from '@/lib/validation';
import type {
  ContactNotificationStatus,
  EmergencyType,
} from '@/types/emergency';

const EMERGENCY_TYPE_OPTIONS = (
  Object.keys(EMERGENCY_TYPE_LABELS) as EmergencyType[]
).map((key) => ({
  value: key,
  label: EMERGENCY_TYPE_LABELS[key].label,
}));

const DELIVERY_STATUS_META: Record<
  ContactNotificationStatus,
  {
    readonly label: string;
    readonly tone: 'success' | 'warning' | 'emergency' | 'neutral';
  }
> = {
  notified: { label: 'Notified', tone: 'success' },
  sending: { label: 'Sending…', tone: 'info' as 'neutral' },
  queued_offline: { label: 'Not Delivered (Offline)', tone: 'warning' },
  failed: { label: 'Delivery Failed', tone: 'emergency' },
};

export function EmergencyDashboardPage() {
  useDocumentTitle('Emergency Command Center');
  const navigate = useNavigate();
  const {
    onboarding,
    contacts,
    locationState,
    isOnline,
    realtimeState,
    activeIncident,
    setEmergencyType,
    refreshLocation,
    setManualLandmark,
    retryContactNotifications,
    appendSilentRescueNote,
    markSafe,
    triggerSos,
  } = useEmergency();

  const [elapsedSec, setElapsedSec] = useState(0);
  const [holdProgress, setHoldProgress] = useState(0);
  const holdIntervalRef = useRef<number | null>(null);
  const strings = getLocalizedStrings(onboarding.language);

  useEffect(() => {
    if (!activeIncident) {
      return;
    }
    const updateElapsed = () => {
      setElapsedSec(
        Math.max(
          0,
          Math.floor((Date.now() - activeIncident.triggeredAt) / 1000)
        )
      );
    };
    updateElapsed();
    const timer = window.setInterval(updateElapsed, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, [activeIncident]);

  const stopHold = () => {
    if (holdIntervalRef.current !== null) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    setHoldProgress(0);
  };

  const startHoldSafe = () => {
    if (holdIntervalRef.current !== null) {
      return;
    }
    const startedAt = Date.now();
    holdIntervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const pct = Math.min(100, Math.round((elapsed / 2000) * 100));
      setHoldProgress(pct);
      if (elapsed >= 2000) {
        stopHold();
        markSafe();
        void navigate(APP_ROUTES.hub);
      }
    }, 50);
  };

  useEffect(() => stopHold, []);

  if (activeIncident?.status !== 'active') {
    return (
      <div className="min-h-dvh bg-navy px-4 py-12 text-white">
        <div className="mx-auto max-w-lg">
          <EmptyState
            title="No Active Emergency Session"
            description="Your system is currently in normal operating state. Return to the Readiness Hub to trigger SOS if needed."
            icon={<ShieldCheck className="h-6 w-6" aria-hidden="true" />}
            action={
              <Link
                to={APP_ROUTES.hub}
                className="inline-flex min-h-11 items-center rounded-[var(--radius-md)] bg-navy px-4 py-2 text-sm font-semibold text-white"
              >
                Go to Readiness Hub
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const effectiveLocationState = {
    ...locationState,
    snapshot: activeIncident.location ?? locationState.snapshot,
    manualLandmark:
      activeIncident.manualLandmark ?? locationState.manualLandmark,
  };

  const orbitModel = buildRescueOrbitModel(
    activeIncident,
    effectiveLocationState,
    realtimeState
  );

  const formattedElapsed = `${String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:${String(elapsedSec % 60).padStart(2, '0')}`;

  return (
    <div className="min-h-dvh bg-navy text-white">
      {/* Top Command Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-navy-border bg-navy/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to={APP_ROUTES.hub}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-[10px] border border-navy-border bg-navy-elevated px-3 py-1.5 text-xs font-medium text-secondary transition-colors hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Readiness Hub</span>
            </Link>

            <div className="flex items-center gap-2">
              <Badge
                tone="emergency"
                icon={
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                }
              >
                Active Emergency
              </Badge>
              <Badge tone="navy" className="border border-navy-border">
                Orbit {String(activeIncident.currentOrbit)}
              </Badge>
              {activeIncident.bystanderMode ? (
                <Badge tone="info" className="hidden md:inline-flex">
                  Bystander Mode
                </Badge>
              ) : null}
              {activeIncident.silentMode ? (
                <Badge tone="neutral" className="hidden md:inline-flex">
                  Silent Rescue
                </Badge>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Badge
              tone={isOnline ? 'success' : 'warning'}
              icon={
                isOnline ? (
                  <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                )
              }
            >
              {isOnline ? 'Online' : 'Offline'}
            </Badge>

            <span
              aria-label={`Session elapsed time ${formattedElapsed}`}
              className="rounded-[10px] border border-navy-border bg-navy-elevated px-2.5 py-1 font-mono text-sm font-semibold tabular-nums text-white"
            >
              {formattedElapsed}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Network Failure Warning & Alternatives */}
        <AnimatedPresence>
          {!isOnline ? (
            <SlideIn>
              <NetworkFailureBanner
                emergencyType={activeIncident.emergencyType}
                bystanderMode={activeIncident.bystanderMode}
                location={effectiveLocationState.snapshot}
                manualLandmark={effectiveLocationState.manualLandmark}
                contacts={contacts}
                surface="dark"
              />
            </SlideIn>
          ) : null}
        </AnimatedPresence>

        {/* Prominent Incident Command Header */}
        <FadeIn>
          <section
            aria-label="Incident command header"
            className="rounded-[20px] border border-navy-border bg-navy-elevated p-5 shadow-[var(--shadow-elevated)] sm:p-6"
          >
            <div className="grid gap-5 lg:grid-cols-12 lg:items-center">
              <div className="space-y-2 lg:col-span-6">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-[8px] border border-navy-border bg-navy px-2.5 py-1 font-mono text-xs text-secondary">
                    Incident ID: {activeIncident.id}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Duplicate SOS locked
                  </span>
                </div>

                <h1 className="text-2xl font-bold tracking-[-0.025em] text-white sm:text-3xl">
                  {EMERGENCY_TYPE_LABELS[activeIncident.emergencyType].label}{' '}
                  Emergency
                </h1>

                <p className="max-w-2xl text-sm text-secondary">
                  {activeIncident.bystanderMode
                    ? 'Reported in Bystander Mode on behalf of someone in distress.'
                    : 'Emergency coordination active. Stay visible or stay on the line if safe.'}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:col-span-6 lg:flex lg:flex-wrap lg:items-end lg:justify-end">
                <div className="min-w-[180px] flex-1 lg:max-w-[220px]">
                  <SelectField
                    label="Update Emergency Type"
                    surface="dark"
                    options={EMERGENCY_TYPE_OPTIONS}
                    value={activeIncident.emergencyType}
                    onChange={(event) => {
                      const nextValue = event.target.value;
                      if (isValidEmergencyType(nextValue)) {
                        setEmergencyType(nextValue);
                      }
                    }}
                  />
                </div>

                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => {
                    triggerSos();
                  }}
                >
                  Session Lock Active
                </Button>

                <a
                  href="tel:112"
                  className="inline-flex min-h-14 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-emergency-red px-6 py-3 text-base font-bold text-white shadow-sos-glow transition-colors hover:bg-emergency-red-hover"
                >
                  <PhoneCall className="h-5 w-5" aria-hidden="true" />
                  <span>Call 112</span>
                </a>
              </div>
            </div>
          </section>
        </FadeIn>

        {/* Balanced 12-Column Command Center Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* PRIMARY AREA (7 cols on desktop): Rescue Orbit + Unified Command Workspace */}
          <div className="space-y-6 lg:col-span-7">
            {/* Rescue Orbit Signature Visualization */}
            <RescueOrbit
              model={orbitModel}
              silentMode={activeIncident.silentMode}
            />

            {/* Secondary Workspace: Location + Trusted Contact Delivery in one structured panel */}
            <section
              aria-label="Location and trusted contact delivery"
              className="grid gap-6 md:grid-cols-2"
            >
              <LocationStatusCard
                locationState={effectiveLocationState}
                onRefreshLocation={() => {
                  void refreshLocation();
                }}
                onManualLandmarkChange={setManualLandmark}
                surface="dark"
              />

              {/* Trusted Contact Delivery Status */}
              <div className="rounded-[var(--radius-lg)] border border-navy-border bg-navy-elevated p-6 text-white shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users
                      className="h-5 w-5 text-success-green"
                      aria-hidden="true"
                    />
                    <h2 className="text-base font-semibold">
                      Trusted Contact Status
                    </h2>
                  </div>

                  {isOnline &&
                  activeIncident.contactDeliveries.some(
                    (record) => record.status !== 'notified'
                  ) ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        void retryContactNotifications();
                      }}
                      leftIcon={
                        <RefreshCw className="h-4 w-4" aria-hidden="true" />
                      }
                    >
                      Retry Delivery
                    </Button>
                  ) : null}
                </div>

                {activeIncident.contactDeliveries.length === 0 ? (
                  <p className="mt-3 text-sm text-secondary">
                    No Trusted Contacts configured. Use 112 or add contacts from
                    the Readiness Hub when safe.
                  </p>
                ) : (
                  <ul
                    aria-live="polite"
                    className="mt-4 divide-y divide-navy-border"
                  >
                    {activeIncident.contactDeliveries.map((delivery) => {
                      const meta = DELIVERY_STATUS_META[delivery.status];
                      return (
                        <li
                          key={delivery.contactId}
                          className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                        >
                          <div>
                            <p className="font-semibold text-white">
                              {delivery.contactName}
                            </p>
                            <p className="font-mono text-xs text-secondary">
                              {delivery.contactPhone}
                            </p>
                            {delivery.errorReason ? (
                              <p className="animate-saathi-fade-up mt-1 flex items-center gap-1 text-xs text-amber-200">
                                <AlertTriangle
                                  className="h-3.5 w-3.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{delivery.errorReason}</span>
                              </p>
                            ) : null}
                          </div>
                          <Badge
                            tone={meta.tone}
                            className="transition-colors duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)]"
                          >
                            {meta.label}
                          </Badge>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </section>

            {/* Silent Rescue + Emergency Timeline */}
            <div className="grid gap-6 md:grid-cols-2">
              <SilentRescuePanel
                silentMode={activeIncident.silentMode}
                onSendNote={appendSilentRescueNote}
              />

              {/* Rescue Timeline */}
              <div className="rounded-[var(--radius-lg)] border border-navy-border bg-navy-elevated p-6 text-white shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Clock
                      className="h-5 w-5 text-info-blue"
                      aria-hidden="true"
                    />
                    <h2 className="text-base font-semibold">Rescue Timeline</h2>
                  </div>
                  <span className="font-mono text-xs text-secondary">
                    {String(activeIncident.timeline.length)} events
                  </span>
                </div>

                <ol
                  aria-label="Rescue timeline"
                  aria-live="polite"
                  className="mt-4 max-h-72 space-y-2.5 overflow-y-auto pr-1"
                >
                  {activeIncident.timeline.map((event) => (
                    <li
                      key={event.id}
                      className="animate-saathi-fade-up flex items-start justify-between gap-3 rounded-[12px] border border-navy-border bg-navy p-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-white">{event.label}</p>
                        {event.detail ? (
                          <p className="mt-0.5 text-xs text-secondary">
                            {event.detail}
                          </p>
                        ) : null}
                      </div>
                      <span className="shrink-0 font-mono text-xs tabular-nums text-secondary">
                        {new Date(event.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>

          {/* SECONDARY AREA (5 cols on desktop): Rescue Relay + Safety Resolution */}
          <div className="space-y-6 lg:col-span-5">
            <RescueRelayRoom
              incidentId={activeIncident.id}
              contacts={contacts}
            />

            {/* Safe Resolution Control (Clearly separated from emergency actions) */}
            <section
              aria-label="Safe resolution"
              className="space-y-3 rounded-[20px] border border-success-green/40 bg-navy-elevated p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-white">
                  End emergency session
                </h2>
                <span className="text-xs text-secondary">Hold 2s required</span>
              </div>

              <p className="text-xs leading-relaxed text-secondary">
                To prevent accidental dismissal during an emergency, press and
                hold for 2 seconds to confirm you are safe.
              </p>

              <button
                type="button"
                onPointerDown={startHoldSafe}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
                onKeyDown={(event) => {
                  if (event.key === ' ' || event.key === 'Enter') {
                    startHoldSafe();
                  }
                }}
                onKeyUp={stopHold}
                className="relative flex min-h-14 w-full items-center justify-center gap-2 overflow-hidden rounded-[var(--radius-md)] bg-success-green px-6 py-3 text-base font-bold text-white shadow-safe-glow transition-[transform,background-color] duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)] hover:bg-success-green-dark active:scale-[0.99]"
              >
                <span
                  aria-hidden="true"
                  style={{
                    transform: `scaleX(${String(holdProgress / 100)})`,
                  }}
                  className="absolute inset-0 origin-left bg-white/25 transition-transform duration-[var(--motion-duration-instant)] ease-[var(--motion-ease-standard)]"
                />
                <CheckCircle2 className="relative h-5 w-5" aria-hidden="true" />
                <span className="relative">
                  {holdProgress > 0
                    ? `Hold… ${String(holdProgress)}%`
                    : strings.safeConfirmLabel}
                </span>
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    markSafe();
                    void navigate(APP_ROUTES.hub);
                  }}
                  className="text-xs font-medium text-secondary underline underline-offset-4 hover:text-white"
                >
                  Confirm I Am Safe Now (Accessible Fallback)
                </button>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
