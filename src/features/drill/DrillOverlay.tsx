import { AnimatePresence, m } from 'motion/react';
import { useEffect, useState } from 'react';
import { ArrowCounterClockwise, Check, Lightning, X } from '@/ui/icons';
import { useEmergency } from '@/app/useEmergency';
import { setDrillOpen, useDrillOpen } from '@/features/drill/drillStore';
import { playCue } from '@/lib/sound';
import { useDarkStatusBar } from '@/shell/statusTone';
import { haptic } from '@/ui/motion';
import { Pressable } from '@/ui/primitives';

type Phase = 'intro' | 'ready' | 'count' | 'done' | 'cancelled';

const STORAGE_KEY = 'saathi.v2.lastDrill';

/**
 * Practice drill — rehearse SOS with zero consequences, timed. Muscle memory built
 * when calm is what people fall back on under stress.
 */
export function DrillOverlay() {
  const open = useDrillOpen();
  const { contacts } = useEmergency();
  const [phase, setPhase] = useState<Phase>('intro');
  const [readyAt, setReadyAt] = useState(0);
  const [took, setTook] = useState(0);
  const [count, setCount] = useState(3);
  useDarkStatusBar(open);

  useEffect(() => {
    if (phase !== 'count') return;
    let c = 3;
    const id = window.setInterval(() => {
      c -= 1;
      haptic(60);
      playCue('tick');
      setCount(c);
      if (c <= 0) {
        window.clearInterval(id);
        setPhase('done');
        playCue('safe');
        try {
          window.localStorage.setItem(STORAGE_KEY, String(Date.now()));
        } catch {
          // ignore
        }
      }
    }, 1000);
    return () => {
      window.clearInterval(id);
    };
  }, [phase]);

  const close = () => {
    setDrillOpen(false);
    window.setTimeout(() => {
      setPhase('intro');
    }, 300);
  };

  const names =
    contacts
      .slice(0, 2)
      .map((c) => c.name.split(' ')[0])
      .join(' & ') || 'your circle';

  return (
    <AnimatePresence>
      {open && (
        <m.div
          className="fixed inset-0 z-[86] flex flex-col overflow-hidden bg-ink px-6 pt-[calc(var(--sat)+16px)] pb-[calc(var(--sab)+20px)] text-white"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-label="Practice drill"
        >
          {/* PRACTICE watermark */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden"
          >
            <span className="font-display -rotate-[24deg] text-[110px] font-extrabold tracking-tight whitespace-nowrap text-white/[0.04]">
              PRACTICE
            </span>
          </div>
          <div className="relative flex items-center justify-between">
            <span className="flex items-center gap-2 rounded-full bg-yellow px-3 py-1.5 text-[13px] font-extrabold tracking-wide text-ink uppercase">
              <Lightning className="size-4" weight="fill" /> Practice · nothing
              is sent
            </span>
            <Pressable
              onClick={close}
              aria-label="Close drill"
              className="grid size-11 place-items-center rounded-full bg-white/10"
            >
              <X className="size-5" weight="bold" />
            </Pressable>
          </div>

          <AnimatePresence mode="wait">
            {phase === 'intro' && (
              <m.div
                key="intro"
                className="relative flex flex-1 flex-col"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
              >
                <div className="flex-1" />
                <h2 className="font-display text-[34px] leading-tight font-extrabold">
                  Let’s practise,
                  <br />
                  <span className="text-yellow">just once.</span>
                </h2>
                <p className="mt-3 text-[17px] leading-relaxed text-night-text-2">
                  People remember what they’ve rehearsed. We’ll time how fast
                  you can send an SOS — and show you how to cancel one.
                </p>
                <Pressable
                  onClick={() => {
                    setPhase('ready');
                    setReadyAt(Date.now());
                  }}
                  className="font-display mt-8 h-[60px] w-full rounded-[14px] bg-yellow text-[18px] font-bold text-ink"
                >
                  Start practice
                </Pressable>
              </m.div>
            )}

            {phase === 'ready' && (
              <m.div
                key="ready"
                className="relative flex flex-1 flex-col items-center justify-center"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
              >
                <p className="mb-8 text-center text-[19px] font-semibold">
                  Imagine you need help. Tap SOS.
                </p>
                <m.button
                  type="button"
                  onClick={() => {
                    setTook(Date.now() - readyAt);
                    setCount(3);
                    setPhase('count');
                    haptic(40);
                  }}
                  whileTap={{ scale: 0.93 }}
                  className="font-display relative grid size-[210px] place-items-center rounded-full text-[56px] font-extrabold"
                  style={{
                    background:
                      'radial-gradient(120% 120% at 30% 18%, #ff7a66 0%, #ef3b2d 42%, #c62a1f 78%)',
                    boxShadow: 'var(--shadow-sos)',
                  }}
                >
                  <span
                    className="absolute inset-0 rounded-full border-2 border-sos/50"
                    style={{ animation: 'var(--animate-ripple)' }}
                  />
                  SOS
                </m.button>
              </m.div>
            )}

            {phase === 'count' && (
              <m.div
                key="count"
                className="relative flex flex-1 flex-col items-center justify-center"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <p className="text-[18px] font-semibold text-night-text-2">
                  Sending (pretend) in
                </p>
                <AnimatePresence mode="popLayout">
                  <m.span
                    key={count}
                    className="font-display text-[140px] leading-none font-extrabold text-yellow tabular"
                    initial={{ y: 40, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -40, opacity: 0 }}
                  >
                    {count}
                  </m.span>
                </AnimatePresence>
                <p className="mt-4 max-w-[280px] text-center text-[15px] text-night-text-2">
                  Tapped by mistake? This is when you’d press Cancel.
                </p>
                <Pressable
                  onClick={() => {
                    setPhase('cancelled');
                    haptic(20);
                  }}
                  className="font-display mt-8 h-[64px] w-full rounded-[16px] bg-white text-[20px] font-bold text-ink"
                >
                  Cancel
                </Pressable>
              </m.div>
            )}

            {(phase === 'done' || phase === 'cancelled') && (
              <m.div
                key="done"
                className="relative flex flex-1 flex-col"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <div className="flex flex-1 flex-col items-center justify-center text-center">
                  <m.span
                    className="grid size-[110px] place-items-center rounded-full bg-yellow text-ink"
                    initial={{ scale: 0.4 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                  >
                    {phase === 'done' ? (
                      <Check className="size-14" weight="bold" />
                    ) : (
                      <ArrowCounterClockwise
                        className="size-12"
                        weight="bold"
                      />
                    )}
                  </m.span>
                  {phase === 'done' ? (
                    <>
                      <h2 className="font-display mt-6 text-[30px] font-extrabold">
                        You did it in{' '}
                        <span className="text-yellow tabular">
                          {(took / 1000).toFixed(1)} s
                        </span>
                      </h2>
                      <p className="mt-2 max-w-[300px] text-[16px] leading-relaxed text-night-text-2">
                        In a real emergency, {names} and the nearest ambulance
                        would now see your live location.
                      </p>
                    </>
                  ) : (
                    <>
                      <h2 className="font-display mt-6 text-[30px] font-extrabold">
                        Cancelled. Nobody was disturbed.
                      </h2>
                      <p className="mt-2 max-w-[300px] text-[16px] leading-relaxed text-night-text-2">
                        Knowing how to cancel makes you confident to press SOS
                        when it matters.
                      </p>
                    </>
                  )}
                </div>
                <div className="grid gap-2.5">
                  <Pressable
                    onClick={close}
                    className="font-display h-[60px] rounded-[14px] bg-yellow text-[18px] font-bold text-ink"
                  >
                    Done
                  </Pressable>
                  <Pressable
                    onClick={() => {
                      setPhase('ready');
                      setReadyAt(Date.now());
                    }}
                    className="h-12 rounded-[14px] text-[16px] font-semibold text-white ring-1 ring-white/20"
                  >
                    Practise again
                  </Pressable>
                </div>
              </m.div>
            )}
          </AnimatePresence>
        </m.div>
      )}
    </AnimatePresence>
  );
}
