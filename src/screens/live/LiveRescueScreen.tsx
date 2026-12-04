import { AnimatePresence, m } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BellOff,
  Check,
  MessageSquareText,
  Phone,
  IdentificationCard,
  MapPin,
  SpeakerHigh,
  Wind,
  WifiOff,
  X,
} from '@/ui/icons';
import { Navigate, useNavigate } from 'react-router-dom';
import { useEmergency } from '@/app/useEmergency';
import { SaathiMark } from '@/brand/SaathiLogo';
import {
  MapView,
  type MapMarker,
  type MapRoute,
} from '@/components/map/MapView';
import { useRescueRuntime } from '@/features/rescue/rescueRuntimeContext';
import {
  responderStatusLabel,
  type ResponderLive,
} from '@/features/rescue/rescueNetwork';
import { buildSosSms, smsHref } from '@/features/rescue/sms';
import { useNetworkStatus, useNow } from '@/hooks/useDeviceStatus';
import { translate } from '@/lib/copy';
import { DEMO_ORIGIN } from '@/lib/geo/bengaluru';
import { formatDistance, formatEta } from '@/lib/geo/geoMath';
import { usePrefs } from '@/lib/prefs';
import { formatClock, KIND_STYLE } from '@/features/rescue/display';
import { useGuide } from '@/features/voice/useGuide';
import { playCue } from '@/lib/sound';
import { RollingText } from '@/ui/RollingText';
import { recommendCare } from '@/lib/geo/specialty';
import { CareCard } from '@/screens/live/CareCard';
import { setShowLocation } from '@/features/safety/showLocationStore';
import { markFalseAlarm, wasFalseAlarm } from '@/features/safety/resolution';
import { describeLocation, speakText } from '@/features/safety/speakLocation';
import {
  HandoverSheet,
  HelpCode,
  ResponderHero,
  SafetyTiles,
  SearchingCard,
} from '@/screens/live/rescueParts';
import { helpCodeFor } from '@/features/safety/helpCode';
import { VoiceCaption } from '@/ui/VoiceCaption';
import { useDarkStatusBar } from '@/shell/statusTone';
import type { EmergencyType, IncidentSession } from '@/types/emergency';
import { HoldButton, Pressable } from '@/ui/primitives';
import { haptic, softSpring } from '@/ui/motion';
import { cn } from '@/utils/cn';

export function LiveRescueScreen() {
  const { activeIncident, lastResolvedIncident } = useEmergency();
  useDarkStatusBar(true);
  if (activeIncident?.status === 'active')
    return <LiveView incident={activeIncident} />;
  if (lastResolvedIncident) return <SafeView incident={lastResolvedIncident} />;
  return <Navigate to="/" replace />;
}

/* ------------------------------------------------------------------ helpers */

function useMilestones(incident: IncidentSession) {
  return useMemo(() => {
    const first = (types: readonly string[]) =>
      incident.timeline.find((e) => types.includes(e.type))?.timestamp;
    return {
      location: first(['LOCATION_LOCKED']),
      family: first(['CONTACTS_NOTIFIED']),
      responder: first(['HELPER_ACCEPTED', 'CONTACT_ACKNOWLEDGED']),
    };
  }, [incident.timeline]);
}

const isMoving = (r: ResponderLive) =>
  r.status === 'accepted' || r.status === 'en_route';

/* ------------------------------------------------------------------ live */

