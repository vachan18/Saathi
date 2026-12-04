import { AnimatePresence, m } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import {
  Microphone,
  Phone,
  PhoneDisconnect,
  SpeakerHigh,
  SquaresFour,
} from '@/ui/icons';
import { useEmergency } from '@/app/useEmergency';
import {
  endFakeCall,
  scheduleFakeCall,
  useFakeCall,
} from '@/features/fakecall/fakeCallStore';
import { formatClock } from '@/features/rescue/display';
import { speakText } from '@/features/safety/speakLocation';
import { useNow } from '@/hooks/useDeviceStatus';
import { useDarkStatusBar } from '@/shell/statusTone';
import { Avatar, Pressable, Sheet } from '@/ui/primitives';
import { showToast } from '@/ui/toastStore';
import { cn } from '@/utils/cn';

type WindowWithWebkitAudio = Window & {
  webkitAudioContext?: typeof AudioContext;
};

/** Classic dual-tone ring: 2 × 0.4 s bursts, 2 s gap. */
function useRingtone(active: boolean) {
  useEffect(() => {
    if (!active) return;
    let ctx: AudioContext | null = null;
    try {
      const Ctor =
        (window.AudioContext as typeof AudioContext | undefined) ??
        (window as WindowWithWebkitAudio).webkitAudioContext;
      if (Ctor) ctx = new Ctor();
    } catch {
      ctx = null;
    }
    const ring = () => {
      try {
        if ('vibrate' in navigator) navigator.vibrate([400, 200, 400]);
      } catch {
        // unsupported
      }
      if (!ctx) return;
      for (const start of [0, 0.6]) {
        for (const f of [400, 450]) {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.frequency.value = f;
          g.gain.setValueAtTime(0.0001, ctx.currentTime + start);
          g.gain.exponentialRampToValueAtTime(
            0.12,
            ctx.currentTime + start + 0.03
          );
          g.gain.setValueAtTime(0.12, ctx.currentTime + start + 0.37);
          g.gain.exponentialRampToValueAtTime(
            0.0001,
            ctx.currentTime + start + 0.4
          );
          o.connect(g).connect(ctx.destination);
          o.start(ctx.currentTime + start);
          o.stop(ctx.currentTime + start + 0.42);
        }
      }
    };
    ring();
    const id = window.setInterval(ring, 3000);
    return () => {
      window.clearInterval(id);
      void ctx?.close();
    };
  }, [active]);
}

/**
 * Fake call — a believable way out of an uncomfortable or unsafe situation
 * ("Sorry, my son is calling"). Realistic ring, vibration, and a voice on the
 * line once answered.
 */
