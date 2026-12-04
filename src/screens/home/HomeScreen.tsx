import { m, stagger as staggerDelay, type Variants } from 'motion/react';
import { useMemo, useState } from 'react';
import {
  CaretRight,
  Crosshair,
  MapPin,
  PhoneIncoming,
  Lightning,
  Microphone,
  Phone,
  PersonSimpleWalk,
  ShieldCheck,
  SlidersHorizontal,
  Translate,
  UsersThree,
} from '@/ui/icons';
import { useNavigate } from 'react-router-dom';
import { useEmergency } from '@/app/useEmergency';
import { SaathiMark } from '@/brand/SaathiLogo';
import { MapView, type MapMarker } from '@/components/map/MapView';
import { CheckInCard, CheckInSheet } from '@/features/checkin/CheckIn';
import { FakeCallSheet } from '@/features/fakecall/FakeCall';
import { setShowLocation } from '@/features/safety/showLocationStore';
import { setDrillOpen } from '@/features/drill/drillStore';
import { useRescueRuntime } from '@/features/rescue/rescueRuntimeContext';
import { useVoiceCommand } from '@/features/voice/useVoiceCommand';
import { useNetworkStatus } from '@/hooks/useDeviceStatus';
import { translate } from '@/lib/copy';
import { DEMO_ORIGIN } from '@/lib/geo/bengaluru';
import { usePrefs } from '@/lib/prefs';
import { playCue } from '@/lib/sound';
import { SettingsSheet } from '@/screens/settings/SettingsSheet';
import { SOS_SURFACE_ID, SosButton } from '@/screens/home/SosButton';
import type { LanguageCode } from '@/types/emergency';
import { haptic } from '@/ui/motion';
import { Avatar, Pressable } from '@/ui/primitives';
import { cn } from '@/utils/cn';
import { showToast } from '@/ui/toastStore';

const GREETING: Record<LanguageCode, string> = {
  en: 'Namaskara',
  kn: 'ನಮಸ್ಕಾರ',
  hi: 'नमस्ते',
  ta: 'வணக்கம்',
  bn: 'নমস্কার',
  mr: 'नमस्कार',
};
const shortName = (n: string) =>
  n.length > 22 ? `${n.slice(0, 20).trimEnd()}…` : n;

const LANG_CYCLE: readonly LanguageCode[] = [
  'en',
  'kn',
  'hi',
  'ta',
  'bn',
  'mr',
];
const LANG_LABEL: Record<LanguageCode, string> = {
  en: 'EN',
  kn: 'ಕನ್ನಡ',
  hi: 'हिंदी',
  ta: 'தமிழ்',
  bn: 'বাংলা',
  mr: 'मराठी',
};

const sheetVariants: Variants = {
  hidden: { y: 80, opacity: 0 },
  show: {
    y: 0,
    opacity: 1,
    transition: {
      type: 'spring',
      stiffness: 260,
      damping: 30,
      delayChildren: staggerDelay(0.06, { startDelay: 0.15 }),
    },
  },
};
const item: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.1, 0.4, 0.4, 0.9] },
  },
};