function LiveView({ incident }: { readonly incident: IncidentSession }) {
  const {
    contacts,
    isOnline,
    markSafe,
    setEmergencyType,
    silentMode,
    setSilentMode,
    onboarding,
    retryContactNotifications,
    appendSilentRescueNote,
  } = useEmergency();
  const { origin, address, responders, battery, nearby } = useRescueRuntime();
  const network = useNetworkStatus();
  const prefs = usePrefs();
  const now = useNow(500);
  const lang = onboarding.language;
  const [expanded, setExpanded] = useState(false);
  const [breathe, setBreathe] = useState(false);
  const [handover, setHandover] = useState(false);
  const milestones = useMilestones(incident);
  const elapsed = now - incident.triggeredAt;
  const center = origin ?? DEMO_ORIGIN;

  // Back online → deliver the alerts that were queued.
  const wasOnline = useRef(isOnline);
  useEffect(() => {
    if (!wasOnline.current && isOnline) void retryContactNotifications();
    wasOnline.current = isOnline;
  }, [isOnline, retryContactNotifications]);

  const markers = useMemo<MapMarker[]>(
    () => [
      ...responders
        .filter((r) => r.route)
        .map((r) => ({
          id: r.id,
          kind: r.kind,
          position: r.position,
          heading: r.heading,
          label:
            r.status === 'arrived'
              ? 'Arrived'
              : isMoving(r)
                ? formatEta(r.etaSeconds)
                : undefined,
          dim:
            r.status === 'pending' ||
            r.status === 'notified' ||
            r.status === 'queued_offline',
        })),
      { id: 'self', kind: 'self' as const, position: center },
    ],
    [responders, center]
  );
  const routes = useMemo<MapRoute[]>(
    () =>
      responders
        .filter((r) => r.route && r.status !== 'pending')
        .map((r) => ({
          id: r.id,
          path: r.route?.path ?? [],
          color: KIND_STYLE[r.kind].color,
          progress: r.progress,
        })),
    [responders]
  );
  const routedCount = responders.filter((r) => r.route).length;
  // MapView reads the latest points whenever the fit key changes.
  const fitPoints = [
    center,
    ...responders
      .filter((r) => r.route && r.kind !== 'family')
      .map((r) => r.origin),
  ];

  const rank = (r: ResponderLive) =>
    r.status === 'arrived'
      ? 0
      : isMoving(r)
        ? 1 + r.etaSeconds / 1e5
        : r.status === 'notified'
          ? 3
          : 4;
  const sortedResponders = [...responders].sort((a, b) => rank(a) - rank(b));
  const hero =
    responders.find((r) => r.kind === 'ambulance' && r.status !== 'pending') ??
    sortedResponders.find(
      (r) =>
        r.status === 'accepted' ||
        r.status === 'en_route' ||
        r.status === 'arrived'
    );
  const helpCode = helpCodeFor(incident.id);
  const care = recommendCare(incident.emergencyType, nearby?.places ?? []);

  const primary =
    responders.find(
      (r) => r.kind === 'ambulance' && (isMoving(r) || r.status === 'arrived')
    ) ?? responders.find((r) => isMoving(r) || r.status === 'arrived');
  const arrived = responders.filter((r) => r.status === 'arrived');
  const secondary = responders.find((r) => r !== primary && isMoving(r));

  let headline: string;
  let sub: string;
  if (!isOnline) {
    headline = 'Sent by SMS';
    sub = 'No internet. Your family got a text with your location.';
  } else if (arrived.length > 0 && arrived[0]) {
    headline = `${arrived[0].name.split(' ·')[0] ?? ''} is with you`;
    sub =
      primary && primary !== arrived[0] && isMoving(primary)
        ? `${primary.name} · ${formatEta(primary.etaSeconds)} away`
        : 'Stay where you are.';
  } else if (primary) {
    headline =
      primary.kind === 'ambulance'
        ? `Ambulance in ${formatEta(primary.etaSeconds)}`
        : `${primary.name} · ${formatEta(primary.etaSeconds)}`;
    sub = secondary
      ? `${secondary.name.split(' ·')[0] ?? ''} is ${formatEta(secondary.etaSeconds)} away${secondary.kind === 'volunteer' ? ' on foot' : ''}`
      : translate(lang, 'activeTitle');
  } else {
    headline = 'Finding nearest help…';
    sub = `Alerting ${String(Math.max(responders.length, 3))} responders around ${address?.area ?? 'you'}`;
  }

  const sms = buildSosSms({
    name: prefs.userName,
    emergencyType: incident.emergencyType,
    bystander: incident.bystanderMode,
    location: origin,
    accuracyMeters: incident.location?.accuracyMeters ?? null,
    address: address?.short ?? null,
    battery,
    at: new Date(incident.triggeredAt),
  });

  const fresh = now - incident.triggeredAt < 6000;

  return (
    <div
      className={cn(
        'relative h-full overflow-hidden bg-night text-white',
        silentMode && 'brightness-[.7]'
      )}
    >
      {/* Sonar curtain: the red countdown collapses into a pulse that reveals the map */}
      {fresh && (
        <m.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 bg-sos"
          initial={{ clipPath: 'circle(150% at 50% 45%)' }}
          animate={{ clipPath: 'circle(0% at 50% 45%)' }}
          transition={{ duration: 1.1, ease: [0.7, 0, 0.2, 1], delay: 0.1 }}
        />
      )}
      <MapView
        className="absolute inset-0"
        theme="dark"
        cinematic
        center={center}
        zoom={15}
        markers={markers}
        routes={routes}
        fit={{
          key: `${incident.id}-${String(routedCount)}`,
          points: fitPoints,
        }}
        padding={{
          top: 190,
          bottom: expanded ? 600 : 490,
          left: 56,
          right: 56,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-night via-night/70 to-transparent"
      />

      {/* Top bar */}
      <div className="absolute inset-x-4 top-[calc(var(--sat)+6px)] z-10 flex items-center gap-2">
        <span className="flex h-9 items-center gap-2 rounded-full bg-sos pr-3.5 pl-3 text-[13.5px] font-bold tracking-wide shadow-[0_6px_20px_-6px_rgb(239_59_45/.8)]">
          <span className="relative size-2 rounded-full bg-white">
            <span
              className="absolute inset-0 rounded-full bg-white"
              style={{ animation: 'var(--animate-pulse-dot)' }}
            />
          </span>
          {incident.bystanderMode ? 'BYSTANDER SOS' : 'SOS LIVE'}
          <span className="font-mono font-semibold text-white tabular">
            {formatClock(elapsed)}
          </span>
        </span>
        <span
          className={cn(
            'ml-auto flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold',
            network.quality === 'offline'
              ? 'bg-warn text-ink'
              : network.quality === 'weak'
                ? 'bg-warn/20 text-warn'
                : 'glass-night text-white/80'
          )}
        >
          {network.quality === 'offline' ? (
            <MessageSquareText className="size-4" />
          ) : null}
          {network.quality === 'offline' ? 'SMS mode' : network.label}
        </span>
      </div>

      {/* 30-second pledge / offline card */}
      <div className="absolute inset-x-4 top-[calc(var(--sat)+52px)] z-10">
        {isOnline ? (
          <PledgeCard
            elapsed={elapsed}
            triggeredAt={incident.triggeredAt}
            milestones={milestones}
            lang={lang}
            weak={network.quality === 'weak'}
            compact={
              milestones.responder !== undefined &&
              now - milestones.responder > 5000
            }
          />
        ) : (
          <m.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-[22px] bg-warn p-4 text-ink shadow-float"
            role="status"
          >
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink/10">
                <WifiOff className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-[18px] font-bold">
                  {translate(lang, 'offlineTitle')}
                </p>
                <p className="mt-0.5 text-[14px] leading-snug text-ink/75">
                  SMS works on any signal. We’ll retry the app alert the second
                  you’re back online.
                </p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <a
                href={smsHref(contacts, sms)}
                className="flex h-11 items-center justify-center gap-2 rounded-[14px] bg-ink text-[15px] font-semibold text-white"
              >
                <MessageSquareText className="size-4" /> Send again
              </a>
              <a
                href="tel:112"
                className="flex h-11 items-center justify-center gap-2 rounded-[14px] bg-white/70 text-[15px] font-semibold"
              >
                <Phone className="size-4" /> Call 112
              </a>
            </div>
            <p className="mt-2.5 rounded-[12px] bg-ink/[0.06] px-3 py-2 font-mono text-[12px] leading-snug text-ink/70">
              {sms}
            </p>
          </m.div>
        )}
        <VoiceCaption className="mt-2" />
      </div>

      {/* Bottom panel — tracking sheet, dark for emergency mode */}
      <m.section
        aria-label="Rescue status"
        className="absolute inset-x-0 bottom-0 z-20 max-h-[78%] overflow-y-auto rounded-t-[24px] border-t border-night-line bg-night-2 px-4 pt-2 no-scrollbar"
        layout
        transition={softSpring}
      >
        <button
          type="button"
          aria-label={expanded ? 'Show less' : 'Show more'}
          onClick={() => {
            setExpanded((v) => !v);
          }}
          className="mx-auto mb-2 block h-5 w-16"
        >
          <span className="mx-auto block h-1.5 w-10 rounded-full bg-white/25" />
        </button>

        <div aria-live="polite" className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <m.h1
              key={headline.replace(/\d+ min|<1 min/, '')}
              className="font-display text-[25px] leading-tight font-bold"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.1, 0.4, 0.4, 0.9] }}
            >
              <RollingText text={headline} />
            </m.h1>
            <p className="mt-0.5 text-[14.5px] text-night-text-2">{sub}</p>
          </div>
          <HelpCode code={helpCode} />
        </div>

        {hero ? (
          <ResponderHero r={hero} />
        ) : (
          isOnline && <SearchingCard count={Math.max(responders.length, 4)} />
        )}

        {expanded ? (
          <ul className="mt-2 space-y-1.5">
            {sortedResponders
              .filter((r) => r !== hero)
              .map((r) => (
                <ResponderRow key={r.id} r={r} />
              ))}
          </ul>
        ) : (
          <button
            type="button"
            onClick={() => {
              setExpanded(true);
            }}
            className="mt-2 flex min-h-11 w-full items-center gap-2 rounded-[12px] bg-night-3 px-3 py-2 text-left text-[14px] font-semibold ring-1 ring-night-line"
          >
            <span className="flex -space-x-1.5">
              {sortedResponders
                .filter((r) => r !== hero)
                .slice(0, 3)
                .map((r) => {
                  const S = KIND_STYLE[r.kind];
                  return (
                    <span
                      key={r.id}
                      className={cn(
                        'grid size-6 place-items-center rounded-full ring-2 ring-night-3',
                        S.bg
                      )}
                    >
                      <S.Icon className="size-3.5" weight="fill" />
                    </span>
                  );
                })}
            </span>
            <span className="min-w-0 flex-1 truncate">
              +{Math.max(0, responders.length - (hero ? 1 : 0))} more responders
            </span>
            <span className="shrink-0 whitespace-nowrap text-yellow">
              See all
            </span>
          </button>
        )}

        {care && <CareCard rec={care} />}

        <SafetyTiles sms={sms} />

        <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 no-scrollbar">
          <Chip
            onClick={() => {
              setBreathe(true);
            }}
            icon={<Wind className="size-4" />}
          >
            {translate(lang, 'calm')}
          </Chip>
          <Chip
            onClick={() => {
              speakText(
                describeLocation(
                  address?.short ?? null,
                  origin,
                  nearby?.places ?? []
                )
              );
            }}
            icon={<SpeakerHigh className="size-4" />}
          >
            Read my location aloud
          </Chip>
          <Chip
            onClick={() => {
              setShowLocation(true);
            }}
            icon={<MapPin className="size-4" />}
          >
            Show my location
          </Chip>
          <Chip
            onClick={() => {
              setHandover(true);
            }}
            icon={<IdentificationCard className="size-4" />}
          >
            Handover card
          </Chip>
          <Chip
            active={silentMode}
            onClick={() => {
              setSilentMode(!silentMode);
              if (!silentMode) setExpanded(true);
            }}
            icon={<BellOff className="size-4" />}
          >
            Silent
          </Chip>
          {!expanded && (
            <Chip
              onClick={() => {
                setExpanded(true);
              }}
            >
              What’s happening?
            </Chip>
          )}
        </div>

        {expanded && (
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-3"
          >
            <EmergencyTypeChips
              value={incident.emergencyType}
              onChange={setEmergencyType}
            />
            {silentMode && <SilentReplies onSend={appendSilentRescueNote} />}
            <Timeline incident={incident} />
          </m.div>
        )}

        {/* Always-visible escape: never scrolls away */}
        <div className="sticky -bottom-[calc(var(--sab)+14px)] z-10 -mx-4 mt-3 bg-gradient-to-t from-night-2 from-80% to-transparent px-4 pt-3 pb-[calc(var(--sab)+14px)]">
          <HoldButton
            label={translate(lang, 'safe')}
            holdingLabel="Keep holding…"
            ariaLabel={translate(lang, 'holdSafe')}
            onComplete={() => {
              markFalseAlarm(false);
              markSafe();
            }}
            durationMs={1800}
            className="font-display h-[58px] w-full rounded-[14px] bg-yellow text-[18px] font-bold text-ink"
            fillClassName="bg-safe/35"
            icon={<Check className="size-5" weight="bold" />}
          />
          <div className="mt-2 flex items-center justify-between text-[13px] text-night-text-2">
            <span>Press and hold to end SOS</span>
            <button
              type="button"
              onClick={() => {
                markFalseAlarm(true);
                markSafe();
              }}
              className="font-semibold text-white underline decoration-white/30 underline-offset-4"
            >
              It was a false alarm
            </button>
          </div>
        </div>
      </m.section>

      <HandoverSheet
        open={handover}
        onClose={() => {
          setHandover(false);
        }}
        incident={incident}
        helpCode={helpCode}
      />

      <AnimatePresence>
        {breathe && (
          <BreatheOverlay
            onClose={() => {
              setBreathe(false);
            }}
            etaSeconds={primary?.etaSeconds ?? null}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ pieces */

function PledgeCard({
  elapsed,
  triggeredAt,
  milestones,
  lang,
  weak,
  compact,
}: {
  readonly compact: boolean;
  readonly elapsed: number;
  readonly triggeredAt: number;
  readonly milestones: {
    location?: number;
    family?: number;
    responder?: number;
  };
  readonly lang: Parameters<typeof translate>[0];
  readonly weak: boolean;
}) {
  const secured = milestones.responder !== undefined;
  const steps = [
    { key: 'location', label: 'Location', at: milestones.location },
    { key: 'family', label: 'Family', at: milestones.family },
    { key: 'responder', label: 'Responder', at: milestones.responder },
  ];
  const securedMs =
    milestones.responder !== undefined
      ? milestones.responder - triggeredAt
      : null;
  if (compact && securedMs !== null) {
    return (
      <m.div
        layout
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="inline-flex h-10 items-center gap-2 rounded-full bg-safe px-3.5 text-[14.5px] font-semibold shadow-float"
      >
        <Check className="size-4" weight="bold" />
        {translate(lang, 'helpSecured')}{' '}
        <span className="font-mono tabular">{formatClock(securedMs)}</span>
      </m.div>
    );
  }
  return (
    <m.div
      layout
      className={cn(
        'rounded-[22px] p-3.5 shadow-float ring-1',
        secured ? 'bg-safe/95 ring-white/10' : 'glass-night ring-white/10'
      )}
    >
      <div className="flex items-center gap-3">
        <span
          className={cn(
            'grid size-10 place-items-center rounded-full',
            secured ? 'bg-white/20' : 'bg-white/10'
          )}
        >
          {secured ? (
            <Check className="size-5" weight="bold" />
          ) : (
            <span className="size-5 animate-spin rounded-full border-[2.5px] border-white/25 border-t-white" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-bold tracking-[0.08em] text-white/70 uppercase">
            {secured
              ? '30-second promise kept'
              : weak
                ? 'Weak signal · sending light updates'
                : '30-second promise'}
          </p>
          <p className="font-display text-[19px] font-bold tabular">
            {secured && securedMs !== null
              ? `${translate(lang, 'helpSecured')} ${formatClock(securedMs)}`
              : `Securing help · ${formatClock(elapsed)}`}
          </p>
        </div>
      </div>
      <ol className="mt-3 grid grid-cols-3 gap-1.5">
        {steps.map((s) => {
          const done = s.at !== undefined;
          return (
            <li key={s.key}>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
                <m.div
                  className="h-full rounded-full bg-white"
                  initial={{ width: '0%' }}
                  animate={{ width: done ? '100%' : '0%' }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
              <p
                className={cn(
                  'mt-1.5 flex items-center justify-between text-[12px] font-semibold',
                  done ? 'text-white' : 'text-white/50'
                )}
              >
                {s.label}
                {done && s.at !== undefined && (
                  <span className="font-mono text-[12px] text-white/70">{`+${String(Math.max(0, Math.round((s.at - triggeredAt) / 1000)))}s`}</span>
                )}
              </p>
            </li>
          );
        })}
      </ol>
    </m.div>
  );
}

function ResponderRow({ r }: { readonly r: ResponderLive }) {
  const style = KIND_STYLE[r.kind];
  const moving = isMoving(r);
  return (
    <m.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center gap-3 rounded-[18px] bg-white/[0.06] p-2.5 pr-2"
    >
      <span
        className={cn(
          'relative grid size-10 shrink-0 place-items-center rounded-full',
          style.bg,
          (r.status === 'pending' || r.status === 'notified') && 'opacity-60'
        )}
      >
        <style.Icon className="size-[19px]" />
        {r.status === 'arrived' && (
          <span className="absolute -right-0.5 -bottom-0.5 grid size-4 place-items-center rounded-full bg-safe ring-2 ring-night-2">
            <Check className="size-2.5" weight="bold" />
          </span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15.5px] font-semibold">
          {r.name}
        </span>
        <span className="block truncate text-[13px] text-night-text-2">
          {r.subtitle}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span
          className={cn(
            'block text-[15px] font-bold tabular',
            moving
              ? 'text-white'
              : r.status === 'arrived'
                ? 'text-safe'
                : 'text-night-text-2'
          )}
        >
          {moving ? formatEta(r.etaSeconds) : responderStatusLabel(r)}
        </span>
        {moving && (
          <span className="block text-[12px] text-night-text-2 tabular">
            {formatDistance(r.distanceMeters)}
          </span>
        )}
      </span>
      {r.phone && (
        <a
          href={`tel:${r.phone}`}
          aria-label={`Call ${r.name}`}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10"
        >
          <Phone className="size-[18px]" />
        </a>
      )}
    </m.li>
  );
}

function Chip({
  children,
  icon,
  onClick,
  active = false,
}: {
  readonly children: React.ReactNode;
  readonly icon?: React.ReactNode;
  readonly onClick?: () => void;
  readonly active?: boolean;
}) {
  return (
    <Pressable
      onClick={onClick}
      aria-pressed={onClick ? active : undefined}
      className={cn(
        'flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold whitespace-nowrap ring-1',
        active
          ? 'bg-white text-ink ring-white'
          : 'bg-white/[0.06] text-white ring-white/12'
      )}
    >
      {icon}
      {children}
    </Pressable>
  );
}

const TYPE_OPTIONS: readonly { value: EmergencyType; label: string }[] = [
  { value: 'medical', label: 'Medical' },
  { value: 'accident', label: 'Accident' },
  { value: 'safety', label: 'I feel unsafe' },
  { value: 'fire', label: 'Fire' },
  { value: 'other', label: 'Other' },
];

function EmergencyTypeChips({
  value,
  onChange,
}: {
  readonly value: EmergencyType;
  readonly onChange: (t: EmergencyType) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-[13px] font-semibold text-night-text-2">
        What’s happening? (optional — help is already coming)
      </p>
      <div className="flex flex-wrap gap-2">
        {TYPE_OPTIONS.map((o) => (
          <Chip
            key={o.value}
            active={value === o.value}
            onClick={() => {
              onChange(o.value);
            }}
          >
            {o.label}
          </Chip>
        ))}
      </div>
    </div>
  );
}

const SILENT_REPLIES = [
  'I can’t talk',
  'Someone is following me',
  'I’m hiding',
  'Send police quietly',
] as const;

function SilentReplies({
  onSend,
}: {
  readonly onSend: (note: string) => void;
}) {
  const [sent, setSent] = useState<string[]>([]);
  return (
    <div className="mt-4">
      <p className="mb-2 text-[13px] font-semibold text-night-text-2">
        Silent mode · tap to text responders
      </p>
      <div className="flex flex-wrap gap-2">
        {SILENT_REPLIES.map((r) => (
          <Chip
            key={r}
            active={sent.includes(r)}
            onClick={() => {
              onSend(r);
              setSent((s) => [...s, r]);
              haptic(10);
            }}
          >
            {r}
          </Chip>
        ))}
      </div>
    </div>
  );
}

function Timeline({ incident }: { readonly incident: IncidentSession }) {
  const events = [...incident.timeline].reverse().slice(0, 8);
  return (
    <div className="mt-4">
      <p className="mb-2 text-[13px] font-semibold text-night-text-2">
        Activity
      </p>
      <ol className="relative space-y-2.5 border-l border-white/12 pl-4">
        {events.map((e) => (
          <li key={e.id} className="relative text-[13.5px]">
            <span className="absolute top-1.5 -left-[21px] size-2 rounded-full bg-white/50" />
            <span className="mr-2 font-mono text-[12px] text-night-text-2">
              +{formatClock(e.timestamp - incident.triggeredAt)}
            </span>
            {e.label}
          </li>
        ))}
      </ol>
    </div>
  );
}

function BreatheOverlay({
  onClose,
  etaSeconds,
}: {
  readonly onClose: () => void;
  readonly etaSeconds: number | null;
}) {
  const [phase, setPhase] = useState<'in' | 'out'>('in');
  const say = useGuide();
  useEffect(() => {
    say('breatheIn');
  }, [say]);
  useEffect(() => {
    const id = window.setInterval(() => {
      setPhase((p) => {
        const next = p === 'in' ? 'out' : 'in';
        say(next === 'in' ? 'breatheIn' : 'breatheOut');
        return next;
      });
      haptic(5);
    }, 4000);
    return () => {
      window.clearInterval(id);
    };
  }, [say]);
  return (
    <m.div
      className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-night/95 px-8 text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-label="Breathing guide"
    >
      <Pressable
        onClick={onClose}
        aria-label="Close"
        className="absolute top-[calc(var(--sat)+8px)] right-4 grid size-11 place-items-center rounded-full bg-white/10"
      >
        <X className="size-5" />
      </Pressable>
      <div className="relative grid size-[260px] place-items-center">
        <span
          className="absolute inset-0 rounded-full bg-white/[0.06]"
          style={{ animation: 'var(--animate-breathe)' }}
        />
        <span
          className="absolute inset-8 rounded-full bg-white/[0.1]"
          style={{ animation: 'var(--animate-breathe)' }}
        />
        <span
          className="absolute inset-16 rounded-full bg-white/[0.16] ring-1 ring-yellow/40"
          style={{ animation: 'var(--animate-breathe)' }}
        />
        <AnimatePresence mode="wait">
          <m.span
            key={phase}
            className="font-display relative text-[28px] font-bold"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {phase === 'in' ? 'Breathe in' : 'Breathe out'}
          </m.span>
        </AnimatePresence>
      </div>
      <p className="mt-10 text-[18px] leading-relaxed text-white/80">
        You’re not alone.{' '}
        {etaSeconds !== null
          ? `Help is ${formatEta(etaSeconds)} away.`
          : 'Help is being arranged.'}
        <br />
        Your family can see where you are.
      </p>
    </m.div>
  );
}

/* ------------------------------------------------------------------ resolved */

function SafeView({ incident }: { readonly incident: IncidentSession }) {
  const { clearResolvedIncident, contacts } = useEmergency();
  const say = useGuide();
  const prefs = usePrefs();
  const navigate = useNavigate();
  const milestones = useMilestones(incident);
  const alerted =
    (incident.helpers?.length ?? 0) + incident.contactDeliveries.length;
  const duration =
    (incident.resolvedAt ?? incident.triggeredAt) - incident.triggeredAt;
  const secured =
    milestones.responder !== undefined
      ? milestones.responder - incident.triggeredAt
      : null;

  useEffect(() => {
    playCue('safe');
    say('safe');
  }, [say]);

  return (
    <div className="relative flex h-full flex-col bg-night px-6 pt-[calc(var(--sat)+40px)] pb-[calc(var(--sab)+20px)] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(70% 45% at 50% 28%, rgb(14 159 110 / .35), transparent 70%)',
        }}
      />
      <div className="relative flex flex-1 flex-col items-center justify-center text-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[calc(50%+90px)]"
        >
          {[0, 1, 2].map((i) => (
            <m.span
              key={i}
              className="absolute top-1/2 left-1/2 size-[132px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-safe"
              initial={{ scale: 1, opacity: 0.8 }}
              animate={{ scale: 3.4, opacity: 0 }}
              transition={{
                duration: 1.6,
                delay: 0.2 + i * 0.28,
                ease: [0.16, 1, 0.3, 1],
              }}
            />
          ))}
          {Array.from({ length: 14 }, (_, i) => {
            const angle = (i / 14) * Math.PI * 2;
            return (
              <m.span
                key={`p${String(i)}`}
                className="absolute top-1/2 left-1/2 size-2 rounded-full"
                style={{
                  background:
                    i % 3 === 0
                      ? '#ffffff'
                      : i % 3 === 1
                        ? '#34d399'
                        : '#fbbf24',
                }}
                initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                animate={{
                  x: Math.cos(angle) * 150,
                  y: Math.sin(angle) * 150,
                  opacity: 0,
                  scale: 0.4,
                }}
                transition={{
                  duration: 1.3,
                  delay: 0.35,
                  ease: [0.16, 1, 0.3, 1],
                }}
              />
            );
          })}
        </div>
        <m.div
          className="grid size-[132px] place-items-center rounded-full bg-safe text-white shadow-[0_20px_60px_-10px_rgb(14_159_110/.7)]"
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        >
          <SaathiMark size={78} animate />
        </m.div>
        <m.h1
          className="font-display mt-8 text-[36px] font-bold"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          {wasFalseAlarm()
            ? 'No problem — false alarm.'
            : `You’re safe, ${prefs.userName}.`}
        </m.h1>
        <m.p
          className="mt-2 text-[17px] text-night-text-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.45 }}
        >
          {contacts.length > 0
            ? `${contacts.map((c) => c.name.split(' ')[0]).join(' & ')} have been told.`
            : 'Responders have been stood down.'}
        </m.p>
        <m.dl
          className="mt-8 grid w-full grid-cols-3 gap-2"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          {[
            {
              k: 'Help secured',
              v: secured !== null ? formatClock(secured) : '—',
            },
            { k: 'People alerted', v: String(alerted) },
            { k: 'Duration', v: formatClock(duration) },
          ].map((s) => (
            <div key={s.k} className="rounded-[18px] bg-white/[0.06] p-3">
              <dt className="text-[12px] font-semibold text-night-text-2">
                {s.k}
              </dt>
              <dd className="font-display mt-1 text-[22px] font-bold tabular">
                {s.v}
              </dd>
            </div>
          ))}
        </m.dl>
      </div>
      <Pressable
        onClick={() => {
          clearResolvedIncident();
          void navigate('/');
        }}
        className="font-display relative h-[60px] rounded-[20px] bg-white text-[19px] font-bold text-ink"
      >
        Back to home
      </Pressable>
    </div>
  );
}