export function FakeCallOverlay() {
  const call = useFakeCall();
  const now = useNow(250);
  const [answeredAt, setAnsweredAt] = useState<number | null>(null);
  const ringing = call !== null && now >= call.ringAt && answeredAt === null;
  const inCall = call !== null && answeredAt !== null;
  useRingtone(ringing);
  useDarkStatusBar(ringing || inCall);
  const spoke = useRef(false);

  const finish = () => {
    endFakeCall();
    setAnsweredAt(null);
    spoke.current = false;
    window.speechSynthesis.cancel();
  };

  useEffect(() => {
    if (inCall && !spoke.current) {
      spoke.current = true;
      window.setTimeout(() => {
        speakText(
          `Hello? Where are you right now? I'm coming to pick you up. Stay on the phone with me, okay?`
        );
      }, 900);
    }
  }, [inCall]);

  return (
    <AnimatePresence>
      {call && (ringing || inCall) && (
        <m.div
          key="fakecall"
          className="fixed inset-0 z-[95] flex flex-col items-center text-white"
          style={{
            background:
              'radial-gradient(120% 80% at 50% 0%, #3a3d4a 0%, #1a1c24 60%, #0f1015 100%)',
          }}
          initial={{ y: '-100%' }}
          animate={{ y: 0 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
          transition={{ type: 'spring', stiffness: 220, damping: 30 }}
          role="dialog"
          aria-label={`Incoming call from ${call.caller}`}
        >
          <div className="mt-[calc(var(--sat)+48px)] flex flex-col items-center">
            <p className="text-[16px] text-white/70">
              {answeredAt !== null ? formatClock(now - answeredAt) : 'mobile'}
            </p>
            <h2 className="font-display mt-1 text-[34px] font-semibold">
              {call.caller}
            </h2>
            <div className="relative mt-10 grid place-items-center">
              {ringing &&
                [0, 1].map((i) => (
                  <span
                    key={i}
                    className="absolute size-[120px] rounded-full border-2 border-white/30"
                    style={{
                      animation: 'var(--animate-ripple)',
                      animationDelay: `${String(i * 1.2)}s`,
                    }}
                  />
                ))}
              <Avatar name={call.caller} size={120} />
            </div>
          </div>
          <div className="flex-1" />
          {ringing ? (
            <div className="mb-[calc(var(--sab)+56px)] grid w-full grid-cols-2 px-12">
              <div className="flex flex-col items-center gap-2">
                <Pressable
                  onClick={finish}
                  aria-label="Decline"
                  className="grid size-[76px] place-items-center rounded-full bg-[#ff3b30]"
                >
                  <PhoneDisconnect className="size-9" weight="fill" />
                </Pressable>
                <span className="text-[14px]">Decline</span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <Pressable
                  onClick={() => {
                    setAnsweredAt(Date.now());
                  }}
                  aria-label="Accept"
                  className="grid size-[76px] place-items-center rounded-full bg-[#34c759]"
                >
                  {/* the icon wiggles; the target stays still */}
                  <m.span
                    className="grid place-items-center"
                    animate={{ rotate: [0, -14, 14, -10, 10, 0] }}
                    transition={{
                      duration: 0.9,
                      repeat: Infinity,
                      repeatDelay: 0.8,
                    }}
                  >
                    <Phone className="size-9" weight="fill" />
                  </m.span>
                </Pressable>
                <span className="text-[14px]">Accept</span>
              </div>
            </div>
          ) : (
            <div className="mb-[calc(var(--sab)+48px)] flex w-full flex-col items-center px-10">
              <div className="grid w-full grid-cols-3 gap-6">
                {[
                  { Icon: Microphone, label: 'mute' },
                  { Icon: SquaresFour, label: 'keypad' },
                  { Icon: SpeakerHigh, label: 'speaker' },
                ].map((b) => (
                  <div
                    key={b.label}
                    className="flex flex-col items-center gap-2"
                  >
                    <span className="grid size-[70px] place-items-center rounded-full bg-white/15">
                      <b.Icon className="size-8" weight="fill" />
                    </span>
                    <span className="text-[13px] text-white/80">{b.label}</span>
                  </div>
                ))}
              </div>
              <Pressable
                onClick={finish}
                aria-label="End call"
                className="mt-10 grid size-[76px] place-items-center rounded-full bg-[#ff3b30]"
              >
                <PhoneDisconnect className="size-9" weight="fill" />
              </Pressable>
            </div>
          )}
        </m.div>
      )}
    </AnimatePresence>
  );
}

const DELAYS = [
  { s: 5, label: 'In 5 s' },
  { s: 30, label: 'In 30 s' },
  { s: 120, label: 'In 2 min' },
] as const;

export function FakeCallSheet({
  open,
  onClose,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
}) {
  const { contacts } = useEmergency();
  const callers = ['Amma', ...contacts.map((c) => c.name)].slice(0, 4);
  const [caller, setCaller] = useState(callers[1] ?? 'Amma');
  const [delay, setDelay] = useState<number>(5);
  return (
    <Sheet open={open} onClose={onClose} title="Fake call">
      <p className="-mt-2 text-[15px] leading-relaxed text-ink-3">
        Feeling unsafe or stuck in an uncomfortable situation? Get a realistic
        incoming call — a polite excuse to leave. Lock your phone; it will ring.
      </p>
      <p className="mt-5 mb-2 text-[14px] font-bold">Who’s calling</p>
      <div className="flex flex-wrap gap-2">
        {callers.map((c) => (
          <Pressable
            key={c}
            onClick={() => {
              setCaller(c);
            }}
            aria-pressed={caller === c}
            className={cn(
              'h-11 rounded-full px-4 text-[15px] font-semibold ring-1',
              caller === c
                ? 'bg-ink text-yellow ring-ink'
                : 'bg-surface ring-line'
            )}
          >
            {c}
          </Pressable>
        ))}
      </div>
      <p className="mt-5 mb-2 text-[14px] font-bold">When</p>
      <div className="grid grid-cols-3 gap-2">
        {DELAYS.map((d) => (
          <Pressable
            key={d.s}
            onClick={() => {
              setDelay(d.s);
            }}
            aria-pressed={delay === d.s}
            className={cn(
              'h-12 rounded-[14px] text-[15px] font-bold ring-1',
              delay === d.s
                ? 'bg-ink text-yellow ring-ink'
                : 'bg-surface ring-line'
            )}
          >
            {d.label}
          </Pressable>
        ))}
      </div>
      <Pressable
        onClick={() => {
          scheduleFakeCall(caller, delay);
          showToast(
            `${caller} will call you in ${delay < 60 ? `${String(delay)} s` : `${String(delay / 60)} min`}`
          );
          onClose();
        }}
        className="font-display mt-6 h-14 w-full rounded-[14px] bg-ink text-[17px] font-bold text-yellow"
      >
        Schedule call
      </Pressable>
    </Sheet>
  );
}
