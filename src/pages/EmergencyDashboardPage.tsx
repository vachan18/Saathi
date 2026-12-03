import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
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
import { LocationStatusCard } from '@/components/emergency/LocationStatusCard';
import { NetworkFailureBanner } from '@/components/emergency/NetworkFailureBanner';
import { RescueOrbit } from '@/components/emergency/RescueOrbit';
import { SilentRescuePanel } from '@/components/emergency/SilentRescuePanel';
import { RescueRelayRoom } from '@/components/relay/RescueRelayRoom';
import { EmptyState } from '@/components/feedback/StateViews';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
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
  useDocumentTitle('Emergency Dashboard');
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

  return (
    <div className="min-h-dvh bg-navy px-4 py-6 text-white sm:px-6">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Top Zero-Think Status Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-navy-border pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              tone="emergency"
              icon={<ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Active Emergency
            </Badge>
            <Badge tone="navy" className="border border-navy-border">
              Orbit {String(activeIncident.currentOrbit)}
            </Badge>
            {activeIncident.bystanderMode ? (
              <Badge tone="info">Bystander Mode</Badge>
            ) : null}
            {activeIncident.silentMode ? (
              <Badge tone="neutral">Silent Rescue</Badge>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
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
            <span className="font-mono text-sm font-semibold tabular-nums text-secondary">
              {String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:
              {String(elapsedSec % 60).padStart(2, '0')}
            </span>
          </div>
        </header>

        {/* Network Failure Warning & Alternatives */}
        {!isOnline ? (
          <NetworkFailureBanner
            emergencyType={activeIncident.emergencyType}
            bystanderMode={activeIncident.bystanderMode}
            location={effectiveLocationState.snapshot}
            manualLandmark={effectiveLocationState.manualLandmark}
            contacts={contacts}
            surface="dark"
          />
        ) : null}

        {/* 2-Column Desktop Command Center */}
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start">
          <div className="space-y-6">
            {/* Active Incident Details */}
            <Card surface="dark" className="text-white">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-xs text-secondary">
                    Incident ID: {activeIncident.id}
                  </p>
                  <h1 className="mt-1 text-2xl font-bold tracking-tight">
                    {EMERGENCY_TYPE_LABELS[activeIncident.emergencyType].label}{' '}
                    Emergency
                  </h1>
                  <p className="mt-1 text-sm text-secondary">
                    {activeIncident.bystanderMode
                      ? 'Reported in Bystander Mode on behalf of someone in distress.'
                      : 'Emergency coordination active. Stay visible or stay on the line if safe.'}
                  </p>
                </div>

                <a
                  href="tel:112"
                  className="inline-flex min-h-14 items-center gap-2 rounded-[var(--radius-md)] bg-emergency-red px-5 py-3 text-base font-bold text-white shadow-sos-glow hover:bg-emergency-red-hover"
                >
                  <PhoneCall className="h-5 w-5" aria-hidden="true" />
                  <span>Call 112</span>
                </a>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <SelectField
                  label="Update Emergency Type"
                  options={EMERGENCY_TYPE_OPTIONS}
                  value={activeIncident.emergencyType}
                  onChange={(event) => {
                    const nextValue = event.target.value;
                    if (isValidEmergencyType(nextValue)) {
                      setEmergencyType(nextValue);
                    }
                  }}
                  className="border-navy-border bg-navy text-white"
                />
                <div className="flex items-end">
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => {
                      // Verify duplicate session prevention if triggered again
                      triggerSos();
                    }}
                  >
                    Session Lock Active
                  </Button>
                </div>
              </div>
            </Card>

            {/* Rescue Orbit Signature Visualization */}
            <RescueOrbit
              model={orbitModel}
              silentMode={activeIncident.silentMode}
            />
          </div>

          <div className="space-y-6">
            {/* Rescue Relay Shared Coordination Room */}
            <RescueRelayRoom
              incidentId={activeIncident.id}
              contacts={contacts}
            />

            {/* Silent Rescue Text Communication */}
            <SilentRescuePanel
              silentMode={activeIncident.silentMode}
              onSendNote={appendSilentRescueNote}
            />

            {/* Location Information */}
            <LocationStatusCard
              locationState={effectiveLocationState}
              onRefreshLocation={() => {
                void refreshLocation();
              }}
              onManualLandmarkChange={setManualLandmark}
              surface="dark"
            />

            {/* Trusted Contact Delivery Status */}
            <Card surface="dark" className="text-white">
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
                <ul className="mt-4 divide-y divide-navy-border">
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
                            <p className="mt-1 flex items-center gap-1 text-xs text-amber-200">
                              <AlertTriangle
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span>{delivery.errorReason}</span>
                            </p>
                          ) : null}
                        </div>
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            {/* Rescue Timeline Foundation */}
            <Card surface="dark" className="text-white">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-info-blue" aria-hidden="true" />
                <h2 className="text-base font-semibold">Rescue Timeline</h2>
              </div>

              <ol
                aria-label="Rescue timeline"
                aria-live="polite"
                className="mt-4 space-y-3"
              >
                {activeIncident.timeline.map((event) => (
                  <li
                    key={event.id}
                    className="flex items-start justify-between gap-3 rounded-[var(--radius-md)] border border-navy-border bg-navy p-3 text-sm"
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
            </Card>

            {/* Safe Resolution Control (Hold 2s or explicit accessible confirm) */}
            <Card surface="dark" className="space-y-3 border-success-green/40">
              <p className="text-center text-xs text-secondary">
                To prevent accidental dismissal during an emergency, hold for 2
                seconds to confirm you are safe.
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
                className="relative flex min-h-14 w-full items-center justify-center gap-2 overflow-hidden rounded-[var(--radius-md)] bg-success-green px-6 py-3 text-base font-bold text-white shadow-safe-glow hover:bg-success-green-dark"
              >
                <span
                  aria-hidden="true"
                  style={{ width: `${String(holdProgress)}%` }}
                  className="absolute inset-y-0 left-0 bg-white/25 transition-all duration-75"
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
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
