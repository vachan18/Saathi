import { m } from 'motion/react';
import { useEffect, useState } from 'react';
import { PersonSimpleWalk, Plus, Check } from '@/ui/icons';
import { useEmergency } from '@/app/useEmergency';
import {
  endCheckIn,
  extendCheckIn,
  promptCheckIn,
  startCheckIn,
  useCheckIn,
} from '@/features/checkin/checkinStore';
import { formatClock } from '@/features/rescue/display';
import { useNow } from '@/hooks/useDeviceStatus';
import { playCue } from '@/lib/sound';
import { haptic } from '@/ui/motion';
import { PopUpModal } from '@/ui/PopUpModal';
import { Pressable, Sheet } from '@/ui/primitives';
import { cn } from '@/utils/cn';
import { showToast } from '@/ui/toastStore';

const DURATIONS = [
  { min: 1, label: '1 min', hint: 'demo' },
  { min: 15, label: '15 min' },
  { min: 30, label: '30 min' },
  { min: 60, label: '1 hour' },
] as const;

/** "Check on me" — choose how long the walk home takes. */
export function CheckInSheet({
  open,
  onClose,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
}) {
  const [minutes, setMinutes] = useState<number>(15);
  const [label, setLabel] = useState('Home');
  return (
    <Sheet open={open} onClose={onClose} title="Safe-walk check-in">
      <p className="-mt-2 text-[15px] leading-relaxed text-ink-3">
        Walking home late? If you don’t tap{' '}
        <b className="text-ink">“I’ve arrived”</b> in time, Saathi asks if
        you’re okay — then alerts your circle with your live location, battery
        and signal.
      </p>
      <label className="mt-5 block">
        <span className="mb-1.5 block text-[14px] font-bold">
          Where are you going?
        </span>
        <input
          value={label}
          onChange={(e) => {
            setLabel(e.target.value.slice(0, 40));
          }}
          className="h-14 w-full rounded-[14px] bg-surface px-4 text-[17px] ring-1 ring-line outline-none focus:ring-2 focus:ring-ink"
        />
      </label>
      <p className="mt-4 mb-2 text-[14px] font-bold">Check on me in</p>
      <div className="grid grid-cols-4 gap-2">
        {DURATIONS.map((d) => (
          <Pressable
            key={d.min}
            onClick={() => {
              setMinutes(d.min);
            }}
            aria-pressed={minutes === d.min}
            className={cn(
              'flex h-16 flex-col items-center justify-center rounded-[14px] text-[16px] font-bold ring-1',
              minutes === d.min
                ? 'bg-ink text-yellow ring-ink'
                : 'bg-surface ring-line'
            )}
          >
            {d.label}
            {'hint' in d && (
              <span className="text-[12px] font-semibold opacity-70">
                {d.hint}
              </span>
            )}
          </Pressable>
        ))}
      </div>
      <Pressable
        onClick={() => {
          startCheckIn(minutes, label || 'my destination');
          showToast(
            `Check-in on · we’ll check on you in ${String(minutes)} min`
          );
          playCue('sent');
          haptic(20);
          onClose();
        }}
        className="font-display mt-5 h-14 w-full rounded-[14px] bg-ink text-[17px] font-bold text-yellow"
      >
        Start check-in
      </Pressable>
    </Sheet>
  );
}

/** Compact live card shown in the home sheet while a check-in runs. */
export function CheckInCard() {
  const { checkIn } = useCheckIn();
  const now = useNow(1000);
  if (!checkIn) return null;
  const left = Math.max(0, checkIn.endsAt - now);
  const pct = left / (checkIn.endsAt - checkIn.startedAt);
  return (
    <m.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-[18px] bg-surface p-3 ring-1 ring-line shadow-card"
    >
      <div className="flex items-center gap-3">
        <span className="relative grid size-11 shrink-0 place-items-center rounded-full bg-ink text-yellow">
          <PersonSimpleWalk className="size-6" weight="fill" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold text-ink">
            Checking in · to {checkIn.label}
          </p>
          <p className="text-[13px] text-ink-3 tabular">
            {formatClock(left)} left · your circle is on standby
          </p>
        </div>
      </div>
      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-sunken">
        <m.div
          className="h-full rounded-full bg-ink"
          animate={{ width: `${String(pct * 100)}%` }}
          transition={{ duration: 0.4 }}
        />
      </div>
      <div className="mt-2.5 grid grid-cols-[1fr_auto] gap-2">
        <Pressable
          onClick={() => {
            endCheckIn();
            playCue('safe');
          }}
          className="flex h-11 items-center justify-center gap-1.5 rounded-[12px] bg-ink text-[15px] font-bold text-yellow"
        >
          <Check className="size-4" weight="bold" /> I’ve arrived
        </Pressable>
        <Pressable
          onClick={() => {
            extendCheckIn(15);
          }}
          className="flex h-11 items-center gap-1 rounded-[12px] bg-surface px-3 text-[14px] font-semibold ring-1 ring-line"
        >
          <Plus className="size-4" weight="bold" /> 15 min
        </Pressable>
      </div>
    </m.div>
  );
}

/** Global watcher: when the timer ends, ask "Everything okay?" — escalate after 60 s. */
export function CheckInWatcher() {
  const { checkIn, prompting, promptedAt: promptAt } = useCheckIn();
  const { triggerSos } = useEmergency();
  const now = useNow(1000);

  useEffect(() => {
    if (checkIn && !prompting && now >= checkIn.endsAt) {
      promptCheckIn();
      haptic([300, 150, 300]);
      playCue('tick');
    }
  }, [checkIn, prompting, now]);

  const escalate = () => {
    endCheckIn();
    triggerSos({
      immediate: true,
      bystanderMode: false,
      emergencyType: 'safety',
    });
  };

  const left =
    promptAt !== null
      ? Math.max(0, 60 - Math.floor((now - promptAt) / 1000))
      : 60;
  useEffect(() => {
    if (prompting && promptAt !== null && left === 0) escalate();
  });

  return (
    <PopUpModal
      open={prompting}
      illustration={
        <span className="relative grid size-20 place-items-center rounded-full bg-sunken">
          <span
            className="absolute inset-0 rounded-full bg-yellow/40"
            style={{ animation: 'var(--animate-pulse-dot)' }}
          />
          <PersonSimpleWalk
            className="relative size-10 text-ink"
            weight="fill"
          />
        </span>
      }
      title="Everything okay?"
      body={
        <>
          Your check-in to{' '}
          <b className="text-ink">{checkIn?.label ?? 'your destination'}</b> has
          ended. We’ll alert your circle in{' '}
          <b className="text-sos tabular">{left}s</b> if we don’t hear from you.
        </>
      }
      primaryLabel="I feel safe"
      onPrimary={() => {
        endCheckIn();
        playCue('safe');
      }}
      secondaryLabel="I need help"
      secondaryTone="danger"
      onSecondary={escalate}
    />
  );
}
