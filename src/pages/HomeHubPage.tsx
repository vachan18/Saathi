import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileHeart,
  PlayCircle,
  ShieldAlert,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useEmergency } from '@/app/EmergencyContext';
import { AccessibilityControlsCard } from '@/components/emergency/AccessibilityControlsCard';
import { EmergencyHistoryCard } from '@/components/emergency/EmergencyHistoryCard';
import { LocationStatusCard } from '@/components/emergency/LocationStatusCard';
import { NetworkFailureBanner } from '@/components/emergency/NetworkFailureBanner';
import { SosCountdownOverlay } from '@/components/emergency/SosCountdownOverlay';
import { VoiceGuardCard } from '@/components/emergency/VoiceGuardCard';
import {
  AnimatedPresence,
  FadeIn,
  SlideIn,
  StaggerContainer,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SelectField, SwitchField } from '@/components/ui/FormField';
import { ToastBanner } from '@/components/ui/Toast';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { EMERGENCY_TYPE_LABELS, getLocalizedStrings } from '@/lib/i18n';
import { APP_ROUTES } from '@/lib/routes';
import { isValidEmergencyType } from '@/lib/validation';
import type { EmergencyType } from '@/types/emergency';
import { cn } from '@/utils/cn';

const EMERGENCY_TYPE_OPTIONS = (
  Object.keys(EMERGENCY_TYPE_LABELS) as EmergencyType[]
).map((key) => ({
  value: key,
  label: `${EMERGENCY_TYPE_LABELS[key].label} (${EMERGENCY_TYPE_LABELS[key].description})`,
}));

