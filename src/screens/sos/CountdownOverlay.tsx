import { AnimatePresence, m } from 'motion/react';
import { useEffect, useRef } from 'react';
import { Ambulance, MapPin, Users, type IconType } from '@/ui/icons';
import { useEmergency } from '@/app/useEmergency';
import { useRescueRuntime } from '@/features/rescue/rescueRuntimeContext';
import { useGuide } from '@/features/voice/useGuide';
import { translate } from '@/lib/copy';
import { playCue } from '@/lib/sound';
import { DEFAULT_COUNTDOWN_SECONDS } from '@/lib/sosStateMachine';
import { SOS_SURFACE_ID } from '@/screens/home/SosButton';
import { useDarkStatusBar } from '@/shell/statusTone';
import { Pressable } from '@/ui/primitives';
import { haptic } from '@/ui/motion';

const R = 104;
const C = 2 * Math.PI * R;

/**
 * 3-second safety net. The SOS orb itself expands to fill the screen
 * (shared-element morph) so cause and effect are unmistakable.
 * Each second lands with a shockwave, a soft tick and a haptic pulse.
 * Cancel is the largest target — accidental taps are the #1 reason people
 * switch SOS features off.
 */
export function CountdownOverlay() {
  const {
    activeIncident,
    cancelSosCountdown,
    confirmSendNow,
    contacts,
    onboarding,
  } = useEmergency();
  const { address, nearby } = useRescueRuntime();
  const say = useGuide();
  const open = activeIncident?.status === 'countdown';
  const remaining = activeIncident?.countdownRemainingSec ?? 0;
  const lang = onboarding.language;
  useDarkStatusBar(open);

  const spokenFor = useRef<string | null>(null);
  useEffect(() => {
    if (activeIncident?.status !== 'countdown') return;
    haptic([60, 40, 60]);
    playCue('tick');
    if (spokenFor.current !== activeIncident.id) {
      spokenFor.current = activeIncident.id;
      say('countdown');
    }
  }, [open, remaining, activeIncident, say]);

  const hospital = nearby?.places.find(
    (p) => p.kind === 'hospital' && p.emergency
  );
  const bystander = activeIncident?.bystanderMode ?? false;
  const rows: { Icon: IconType; text: string }[] = [
    ...(bystander
      ? []
      : [
          {
            Icon: Users,
            text:
              contacts.length > 0
                ? contacts
                    .slice(0, 3)
                    .map((c) => c.name.split(' ')[0])
                    .join(', ')
                : 'Your circle',
          },
        ]),
    {
      Icon: Ambulance,
      text: hospital
        ? `Nearest ambulance · ${hospital.name}`
        : 'Nearest ambulance (108)',
    },
    { Icon: MapPin, text: address?.short ?? 'Your live location' },
  ];

  return (
    <AnimatePresence>
      {open && (
        <m.div
          key="countdown"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="countdown-title"
          className="fixed inset-0 z-[80] flex flex-col overflow-hidden px-6 pt-[calc(var(--sat)+28px)] pb-[calc(var(--sab)+20px)] text-white"
          exit={{
            opacity: 0,
            pointerEvents: 'none',
            transition: { duration: 0.35 },
          }}
        >
          {/* The orb, expanded */}
          <m.div
            layoutId={SOS_SURFACE_ID}
            className="absolute inset-0 -z-10"
            style={{
              borderRadius: 0,
              background:
                'radial-gradient(90% 60% at 50% 40%, #ff5f4c 0%, #e8392b 45%, #b8261b 100%)',
            }}
            transition={{ type: 'spring', stiffness: 260, damping: 30 }}
          />
          {/* Shockwave per second */}
          <AnimatePresence>
            <m.span
              key={`wave-${String(remaining)}`}
              aria-hidden="true"
              className="pointer-events-none absolute top-[42%] left-1/2 -z-10 size-[260px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/50"
              initial={{ scale: 0.9, opacity: 0.8 }}
              animate={{ scale: 3.2, opacity: 0 }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            />
          </AnimatePresence>

          <m.div
            className="relative text-center"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <p
              id="countdown-title"
              className="font-display text-[26px] font-bold"
            >
              {translate(lang, 'countdownTitle')}
            </p>
            <p className="mt-1 text-[16px] font-semibold text-white">
              {bystander
                ? 'Ambulance to this spot'
                : 'Stay with me. Help is seconds away.'}
            </p>
          </m.div>

          <div className="relative mt-6 flex flex-1 flex-col items-center justify-center">
            <m.div
              className="relative grid size-[240px] place-items-center"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{
                type: 'spring',
                stiffness: 300,
                damping: 22,
                delay: 0.1,
              }}
            >
              <svg
                className="absolute inset-0 -rotate-90"
                viewBox="0 0 240 240"
                aria-hidden="true"
              >
                <circle
                  cx="120"
                  cy="120"
                  r={R}
                  fill="none"
                  stroke="rgb(255 255 255 / .18)"
                  strokeWidth="10"
                />
                <m.circle
                  cx="120"
                  cy="120"
                  r={R}
                  fill="none"
                  stroke="white"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={C}
                  initial={{ strokeDashoffset: 0 }}
                  animate={{ strokeDashoffset: C }}
                  transition={{
                    duration: DEFAULT_COUNTDOWN_SECONDS,
                    ease: 'linear',
                  }}
                />
              </svg>
              <AnimatePresence mode="popLayout">
                <m.span
                  key={remaining}
                  className="font-display text-[124px] leading-none font-extrabold tabular"
                  initial={{
                    y: 60,
                    scale: 1.3,
                    opacity: 0,
                    filter: 'blur(10px)',
                  }}
                  animate={{ y: 0, scale: 1, opacity: 1, filter: 'blur(0px)' }}
                  exit={{ y: -50, scale: 0.6, opacity: 0, filter: 'blur(8px)' }}
                  transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                  aria-live="assertive"
                >
                  {remaining}
                </m.span>
              </AnimatePresence>
            </m.div>

            <ul className="mt-6 w-full space-y-2.5 text-[16px]">
              {rows.map((row, i) => (
                <m.li
                  key={row.text}
                  className="flex items-center gap-3 rounded-2xl bg-white/14 px-4 py-3 ring-1 ring-white/15 backdrop-blur-sm"
                  initial={{ opacity: 0, x: -24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    delay: 0.3 + i * 0.09,
                    type: 'spring',
                    stiffness: 300,
                    damping: 26,
                  }}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/22">
                    <row.Icon className="size-5" weight="fill" />
                  </span>
                  <span className="line-clamp-2 min-w-0 leading-snug font-semibold">
                    {row.text}
                  </span>
                </m.li>
              ))}
            </ul>
          </div>

          <m.div
            className="relative mt-6 space-y-3"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: 0.35,
              type: 'spring',
              stiffness: 260,
              damping: 26,
            }}
          >
            <Pressable
              onClick={() => {
                haptic(20);
                cancelSosCountdown();
              }}
              className="font-display h-[68px] w-full rounded-[22px] bg-white text-[22px] font-bold text-sos-deep shadow-[0_12px_30px_-12px_rgb(0_0_0/.4)]"
            >
              {translate(lang, 'cancel')}
            </Pressable>
            <Pressable
              onClick={() => {
                haptic([30, 30, 30]);
                confirmSendNow();
              }}
              className="h-12 w-full rounded-[18px] text-[17px] font-semibold text-white underline decoration-white/50 underline-offset-4"
            >
              {translate(lang, 'sendNow')}
            </Pressable>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
