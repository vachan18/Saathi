import { AnimatePresence, m } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { CarProfile, Check, Siren } from '@/ui/icons';
import { useEmergency } from '@/app/useEmergency';
import { resolveImpact, useImpactCheck } from '@/features/impact/impactStore';
import { useGuide } from '@/features/voice/useGuide';
import { playCue } from '@/lib/sound';
import { useDarkStatusBar } from '@/shell/statusTone';
import { HoldButton, Pressable } from '@/ui/primitives';
import { haptic } from '@/ui/motion';

const WINDOW_S = 15;
const R = 118;
const C = 2 * Math.PI * R;

/**
 * "Are you OK?" — shown after a detected crash or hard fall.
 * If the person can't respond, help is sent automatically: the case where
 * a one-tap SOS is impossible because the user is unconscious.
 */
export function ImpactOverlay() {
  const check = useImpactCheck();
  const { triggerSos, activeIncident } = useEmergency();
  const say = useGuide();
  const [left, setLeft] = useState(WINDOW_S);
  const firedFor = useRef<number | null>(null);
  useDarkStatusBar(Boolean(check));

  useEffect(() => {
    if (!check) return;
    say('impact');
    haptic([300, 150, 300, 150, 300]);
    const id = window.setInterval(() => {
      const remaining = Math.max(
        0,
        WINDOW_S - Math.floor((Date.now() - check.startedAt) / 1000)
      );
      setLeft(remaining);
      if (remaining > 0) {
        haptic(80);
        playCue('tick');
      }
    }, 250);
    return () => {
      window.clearInterval(id);
    };
  }, [check, say]);

  const sendHelp = () => {
    if (!check || firedFor.current === check.id) return;
    firedFor.current = check.id;
    resolveImpact();
    if (!activeIncident)
      triggerSos({
        immediate: true,
        bystanderMode: false,
        emergencyType: 'accident',
      });
  };

  useEffect(() => {
    if (check && left === 0) sendHelp();
  });

  return (
    <AnimatePresence>
      {check && (
        <m.div
          key={check.id}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="impact-title"
          className="fixed inset-0 z-[85] flex flex-col bg-night px-6 pt-[calc(var(--sat)+28px)] pb-[calc(var(--sab)+20px)] text-white"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <m.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            animate={{ opacity: [0.35, 0.7, 0.35] }}
            transition={{ duration: 1.6, repeat: Infinity }}
            style={{
              background:
                'radial-gradient(70% 45% at 50% 38%, rgb(239 59 45 / .45), transparent 70%)',
            }}
          />
          <m.p
            className="relative flex items-center justify-center gap-2 text-[13px] font-bold tracking-[0.12em] text-warn uppercase"
            initial={{ y: -10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
          >
            <CarProfile className="size-5" weight="fill" />{' '}
            {check.source === 'demo'
              ? 'Crash detected (demo)'
              : 'Possible crash or fall'}
          </m.p>
          <m.h1
            id="impact-title"
            className="font-display relative mt-3 text-center text-[40px] leading-tight font-bold"
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
          >
            Are you OK?
          </m.h1>
          <p className="relative mt-2 text-center text-[17px] text-night-text-2">
            We felt a hard impact ({check.peakG.toFixed(1)} g). If you don’t
            respond, Saathi will call for help.
          </p>

          <div className="relative grid flex-1 place-items-center">
            <div className="relative grid size-[270px] place-items-center">
              <svg
                className="absolute inset-0 -rotate-90"
                viewBox="0 0 270 270"
                aria-hidden="true"
              >
                <circle
                  cx="135"
                  cy="135"
                  r={R}
                  fill="none"
                  stroke="rgb(255 255 255 / .1)"
                  strokeWidth="12"
                />
                <m.circle
                  cx="135"
                  cy="135"
                  r={R}
                  fill="none"
                  stroke="#ef3b2d"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={C}
                  initial={{ strokeDashoffset: 0 }}
                  animate={{ strokeDashoffset: C }}
                  transition={{ duration: WINDOW_S, ease: 'linear' }}
                />
              </svg>
              <span className="flex flex-col items-center">
                <AnimatePresence mode="popLayout">
                  <m.span
                    key={left}
                    className="font-display text-[96px] leading-none font-extrabold tabular"
                    initial={{ y: 30, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -30, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  >
                    {left}
                  </m.span>
                </AnimatePresence>
                <span className="mt-1 text-[15px] font-semibold text-night-text-2">
                  seconds to respond
                </span>
              </span>
            </div>
          </div>

          <div className="relative space-y-3">
            <HoldButton
              label="I’m OK"
              holdingLabel="Keep holding…"
              ariaLabel="Hold to confirm you are OK"
              durationMs={900}
              onComplete={() => {
                playCue('safe');
                resolveImpact();
              }}
              className="font-display h-[70px] w-full rounded-[24px] bg-white text-[24px] font-bold text-ink"
              fillClassName="bg-safe/30"
              icon={<Check className="size-6 text-safe" weight="bold" />}
            />
            <Pressable
              onClick={sendHelp}
              className="font-display flex h-[60px] w-full items-center justify-center gap-2 rounded-[20px] bg-sos text-[19px] font-bold text-white"
            >
              <Siren className="size-6" weight="fill" /> Get help now
            </Pressable>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