export function HomeHubPage() {
  useDocumentTitle('Readiness Hub');
  const navigate = useNavigate();
  const {
    onboarding,
    contacts,
    locationState,
    isOnline,
    emergencyType,
    bystanderMode,
    silentMode,
    activeIncident,
    lastResolvedIncident,
    duplicateSosNotice,
    accessibility,
    history,
    voiceProvider,
    setLanguage,
    setEmergencyType,
    setBystanderMode,
    setSilentMode,
    setAccessibility,
    refreshLocation,
    setManualLandmark,
    triggerSos,
    confirmSendNow,
    cancelSosCountdown,
    clearResolvedIncident,
    dismissDuplicateNotice,
  } = useEmergency();

  const strings = getLocalizedStrings(onboarding.language);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const sosState =
    activeIncident?.status === 'active'
      ? 'active'
      : activeIncident?.status === 'countdown'
        ? 'countdown'
        : 'idle';
  const shouldPulse =
    !silentMode && !accessibility.reducedMotion && sosState === 'idle';

  // When an SOS locks into 'active', navigate directly to the Emergency Dashboard
  useEffect(() => {
    if (activeIncident?.status === 'active') {
      void navigate(APP_ROUTES.emergency);
    }
  }, [activeIncident?.status, navigate]);

  const handleSosTrigger = () => {
    triggerSos({ immediate: false });
  };

  return (
    <div className="space-y-8">
      {/* Header & Operating State */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-[-0.025em] text-navy">
            Readiness Hub
          </h1>
          <p className="mt-1 text-sm text-secondary-accessible">
            {strings.tagline}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge
            tone={activeIncident ? 'emergency' : 'success'}
            icon={
              activeIncident ? (
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              )
            }
          >
            {activeIncident
              ? 'Emergency Session Active'
              : strings.normalStateBadge}
          </Badge>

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
            {isOnline ? 'Online' : 'Offline Mode'}
          </Badge>
        </div>
      </div>

      {/* Resolved confirmation banner */}
      <AnimatedPresence>
        {lastResolvedIncident ? (
          <SlideIn>
            <Card
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 border-success-green/40 bg-success-green-tint/60"
            >
              <div>
                <p className="text-sm font-semibold text-success-green-dark">
                  Session {lastResolvedIncident.id} marked safe.
                </p>
                <p className="text-xs text-secondary-accessible">
                  App has returned to normal operating state.
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={clearResolvedIncident}
              >
                Dismiss
              </Button>
            </Card>
          </SlideIn>
        ) : null}
      </AnimatedPresence>

      {/* Duplicate SOS prevention notice */}
      <AnimatedPresence>
        {duplicateSosNotice ? (
          <SlideIn>
            <Card
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 border-warning-amber/40 bg-warning-amber-tint"
            >
              <div className="flex items-center gap-2 text-sm font-medium text-navy">
                <AlertTriangle
                  className="h-5 w-5 shrink-0 text-warning-amber"
                  aria-hidden="true"
                />
                <span>{duplicateSosNotice}</span>
              </div>
              <div className="flex items-center gap-2">
                {activeIncident?.status === 'active' ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      void navigate(APP_ROUTES.emergency);
                    }}
                  >
                    Open Emergency Dashboard
                  </Button>
                ) : null}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={dismissDuplicateNotice}
                >
                  Dismiss
                </Button>
              </div>
            </Card>
          </SlideIn>
        ) : null}
      </AnimatedPresence>

      {/* Offline alert on Home Dashboard */}
      <AnimatedPresence>
        {!isOnline ? (
          <FadeIn>
            <NetworkFailureBanner
              emergencyType={emergencyType}
              bystanderMode={bystanderMode}
              location={locationState.snapshot}
              manualLandmark={locationState.manualLandmark}
              contacts={contacts}
            />
          </FadeIn>
        ) : null}
      </AnimatedPresence>

      {/* Prominent SOS Trigger Card */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-start">
        <div className="space-y-6">
          <Card
            surface="dark"
            className="relative overflow-hidden text-center shadow-[var(--shadow-elevated)]"
          >
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="text-xs font-medium text-secondary">
                One-action emergency trigger
              </span>
              {bystanderMode ? (
                <Badge tone="info">Bystander Mode Active</Badge>
              ) : null}
            </div>

            <div
              className={cn(
                'relative mx-auto my-7 flex h-48 w-48 items-center justify-center rounded-full border bg-navy/60 transition-colors duration-[var(--motion-duration-normal)] ease-[var(--motion-ease-standard)]',
                sosState === 'idle'
                  ? 'border-white/10'
                  : 'border-emergency-red/40'
              )}
            >
              <div
                className={cn(
                  'flex h-40 w-40 items-center justify-center rounded-full border transition-colors duration-[var(--motion-duration-normal)] ease-[var(--motion-ease-standard)]',
                  sosState === 'idle'
                    ? 'border-emergency-red/30 bg-emergency-red/12'
                    : 'border-emergency-red/60 bg-emergency-red/20'
                )}
              >
                <button
                  type="button"
                  onClick={handleSosTrigger}
                  aria-label={strings.sosButtonLabel}
                  data-sos-state={sosState}
                  className={cn(
                    'flex h-32 w-32 flex-col items-center justify-center rounded-full bg-emergency-red px-2 text-white shadow-sos-glow transition-[transform,background-color,box-shadow] duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)] hover:scale-105 hover:bg-emergency-red-hover active:scale-95 focus-visible:outline-white',
                    shouldPulse && 'animate-saathi-pulse'
                  )}
                >
                  <ShieldAlert className="h-9 w-9" aria-hidden="true" />
                  <span className="mt-1.5 text-sm font-bold tracking-wide">
                    {strings.sosButtonLabel}
                  </span>
                </button>
              </div>
            </div>

            <p className="mx-auto max-w-md text-sm leading-relaxed text-white/80">
              Starts a 3-second cancelable countdown so you can recover from
              accidental taps, or tap Send Now for immediate dispatch.
            </p>

            <div className="mx-auto mt-5 max-w-md text-left">
              <SelectField
                label="Emergency Type"
                surface="dark"
                options={EMERGENCY_TYPE_OPTIONS}
                value={emergencyType}
                onChange={(event) => {
                  const nextValue = event.target.value;
                  if (isValidEmergencyType(nextValue)) {
                    setEmergencyType(nextValue);
                  }
                }}
              />
            </div>
          </Card>

          {/* Mode Toggles */}
          <div className="grid gap-4 md:grid-cols-2">
            <SwitchField
              label={strings.bystanderLabel}
              description="Enable when you are helping someone else in distress (e.g. road accident or collapsed person)."
              checked={bystanderMode}
              onCheckedChange={setBystanderMode}
            />
            <SwitchField
              label="Silent Rescue Mode"
              description="Suppresses audible alerts and uses a low-profile emergency state."
              checked={silentMode}
              onCheckedChange={setSilentMode}
            />
          </div>

          {/* Location Capture Card */}
          <FadeIn>
            <LocationStatusCard
              locationState={locationState}
              onRefreshLocation={() => {
                void refreshLocation();
                setToastMessage('Refreshing GPS location…');
              }}
              onManualLandmarkChange={setManualLandmark}
            />
          </FadeIn>
        </div>

        <StaggerContainer className="space-y-6">
          {/* Voice-First Assistant (with Text Alternatives) */}
          <StaggerItem>
            <VoiceGuardCard
              language={onboarding.language}
              silentMode={silentMode}
              voiceProvider={voiceProvider}
              onChangeLanguage={setLanguage}
              onVoiceSosTrigger={(type) => {
                setEmergencyType(type);
                triggerSos({ immediate: false });
              }}
            />
          </StaggerItem>

          {/* Accessibility Preferences */}
          <StaggerItem>
            <AccessibilityControlsCard
              preferences={accessibility}
              onChange={setAccessibility}
            />
          </StaggerItem>

          {/* Emergency History */}
          <StaggerItem>
            <EmergencyHistoryCard history={history} />
          </StaggerItem>
        </StaggerContainer>
      </div>

      {/* Trusted Contacts & Quick Shortcuts */}
      <section aria-label="Trusted contacts and readiness shortcuts">
        <StaggerContainer className="grid gap-4 sm:grid-cols-3">
          <StaggerItem>
            <Card
              padding="compact"
              className="flex h-full flex-col justify-between gap-4 transition-[border-color,box-shadow] duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)] hover:border-navy/25 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Users
                    className="h-5 w-5 text-success-green"
                    aria-hidden="true"
                  />
                  <Badge tone={contacts.length > 0 ? 'success' : 'warning'}>
                    {String(contacts.length)}{' '}
                    {contacts.length === 1 ? 'Contact' : 'Contacts'}
                  </Badge>
                </div>
                <h2 className="mt-2 text-base font-semibold text-navy">
                  Trusted Circle
                </h2>
                <p className="mt-1 text-sm text-secondary-accessible">
                  {contacts.length === 0
                    ? 'No trusted contacts yet. Add contacts so your circle is alerted.'
                    : `Primary: ${contacts[0]?.name ?? ''} (${contacts[0]?.phone ?? ''})`}
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                fullWidth
                onClick={() => {
                  void navigate(APP_ROUTES.contacts);
                }}
              >
                Manage Circle
              </Button>
            </Card>
          </StaggerItem>

          <StaggerItem>
            <Card
              padding="compact"
              className="flex h-full flex-col justify-between gap-4 transition-[border-color,box-shadow] duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)] hover:border-navy/25 hover:shadow-md"
            >
              <div>
                <FileHeart
                  className="h-5 w-5 text-emergency-red"
                  aria-hidden="true"
                />
                <h2 className="mt-2 text-base font-semibold text-navy">
                  Emergency Passport
                </h2>
                <p className="mt-1 text-sm text-secondary-accessible">
                  Medical summary, blood group, and allergies.
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                fullWidth
                onClick={() => {
                  void navigate(APP_ROUTES.passport);
                }}
              >
                Open Passport
              </Button>
            </Card>
          </StaggerItem>

          <StaggerItem>
            <Card
              padding="compact"
              className="flex h-full flex-col justify-between gap-4 transition-[border-color,box-shadow] duration-[var(--motion-duration-fast)] ease-[var(--motion-ease-standard)] hover:border-navy/25 hover:shadow-md"
            >
              <div>
                <PlayCircle
                  className="h-5 w-5 text-info-blue"
                  aria-hidden="true"
                />
                <h2 className="mt-2 text-base font-semibold text-navy">
                  Rescue Simulator
                </h2>
                <p className="mt-1 text-sm text-secondary-accessible">
                  Rehearse Victim, Family, and Helper perspectives safely.
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                fullWidth
                onClick={() => {
                  void navigate(APP_ROUTES.simulator);
                }}
              >
                Launch Simulator
              </Button>
            </Card>
          </StaggerItem>
        </StaggerContainer>
      </section>

      {/* SOS Countdown Overlay */}
      {activeIncident?.status === 'countdown' ? (
        <SosCountdownOverlay
          incident={activeIncident}
          language={onboarding.language}
          onCancel={() => {
            cancelSosCountdown();
            setToastMessage('SOS cancelled. No alerts were sent.');
          }}
          onSendNow={confirmSendNow}
          onChangeEmergencyType={setEmergencyType}
        />
      ) : null}

      <ToastBanner
        message={toastMessage}
        tone="info"
        onDismiss={() => {
          setToastMessage(null);
        }}
      />
    </div>
  );
}