export function HomeScreen() {
  const { triggerSos, contacts, onboarding, setLanguage, activeIncident } =
    useEmergency();
  const { origin, address, nearby, battery } = useRescueRuntime();
  const prefs = usePrefs();
  const network = useNetworkStatus();
  const navigate = useNavigate();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [fakeCallOpen, setFakeCallOpen] = useState(false);
  const [recenter, setRecenter] = useState(0);
  const lang = onboarding.language;
  const voice = useVoiceCommand((type) => {
    triggerSos({ emergencyType: type, bystanderMode: false });
  });
  const sos = () => {
    haptic(40);
    playCue('tap');
    triggerSos({ bystanderMode: false });
  };
  const counting = activeIncident?.status === 'countdown';
  const center = origin ?? DEMO_ORIGIN;

  const places = useMemo(() => (nearby?.places ?? []).slice(0, 6), [nearby]);
  const firstErId = nearby?.places.find(
    (p) => p.kind === 'hospital' && p.emergency
  )?.id;
  const markers = useMemo<MapMarker[]>(
    () => [
      ...places.map((p) => ({
        id: p.id,
        position: p,
        label: p.id === firstErId ? shortName(p.name) : undefined,
        selected: p.id === firstErId,
        kind:
          p.kind === 'hospital'
            ? ('hospital' as const)
            : p.kind === 'fire'
              ? ('fire' as const)
              : ('station' as const),
      })),
      { id: 'self', position: center, kind: 'puck' as const },
    ],
    [places, center, firstErId]
  );
  const hospital = nearby?.places.find(
    (p) => p.kind === 'hospital' && p.emergency
  );
  const police = nearby?.places.find((p) => p.kind === 'police');

  if (prefs.simpleMode) {
    const first = contacts[0];
    return (
      <div className="relative flex h-full flex-col bg-paper px-5 pt-[calc(var(--sat)+12px)] pb-[calc(var(--sab)+20px)]">
        <header className="relative flex items-center justify-between">
          <p className="font-display text-[28px] font-bold">
            {GREETING[lang]}, {prefs.userName}
          </p>
          <Pressable
            onClick={() => {
              setSettingsOpen(true);
            }}
            aria-label="Settings"
            className="grid size-12 place-items-center rounded-full bg-surface ring-1 ring-line"
          >
            <SlidersHorizontal className="size-6" />
          </Pressable>
        </header>
        <div className="relative grid flex-1 place-items-center">
          <SosButton
            size={250}
            onTrigger={() => triggerSos({ bystanderMode: false })}
          />
        </div>
        <div className="relative grid gap-3">
          {first && (
            <a
              href={`tel:${first.phone}`}
              className="flex h-[76px] items-center gap-4 rounded-[20px] bg-surface px-5 text-[22px] font-bold ring-1 ring-line active:scale-[.98]"
            >
              <Avatar name={first.name} size={46} />
              Call {first.name.split(' ')[0]}
              <Phone className="ml-auto size-8 text-safe" weight="fill" />
            </a>
          )}
          <a
            href="tel:112"
            className="flex h-[76px] items-center gap-4 rounded-[20px] bg-ink px-5 text-[22px] font-bold text-yellow active:scale-[.98]"
          >
            <span className="grid size-12 place-items-center rounded-full bg-white/10 text-[16px]">
              112
            </span>
            Call emergency
            <Phone className="ml-auto size-8" weight="fill" />
          </a>
        </div>
        <SettingsSheet
          open={settingsOpen}
          onClose={() => {
            setSettingsOpen(false);
          }}
        />
      </div>
    );
  }

  return (
    <div className="relative h-full overflow-hidden bg-sunken">
      <MapView
        className="absolute inset-0"
        theme="light"
        center={center}
        zoom={15.6}
        tilt={40}
        markers={markers}
        fit={{
          key: `${String(places.length)}-${String(recenter)}`,
          points: [center],
        }}
        padding={{ top: 110, bottom: 470, left: 0, right: 0 }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-white/85 to-transparent"
      />

      <m.div
        className="absolute inset-x-4 top-[calc(var(--sat)+8px)] z-10 flex items-center gap-2"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.1, 0.4, 0.4, 0.9] }}
      >
        <span
          className="grid size-12 shrink-0 place-items-center rounded-full bg-sos text-white shadow-float"
          aria-hidden="true"
        >
          <SaathiMark size={26} strokeWidth={6.5} />
        </span>
        <div className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-full bg-surface px-3 shadow-float">
          <span className="relative grid size-7 shrink-0 place-items-center rounded-full bg-safe text-white">
            <span
              className="absolute inset-0 rounded-full bg-safe/40"
              style={{ animation: 'var(--animate-pulse-dot)' }}
            />
            <ShieldCheck className="relative size-4" weight="fill" />
          </span>
          <span className="min-w-0 truncate text-[14px] font-bold text-ink">
            Protected
            <span className="font-medium text-ink-3">
              {' '}
              · {network.label}
              {battery !== null && ` · ${String(Math.round(battery * 100))}%`}
            </span>
          </span>
        </div>
        <Pressable
          onClick={() => {
            const i = LANG_CYCLE.indexOf(lang);
            const next = LANG_CYCLE[(i + 1) % LANG_CYCLE.length] ?? 'en';
            setLanguage(next);
            showToast(`Language · ${LANG_LABEL[next]}`, { tone: 'info' });
          }}
          aria-label="Change language"
          className="flex h-12 items-center gap-1.5 rounded-full bg-ink px-3.5 text-[14px] font-bold text-yellow shadow-float"
        >
          <Translate className="size-4" weight="bold" /> {LANG_LABEL[lang]}
        </Pressable>
      </m.div>

      <Pressable
        onClick={() => {
          setRecenter((r) => r + 1);
        }}
        aria-label="Recenter map"
        className="absolute right-4 bottom-[calc(var(--sab)+528px)] z-10 grid size-12 place-items-center rounded-full bg-surface shadow-float"
      >
        <Crosshair className="size-6 text-help" weight="bold" />
      </Pressable>

      <m.section
        aria-label="Get help"
        className="absolute inset-x-0 bottom-[calc(var(--sab)+62px)] z-20 rounded-t-[24px] border-t border-line bg-surface px-4 pt-2 pb-3 shadow-[0_-12px_32px_-12px_rgb(44_47_58/.25)]"
        variants={sheetVariants}
        initial="hidden"
        animate="show"
      >
        <span className="mx-auto mb-3 block h-1.5 w-10 rounded-full bg-line" />
        <m.div variants={item} className="min-w-0">
          <h1 className="font-display text-[24px] leading-tight font-bold">
            {GREETING[lang]}, {prefs.userName}
          </h1>
          <p className="mt-0.5 flex items-center gap-1.5 truncate text-[14px] text-ink-3">
            <span className="size-2 shrink-0 rounded-full bg-go" />
            <span className="truncate">
              {address?.short ?? 'Finding your location…'}
            </span>
          </p>
        </m.div>

        <m.div variants={item} className="mt-3 grid grid-cols-[1fr_84px] gap-2">
          {!counting ? (
            <m.button
              type="button"
              onClick={sos}
              whileTap={{ scale: 0.97 }}
              aria-label="Send SOS. Alerts your family and the nearest help with your live location."
              className="relative isolate flex min-h-[96px] items-center gap-3 overflow-hidden rounded-[20px] px-3.5 py-3 text-left text-white"
            >
              <m.span
                layoutId={SOS_SURFACE_ID}
                aria-hidden="true"
                className="absolute inset-0 -z-10"
                style={{
                  borderRadius: 20,
                  background:
                    'linear-gradient(120deg, #ff6a55 0%, #e5352a 45%, #c42418 100%)',
                  boxShadow: 'var(--shadow-sos)',
                }}
                transition={{ type: 'spring', stiffness: 260, damping: 30 }}
              />
              <span
                aria-hidden="true"
                className="absolute -top-10 -left-6 -z-10 size-36 rounded-full bg-white/15 blur-xl"
                style={{ animation: 'var(--animate-aurora-a)' }}
              />
              <span className="relative grid size-14 shrink-0 place-items-center">
                {[0, 1].map((i) => (
                  <span
                    key={i}
                    className="absolute inset-0 rounded-full border-2 border-white/60"
                    style={{
                      animation: 'var(--animate-ripple)',
                      animationDelay: `${String(i * 1.4)}s`,
                    }}
                  />
                ))}
                <span className="font-display grid size-14 place-items-center rounded-full bg-white text-[17px] font-extrabold text-sos">
                  SOS
                </span>
              </span>
              <span className="min-w-0">
                <span className="font-display line-clamp-2 block text-[18px] leading-[1.15] font-extrabold">
                  {translate(lang, 'sosHint')}
                </span>
                <span className="mt-1 line-clamp-2 block text-[13px] leading-snug font-semibold text-white">
                  {contacts.length > 0
                    ? contacts
                        .slice(0, 2)
                        .map((c) => c.name.split(' ')[0])
                        .join(' & ')
                    : 'Your circle'}{' '}
                  + nearest help
                </span>
              </span>
            </m.button>
          ) : (
            <div className="h-[96px] rounded-[20px] bg-sos-soft" />
          )}
          <Pressable
            onClick={() => {
              haptic(10);
              if (voice.state === 'listening') voice.stop();
              else voice.start();
            }}
            aria-label="Voice SOS — tap and say Help"
            className={cn(
              'flex min-h-[96px] flex-col items-center justify-center gap-1.5 rounded-[20px] px-1',
              voice.state === 'listening'
                ? 'bg-sos text-white'
                : 'bg-ink text-yellow'
            )}
          >
            <span className="relative grid size-10 place-items-center">
              {voice.state === 'listening' && (
                <span
                  className="absolute inset-0 rounded-full bg-white/30"
                  style={{ animation: 'var(--animate-pulse-dot)' }}
                />
              )}
              <Microphone className="relative size-7" weight="fill" />
            </span>
            <span className="text-[13px] font-bold">
              {voice.state === 'listening' ? 'Listening' : 'Say “Help”'}
            </span>
          </Pressable>
        </m.div>
        {voice.state === 'listening' && voice.transcript && (
          <p className="mt-2 truncate rounded-[12px] bg-sunken px-3 py-2 text-[14px] text-ink-2">
            “{voice.transcript}”
          </p>
        )}

        <m.div variants={item}>
          <Pressable
            onClick={() => {
              void navigate('/help-someone');
            }}
            className="ny-bar mt-2.5 flex min-h-[62px] w-full items-center gap-3 rounded-[14px] px-4 py-2.5 text-left"
          >
            <UsersThree className="size-6 shrink-0 text-yellow" weight="fill" />
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 block text-[16px] leading-snug font-bold text-yellow">
                {translate(lang, 'helpingTitle')}
              </span>
              <span className="block truncate text-[13px] text-night-text-2">
                Ambulance + first-aid guide
              </span>
            </span>
            <CaretRight className="size-5 text-yellow" weight="bold" />
          </Pressable>
        </m.div>

        <m.div variants={item} className="mt-2.5 empty:hidden">
          <CheckInCard />
        </m.div>

        <m.div
          variants={item}
          className="-mx-4 mt-2.5 flex gap-2 overflow-x-auto px-4 no-scrollbar"
        >
          {[
            {
              label: 'Walk me home',
              Icon: PersonSimpleWalk,
              cls: 'bg-mint',
              onClick: () => {
                setCheckInOpen(true);
              },
            },
            {
              label: 'Practice SOS',
              Icon: Lightning,
              cls: 'bg-sunken',
              onClick: () => {
                setDrillOpen(true);
              },
            },
            {
              label: 'Fake call',
              Icon: PhoneIncoming,
              cls: 'bg-sunken',
              onClick: () => {
                setFakeCallOpen(true);
              },
            },
            {
              label: 'Show my location',
              Icon: MapPin,
              cls: 'bg-sunken',
              onClick: () => {
                setShowLocation(true);
              },
            },
          ].map((c) => (
            <Pressable
              key={c.label}
              onClick={c.onClick}
              className={cn(
                'flex h-11 shrink-0 items-center gap-2 rounded-full pr-4 pl-1.5 text-[14px] font-semibold text-ink-2',
                c.cls
              )}
            >
              <span className="grid size-8 place-items-center rounded-full bg-white">
                <c.Icon className="size-[18px] text-ink" weight="fill" />
              </span>
              {c.label}
            </Pressable>
          ))}
        </m.div>
        <m.p
          variants={item}
          className="mt-2.5 truncate text-center text-[12.5px] text-ink-3"
        >
          {hospital && police
            ? `Nearest ER ${hospital.name} · ${police.name.replace(' Police Station', ' PS')}`
            : 'Crash detection on · SMS backup on'}
        </m.p>
      </m.section>

      <SettingsSheet
        open={settingsOpen}
        onClose={() => {
          setSettingsOpen(false);
        }}
      />
      <CheckInSheet
        open={checkInOpen}
        onClose={() => {
          setCheckInOpen(false);
        }}
      />
      <FakeCallSheet
        open={fakeCallOpen}
        onClose={() => {
          setFakeCallOpen(false);
        }}
      />
    </div>
  );
}
