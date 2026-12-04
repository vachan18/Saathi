import { AnimatePresence, m } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BatteryMedium,
  Car,
  Check,
  LocateFixed,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
  Signal,
} from '@/ui/icons';
import { useEmergency } from '@/app/useEmergency';
import { SaathiMark } from '@/brand/SaathiLogo';
import {
  MapView,
  type MapMarker,
  type MapRoute,
} from '@/components/map/MapView';
import { formatClock, KIND_STYLE } from '@/features/rescue/display';
import {
  openLiveChannel,
  type LiveMessage,
  type LiveSnapshot,
} from '@/features/rescue/liveShare';
import { useNow } from '@/hooks/useDeviceStatus';
import { EMERGENCY_TYPE_LABELS } from '@/lib/i18n';
import { DEMO_ORIGIN } from '@/lib/geo/bengaluru';
import { directionsLink, formatEta } from '@/lib/geo/geoMath';
import { useDarkStatusBar } from '@/shell/statusTone';
import { Avatar, Pressable } from '@/ui/primitives';
import { haptic } from '@/ui/motion';
import { cn } from '@/utils/cn';

/**
 * What a trusted contact sees (e.g. Arjun, Lakshmi's son, 3.4 km away).
 * Receives the live snapshot over the live channel and can reply "I'm on my way".
 */
