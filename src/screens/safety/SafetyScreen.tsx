import { m, stagger as staggerDelay, type Variants } from 'motion/react';
import { useState } from 'react';
import {
  CaretRight,
  MapPin,
  PhoneIncoming,
  CarProfile,
  ChatText,
  DeviceMobile,
  Lightning,
  PersonSimpleWalk,
  PhoneCall,
  SlidersHorizontal,
  Sparkle,
  Translate,
} from '@/ui/icons';
import { useNavigate } from 'react-router-dom';
import { useEmergency } from '@/app/useEmergency';
import { CheckInCard, CheckInSheet } from '@/features/checkin/CheckIn';
import { useCheckIn } from '@/features/checkin/checkinStore';
import { setDrillOpen } from '@/features/drill/drillStore';
import { FakeCallSheet } from '@/features/fakecall/FakeCall';
import { setShowLocation } from '@/features/safety/showLocationStore';
import { SUPPORTED_LANGUAGES } from '@/lib/i18n';
import { setPrefs, usePrefs } from '@/lib/prefs';
import { SettingsSheet } from '@/screens/settings/SettingsSheet';
import { Pressable, SectionLabel, ToggleRow } from '@/ui/primitives';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { cn } from '@/utils/cn';

const list: Variants = {
  hidden: {},
  show: { transition: { delayChildren: staggerDelay(0.05) } },
};
const row: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.32, ease: [0.1, 0.4, 0.4, 0.9] },
  },
};

function lastDrillLabel(): string {
  try {
    const raw = window.localStorage.getItem('saathi.v2.lastDrill');
    if (!raw) return 'Never practised — takes 30 seconds';
    const days = Math.floor((Date.now() - Number(raw)) / 86_400_000);
    return days === 0
      ? 'Practised today ✓'
      : `Last practised ${String(days)} day${days === 1 ? '' : 's'} ago`;
  } catch {
    return 'Takes 30 seconds';
  }
}