export function FamilyScreen() {
  const { contacts } = useEmergency();
  const me = contacts[0];
  const [snap, setSnap] = useState<LiveSnapshot | null>(null);
  const [openedFor, setOpenedFor] = useState<string | null>(null);
  const [respondedFor, setRespondedFor] = useState<string | null>(null);
  const channelRef = useRef<ReturnType<typeof openLiveChannel> | null>(null);

  useEffect(() => {
    const channel = openLiveChannel((msg: LiveMessage) => {
      if (msg.type === 'victim_state') setSnap(msg.snapshot);
      if (msg.type === 'victim_idle') setSnap(null);
    });
    channelRef.current = channel;
    channel.post({ type: 'request_state' });
    return () => {
      channel.close();
    };
  }, []);

  // New incident → reset local UI state and buzz.
  const incidentId = snap?.status === 'active' ? snap.incidentId : null;
  useEffect(() => {
    if (incidentId) haptic([200, 100, 200, 100, 400]);
  }, [incidentId]);
  const opened = incidentId !== null && openedFor === incidentId;
  const responded = incidentId !== null && respondedFor === incidentId;

  const active = snap?.status === 'active';
  useDarkStatusBar(active && !opened);

  const respond = () => {
    haptic(20);
    setRespondedFor(incidentId);
    channelRef.current?.post({
      type: 'family_response',
      contactId: me?.id ?? null,
      status: 'en_route',
      name: me?.name ?? 'Family',
    });
  };

  return (
    <div className="relative h-full overflow-hidden bg-paper">
      <AnimatePresence mode="wait">
        {!snap && <Idle key="idle" name={me?.name ?? 'Arjun'} />}
        {snap?.status === 'resolved_safe' && (
          <Resolved key="safe" snap={snap} />
        )}
        {active && !opened && (
          <Alert
            key="alert"
            snap={snap}
            onOpen={() => {
              setOpenedFor(snap.incidentId);
            }}
          />
        )}
        {active && opened && (
          <Tracking
            key="track"
            snap={snap}
            responded={responded}
            onRespond={respond}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function Idle({ name }: { readonly name: string }) {
  return (
    <m.div
      className="flex h-full flex-col px-5 pt-[calc(var(--sat)+12px)]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <p className="text-[14px] font-semibold text-ink-3">
        {name.split(' ')[0]}’s phone · Family view
      </p>
      <h1 className="font-display mt-1 text-[30px] font-bold">Your people</h1>
      <div className="mt-5 flex items-center gap-3 rounded-[22px] bg-surface p-4 shadow-card ring-1 ring-line">
        <Avatar name="Lakshmi Rao" size={52} />
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-semibold">Amma (Lakshmi)</p>
          <p className="flex items-center gap-1 text-[13.5px] text-ink-3">
            <MapPin className="size-3.5" /> Koramangala · seen just now
          </p>
        </div>
        <span className="flex items-center gap-1 rounded-full bg-safe-soft px-2.5 py-1 text-[13px] font-semibold text-safe">
          <ShieldCheck className="size-4" /> Safe
        </span>
      </div>
      <div className="mt-auto mb-[calc(var(--sab)+28px)] rounded-[22px] bg-sunken p-5 text-center">
        <SaathiMark size={34} className="mx-auto text-sos" />
        <p className="mt-3 text-[15.5px] leading-relaxed text-ink-2">
          If Amma taps SOS, this phone rings through silent mode and shows you
          exactly where she is and who’s coming.
        </p>
      </div>
    </m.div>
  );
}

function Alert({
  snap,
  onOpen,
}: {
  readonly snap: LiveSnapshot;
  readonly onOpen: () => void;
}) {
  const now = useNow(1000);
  return (
    <m.div
      className="absolute inset-0 flex flex-col bg-sos px-6 pt-[calc(var(--sat)+24px)] pb-[calc(var(--sab)+20px)] text-white"
      initial={{ y: '-100%' }}
      animate={{ y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ type: 'spring', stiffness: 220, damping: 28 }}
      role="alertdialog"
      aria-label={`${snap.userName} needs help`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(70% 40% at 50% 30%, #ff6a5a, transparent 70%)',
        }}
      />
      <p className="relative flex items-center gap-2 text-[13px] font-bold tracking-[0.1em] text-white uppercase">
        <SaathiMark size={18} className="text-white" /> Saathi · Critical alert
      </p>
      <div className="relative flex flex-1 flex-col items-center justify-center text-center">
        <div className="relative grid size-[150px] place-items-center">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="absolute inset-0 rounded-full border-2 border-white/50"
              style={{
                animation: 'var(--animate-ripple)',
                animationDelay: `${String(i * 0.9)}s`,
              }}
            />
          ))}
          <Avatar
            name={snap.userName}
            size={110}
            className="ring-4 ring-white/40"
          />
        </div>
        <h1 className="font-display mt-8 text-[38px] leading-tight font-bold">
          {snap.bystanderMode
            ? 'Someone needs help'
            : `${snap.userName} needs help`}
        </h1>
        <p className="mt-2 text-[17px] font-semibold text-white">
          {EMERGENCY_TYPE_LABELS[snap.emergencyType].label} ·{' '}
          {formatClock(now - snap.triggeredAt)} ago
        </p>
        <p className="mt-4 flex max-w-full items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-[15px] font-semibold">
          <MapPin className="size-4 shrink-0" />
          <span className="truncate">{snap.address}</span>
        </p>
      </div>
      <div className="relative space-y-3">
        <Pressable
          onClick={onOpen}
          className="font-display flex h-[66px] w-full items-center justify-center gap-2 rounded-[22px] bg-white text-[20px] font-bold text-sos-deep"
        >
          <LocateFixed className="size-6" /> See live location
        </Pressable>
        <a
          href="tel:+919000000000"
          className="flex h-14 w-full items-center justify-center gap-2 rounded-[20px] bg-white/15 text-[17px] font-semibold"
        >
          <Phone className="size-5" /> Call {snap.userName}
        </a>
      </div>
    </m.div>
  );
}

function Tracking({
  snap,
  responded,
  onRespond,
}: {
  readonly snap: LiveSnapshot;
  readonly responded: boolean;
  readonly onRespond: () => void;
}) {
  const now = useNow(1000);
  const center = snap.location ?? DEMO_ORIGIN;
  const markers = useMemo<MapMarker[]>(
    () => [
      ...snap.responders
        .filter((r) => r.path.length > 0)
        .map((r) => ({
          id: r.id,
          kind: r.kind,
          position: r.position,
          label:
            r.status === 'en_route' || r.status === 'accepted'
              ? formatEta(r.etaSeconds)
              : undefined,
          dim: r.status === 'pending' || r.status === 'notified',
        })),
      { id: 'victim', kind: 'victim' as const, position: center },
    ],
    [snap.responders, center]
  );
  const routes = useMemo<MapRoute[]>(
    () =>
      snap.responders
        .filter((r) => r.path.length > 1 && r.status !== 'pending')
        .map((r) => ({
          id: r.id,
          path: r.path,
          color: KIND_STYLE[r.kind].color,
          progress: r.progress,
        })),
    [snap.responders]
  );
  const routedCount = snap.responders.filter((r) => r.path.length > 0).length;
  const amb = snap.responders.find((r) => r.kind === 'ambulance');
  const ambMoving =
    amb && (amb.status === 'accepted' || amb.status === 'en_route');

  return (
    <m.div
      className="absolute inset-0 flex flex-col"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="relative z-10 bg-sos px-5 pt-[calc(var(--sat)+4px)] pb-3 text-white">
        <div className="flex items-center gap-3">
          <Avatar
            name={snap.userName}
            size={40}
            className="ring-2 ring-white/40"
          />
          <div className="min-w-0 flex-1">
            <p className="font-display text-[19px] font-bold">
              {snap.userName} · SOS live
            </p>
            <p className="text-[13px] text-white tabular">
              Started {formatClock(now - snap.triggeredAt)} ago ·{' '}
              {EMERGENCY_TYPE_LABELS[snap.emergencyType].label}
            </p>
          </div>
        </div>
      </div>
      <div className="relative flex-1">
        <MapView
          className="absolute inset-0"
          theme="light"
          center={center}
          zoom={15}
          markers={markers}
          routes={routes}
          fit={{
            key: `${snap.incidentId}-${String(routedCount)}`,
            points: [
              center,
              ...snap.responders
                .filter((r) => r.path.length > 0)
                .map((r) => r.path[0] ?? center),
            ],
          }}
          padding={{ top: 60, bottom: 40, left: 50, right: 50 }}
        />
        <div className="absolute inset-x-3 top-3 flex gap-2">
          {[
            {
              icon: <BatteryMedium className="size-4" />,
              text:
                snap.battery !== null
                  ? `${String(Math.round(snap.battery * 100))}%`
                  : '—',
            },
            { icon: <Signal className="size-4" />, text: snap.network },
            {
              icon: <LocateFixed className="size-4" />,
              text:
                snap.accuracyMeters !== null
                  ? `±${String(snap.accuracyMeters)} m`
                  : 'GPS',
            },
          ].map((c) => (
            <span
              key={c.text}
              className="glass flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold shadow-card"
            >
              {c.icon}
              {c.text}
            </span>
          ))}
        </div>
      </div>
      <div className="relative z-10 -mt-6 rounded-t-[28px] bg-paper px-5 pt-5 pb-[calc(var(--sab)+16px)] shadow-[0_-12px_30px_-12px_rgb(14_17_22/.2)]">
        <p className="font-display text-[24px] leading-tight font-bold">
          {amb?.status === 'arrived'
            ? 'Ambulance is with her'
            : ambMoving
              ? `Ambulance in ${formatEta(amb.etaSeconds)}`
              : 'Help is being dispatched'}
        </p>
        <p className="mt-0.5 truncate text-[14.5px] text-ink-2">
          <MapPin className="mr-1 inline size-4 align-[-3px]" />
          {snap.address}
        </p>
        <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar">
          {snap.responders
            .filter((r) => r.kind !== 'family')
            .map((r) => {
              const S = KIND_STYLE[r.kind];
              const moving = r.status === 'en_route' || r.status === 'accepted';
              return (
                <span
                  key={r.id}
                  className="flex shrink-0 items-center gap-2 rounded-full bg-surface py-1.5 pr-3 pl-1.5 text-[13.5px] font-semibold ring-1 ring-line"
                >
                  <span
                    className={cn(
                      'grid size-7 place-items-center rounded-full',
                      S.bg
                    )}
                  >
                    <S.Icon className="size-3.5" />
                  </span>
                  {r.name.split(' ·')[0]} ·{' '}
                  {r.status === 'arrived'
                    ? 'arrived'
                    : moving
                      ? formatEta(r.etaSeconds)
                      : '…'}
                </span>
              );
            })}
        </div>
        <div className="mt-4 grid grid-cols-[1fr_auto_auto] gap-2">
          {responded ? (
            <span className="flex h-14 items-center justify-center gap-2 rounded-[18px] bg-safe-soft text-[16px] font-semibold text-safe">
              <Check className="size-5" weight="bold" /> She can see you’re
              coming
            </span>
          ) : (
            <Pressable
              onClick={onRespond}
              className="font-display flex h-14 items-center justify-center gap-2 rounded-[18px] bg-ink text-[17px] font-bold text-yellow"
            >
              <Car className="size-5" /> I’m on my way
            </Pressable>
          )}
          <a
            href={directionsLink(center)}
            target="_blank"
            rel="noreferrer"
            aria-label="Navigate"
            className="grid size-14 place-items-center rounded-[18px] bg-surface ring-1 ring-line"
          >
            <Navigation className="size-5" />
          </a>
          <a
            href="tel:+919000000000"
            aria-label={`Call ${snap.userName}`}
            className="grid size-14 place-items-center rounded-[18px] bg-safe text-white"
          >
            <Phone className="size-5" />
          </a>
        </div>
      </div>
    </m.div>
  );
}

function Resolved({ snap }: { readonly snap: LiveSnapshot }) {
  return (
    <m.div
      className="flex h-full flex-col items-center justify-center px-8 text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <m.div
        className="grid size-[120px] place-items-center rounded-full bg-safe text-white"
        initial={{ scale: 0.6 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 16 }}
      >
        <ShieldCheck className="size-14" />
      </m.div>
      <h1 className="font-display mt-7 text-[32px] font-bold">
        {snap.userName} is safe
      </h1>
      <p className="mt-2 text-[16.5px] text-ink-2">
        She marked herself safe
        {snap.resolvedAt
          ? ` at ${new Date(snap.resolvedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
          : ''}
        . You can call her now.
      </p>
    </m.div>
  );
}