/** Safety tab: everything that prevents or prepares for an emergency. */
export function SafetyScreen() {
  const navigate = useNavigate();
  const prefs = usePrefs();
  const { onboarding, setLanguage, accessibility, setAccessibility } =
    useEmergency();
  const { checkIn } = useCheckIn();
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [fakeCallOpen, setFakeCallOpen] = useState(false);
  const protections = [
    prefs.crashDetection,
    true,
    prefs.shakeToSos,
    prefs.voiceGuidance,
  ].filter(Boolean).length;

  return (
    <div className="flex h-full flex-col bg-paper">
      <ScreenHeader
        title="Safety"
        subtitle={`${String(protections)} of 4 protections on`}
        back={false}
      />
      <m.div
        className="flex-1 overflow-y-auto px-4 pt-4 pb-[calc(var(--sab)+96px)] no-scrollbar"
        variants={list}
        initial="hidden"
        animate="show"
      >
        {/* Prepare */}
        <m.div variants={row} className="grid grid-cols-2 gap-2.5">
          {checkIn ? (
            <div className="col-span-2">
              <CheckInCard />
            </div>
          ) : (
            <Pressable
              onClick={() => {
                setCheckInOpen(true);
              }}
              className="flex min-h-[132px] flex-col rounded-[20px] bg-surface p-4 text-left ring-1 ring-line"
            >
              <span className="grid size-11 place-items-center rounded-[14px] bg-ink text-yellow">
                <PersonSimpleWalk className="size-6" weight="fill" />
              </span>
              <span className="mt-auto pt-3">
                <span className="block text-[16px] font-bold leading-tight">
                  Walk me home
                </span>
                <span className="mt-0.5 block text-[13px] leading-snug text-ink-3">
                  We check on you if you don’t arrive
                </span>
              </span>
            </Pressable>
          )}
          <Pressable
            onClick={() => {
              setDrillOpen(true);
            }}
            className={cn(
              'flex min-h-[132px] flex-col rounded-[20px] bg-surface p-4 text-left ring-1 ring-line',
              checkIn && 'col-span-2 min-h-0 flex-row items-center gap-3'
            )}
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-ink text-yellow">
              <Lightning className="size-6" weight="fill" />
            </span>
            <span className={cn(!checkIn && 'mt-auto pt-3')}>
              <span className="block text-[16px] font-bold leading-tight">
                Practice SOS
              </span>
              <span className="mt-0.5 block text-[13px] leading-snug text-ink-3">
                {lastDrillLabel()}
              </span>
            </span>
          </Pressable>
        </m.div>

        <m.div variants={row}>
          <Pressable
            onClick={() => {
              void navigate('/nearby#helplines');
            }}
            className="mt-2.5 flex w-full items-center gap-3 rounded-[18px] bg-surface p-3.5 text-left ring-1 ring-line"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-ink text-yellow">
              <PhoneCall className="size-6" weight="fill" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-bold">Helplines</span>
              <span className="block truncate text-[13px] text-ink-3">
                112 · 108 · 181 · 1091 · 14567 · 14416
              </span>
            </span>
            <CaretRight className="size-5 text-ink-3" weight="bold" />
          </Pressable>
        </m.div>

        {/* Feeling unsafe */}
        <m.div variants={row}>
          <SectionLabel className="mt-6">Feeling unsafe?</SectionLabel>
          <div className="grid grid-cols-2 gap-2.5">
            <Pressable
              onClick={() => {
                setFakeCallOpen(true);
              }}
              className="flex min-h-[120px] flex-col rounded-[20px] bg-surface p-4 text-left ring-1 ring-line"
            >
              <span className="grid size-11 place-items-center rounded-[14px] bg-ink text-yellow">
                <PhoneIncoming className="size-6" weight="fill" />
              </span>
              <span className="mt-auto pt-3">
                <span className="block text-[16px] leading-tight font-bold">
                  Fake call
                </span>
                <span className="mt-0.5 block text-[13px] leading-snug text-ink-3">
                  A polite excuse to leave
                </span>
              </span>
            </Pressable>
            <Pressable
              onClick={() => {
                setShowLocation(true);
              }}
              className="flex min-h-[120px] flex-col rounded-[20px] bg-surface p-4 text-left ring-1 ring-line"
            >
              <span className="grid size-11 place-items-center rounded-[14px] bg-ink text-yellow">
                <MapPin className="size-6" weight="fill" />
              </span>
              <span className="mt-auto pt-3">
                <span className="block text-[16px] leading-tight font-bold">
                  Show my location
                </span>
                <span className="mt-0.5 block text-[13px] leading-snug text-ink-3">
                  When you can’t speak or explain
                </span>
              </span>
            </Pressable>
          </div>
        </m.div>

        {/* Protections */}
        <m.div variants={row}>
          <SectionLabel className="mt-6">Always-on protection</SectionLabel>
          <div className="divide-y divide-line rounded-[20px] bg-surface px-4 ring-1 ring-line">
            <ToggleRow
              icon={<CarProfile className="size-5" weight="fill" />}
              label="Crash & fall detection"
              description="Asks “Are you OK?” after a hard impact"
              checked={prefs.crashDetection}
              onChange={(v) => {
                setPrefs({ crashDetection: v });
              }}
            />
            <ToggleRow
              icon={<DeviceMobile className="size-5" weight="fill" />}
              label="Shake to send SOS"
              description="Shake hard three times"
              checked={prefs.shakeToSos}
              onChange={(v) => {
                setPrefs({ shakeToSos: v });
              }}
            />
            <ToggleRow
              icon={<ChatText className="size-5" weight="fill" />}
              label="SMS backup"
              description="Location by text when there’s no internet"
              checked
              onChange={() => undefined}
            />
          </div>
        </m.div>

        {/* Language */}
        <m.div variants={row}>
          <SectionLabel className="mt-6">
            <span className="inline-flex items-center gap-1.5">
              <Translate className="size-4" weight="bold" /> Language
            </span>
          </SectionLabel>
          <div className="grid grid-cols-3 gap-2">
            {SUPPORTED_LANGUAGES.map((l) => (
              <Pressable
                key={l.code}
                onClick={() => {
                  setLanguage(l.code);
                }}
                aria-pressed={onboarding.language === l.code}
                className={cn(
                  'h-12 truncate rounded-[14px] px-2 text-[15px] font-semibold ring-1',
                  onboarding.language === l.code
                    ? 'bg-ink text-yellow ring-ink'
                    : 'bg-surface ring-line'
                )}
              >
                {l.nativeName}
              </Pressable>
            ))}
          </div>
        </m.div>

        {/* Accessibility */}
        <m.div variants={row}>
          <SectionLabel className="mt-6">Made for everyone</SectionLabel>
          <div className="divide-y divide-line rounded-[20px] bg-surface px-4 ring-1 ring-line">
            <ToggleRow
              icon={<Sparkle className="size-5" weight="fill" />}
              label="Simple mode"
              description="One giant SOS and two call buttons — for elders"
              checked={prefs.simpleMode}
              onChange={(v) => {
                setPrefs({ simpleMode: v });
              }}
            />
            <ToggleRow
              icon={<span className="text-[15px] font-extrabold">Aa</span>}
              label="Larger text"
              checked={accessibility.largeText}
              onChange={(v) => {
                setAccessibility({ ...accessibility, largeText: v });
              }}
            />
          </div>
        </m.div>

        <m.div variants={row}>
          <Pressable
            onClick={() => {
              setSettingsOpen(true);
            }}
            className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-[14px] bg-ink text-[16px] font-bold text-yellow"
          >
            <SlidersHorizontal className="size-5" weight="bold" /> All settings
            & demo controls
          </Pressable>
        </m.div>
      </m.div>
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
      <SettingsSheet
        open={settingsOpen}
        onClose={() => {
          setSettingsOpen(false);
        }}
      />
    </div>
  );
}
