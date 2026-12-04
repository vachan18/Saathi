import { AnimatePresence, m } from 'motion/react';
import { useState, type ReactNode } from 'react';
import {
  Ambulance,
  Check,
  ChevronRight,
  Droplet,
  HandHeart,
  Phone,
  Scale,
  Timer,
  Volume2,
  VolumeX,
} from '@/ui/icons';
import { useNavigate } from 'react-router-dom';
import { useEmergency } from '@/app/useEmergency';
import { useMetronome } from '@/features/firstaid/useMetronome';
import { useRescueRuntime } from '@/features/rescue/rescueRuntimeContext';
import { formatClock } from '@/features/rescue/display';
import { useGuide } from '@/features/voice/useGuide';
import { useNow } from '@/hooks/useDeviceStatus';
import { VoiceCaption } from '@/ui/VoiceCaption';
import { ScreenHeader } from '@/ui/ScreenHeader';
import { recommendCare } from '@/lib/geo/specialty';
import { CareCard } from '@/screens/live/CareCard';
import { CrowdRoles } from '@/screens/bystander/CrowdRoles';
import { formatEta } from '@/lib/geo/geoMath';
import { Pressable } from '@/ui/primitives';
import { haptic } from '@/ui/motion';
import { cn } from '@/utils/cn';

type Step =
  | 'responsive'
  | 'breathing'
  | 'bleeding'
  | 'cpr'
  | 'recovery'
  | 'pressure'
  | 'comfort';

const GUIDE: Record<
  'recovery' | 'pressure' | 'comfort',
  { title: string; steps: string[]; say: string }
> = {
  recovery: {
    title: 'Put them in the recovery position',
    steps: [
      'Kneel beside them. Place the arm nearest you at a right angle.',
      'Bring the far arm across the chest, back of hand to their cheek.',
      'Bend the far knee up and gently roll them towards you onto their side.',
      'Tilt the head back slightly so they can breathe. Keep watching their breathing.',
    ],
    say: 'Roll them gently onto their side and tilt the head back. Keep watching their breathing.',
  },
  pressure: {
    title: 'Stop the bleeding',
    steps: [
      'Press hard on the wound with a clean cloth, dupatta or your palm.',
      'Don’t lift to check. If blood soaks through, add more cloth on top.',
      'If it’s an arm or leg, raise it above the heart while pressing.',
      'Keep pressing until the ambulance team takes over.',
    ],
    say: 'Press hard on the wound with a cloth and do not let go.',
  },
  comfort: {
    title: 'Keep them safe & still',
    steps: [
      'Road accident? Don’t move them or remove a helmet unless there’s fire or traffic danger.',
      'Switch on hazard lights / wave traffic away from the spot.',
      'Don’t give food or water. Keep them warm and talk to them calmly.',
      'Note the vehicle number if someone drove away. You don’t have to stay for police.',
    ],
    say: 'Keep them still and talk to them calmly. Do not give water.',
  },
};

export function BystanderScreen() {
  const navigate = useNavigate();
  const { activeIncident, triggerSos } = useEmergency();
  const say = useGuide();
  const [step, setStep] = useState<Step>('responsive');
  // Any live SOS (own or bystander) means help is already dispatched → go straight to guidance.
  const sent = activeIncident?.status === 'active';
  const counting = activeIncident?.status === 'countdown';

  const go = (next: Step) => {
    haptic(12);
    setStep(next);
    if (
      next === 'cpr' ||
      next === 'recovery' ||
      next === 'pressure' ||
      next === 'comfort'
    )
      say(next);
  };

  return (
    <div className="flex h-full flex-col bg-paper">
      <ScreenHeader
        title="Helping someone"
        subtitle={
          sent ? 'Help is on the way — follow the steps' : 'Bystander mode'
        }
        onBack={() => {
          if (step !== 'responsive' && sent) setStep('responsive');
          else void navigate('/');
        }}
        right={
          <a
            href="tel:108"
            className="mr-2 flex h-10 items-center gap-1.5 rounded-full bg-yellow px-3.5 text-[15px] font-bold text-ink"
          >
            <Phone className="size-4" weight="fill" /> 108
          </a>
        }
      />

      <div className="flex-1 overflow-y-auto px-4 pt-4 pb-[calc(var(--sab)+20px)] no-scrollbar">
        {!sent ? (
          <SendFirst
            counting={counting}
            onSend={() => {
              triggerSos({
                immediate: true,
                bystanderMode: true,
                emergencyType: 'accident',
              });
              say('bystanderStart');
            }}
          />
        ) : (
          <>
            <AmbulanceStrip />
            <GoldenHour />
            <BystanderCare />
            <VoiceCaption tone="light" className="mt-2.5" />
            <AnimatePresence mode="wait">
              <m.div
                key={step}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="mt-4"
              >
                {step === 'responsive' && (
                  <Question
                    n={1}
                    q="Are they awake and responding?"
                    hint="Tap their shoulders and ask loudly, “Are you okay?”"
                    onYes={() => {
                      go('bleeding');
                    }}
                    onNo={() => {
                      go('breathing');
                    }}
                  />
                )}
                {step === 'breathing' && (
                  <Question
                    n={2}
                    q="Are they breathing normally?"
                    hint="Look at the chest for 10 seconds. Gasping is NOT normal breathing."
                    onYes={() => {
                      go('recovery');
                    }}
                    onNo={() => {
                      go('cpr');
                    }}
                  />
                )}
                {step === 'bleeding' && (
                  <Question
                    n={2}
                    q="Are they bleeding heavily?"
                    hint="Blood pooling, spurting, or soaking through clothes."
                    onYes={() => {
                      go('pressure');
                    }}
                    onNo={() => {
                      go('comfort');
                    }}
                  />
                )}
                {step === 'cpr' && <CprCoach />}
                {(step === 'recovery' ||
                  step === 'pressure' ||
                  step === 'comfort') && <Guide key={step} g={GUIDE[step]} />}
              </m.div>
            </AnimatePresence>
            <CrowdRoles />
            <GoodSamaritan compact />
          </>
        )}
      </div>
    </div>
  );
}

function SendFirst({
  onSend,
  counting,
}: {
  readonly onSend: () => void;
  readonly counting: boolean;
}) {
  return (
    <div className="pt-2">
      <h1 className="font-display text-[32px] leading-[1.1] font-bold">
        Get an ambulance <span className="text-sos">here, now.</span>
      </h1>
      <p className="mt-3 text-[16.5px] leading-relaxed text-ink-2">
        We’ll send your exact location to 108 and nearby responders, then guide
        you step by step. You don’t need to know first aid.
      </p>
      <m.button
        type="button"
        onClick={() => {
          haptic(40);
          onSend();
        }}
        disabled={counting}
        whileTap={{ scale: 0.97 }}
        className="font-display relative mt-6 flex h-[84px] w-full items-center justify-center gap-3 overflow-hidden rounded-[26px] bg-sos text-[23px] font-bold text-white shadow-[var(--shadow-sos)]"
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent"
        />
        <Ambulance className="relative size-7" />
        <span className="relative">Send ambulance here</span>
      </m.button>
      <p className="mt-2.5 text-center text-[13.5px] text-ink-3">
        One tap. No forms, no login.
      </p>
      <GoodSamaritan />
    </div>
  );
}

function GoodSamaritan({ compact = false }: { readonly compact?: boolean }) {
  return (
    <section
      aria-label="Legal protection for helpers"
      className={cn(
        'mt-6 rounded-[22px] bg-help-soft p-4 ring-1 ring-help/15',
        compact && 'mt-5 mb-2'
      )}
    >
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-ink text-yellow">
          <Scale className="size-5" />
        </span>
        <div>
          <p className="font-display text-[17px] font-bold text-ink">
            You’re protected by law
          </p>
          <p className="mt-1 text-[14.5px] leading-relaxed text-ink-2">
            India’s Good Samaritan law (Sec. 134A, Motor Vehicles Act) means you{' '}
            <b className="font-semibold text-ink">can’t be held liable</b>,
            don’t have to give your name, and the hospital{' '}
            <b className="font-semibold text-ink">can’t make you pay or wait</b>
            .
          </p>
        </div>
      </div>
    </section>
  );
}

function BystanderCare() {
  const { nearby } = useRescueRuntime();
  const rec = recommendCare('accident', nearby?.places ?? []);
  return rec ? <CareCard rec={rec} tone="light" /> : null;
}

function GoldenHour() {
  const { activeIncident } = useEmergency();
  const now = useNow(1000);
  if (!activeIncident) return null;
  const left = Math.max(0, 60 * 60 * 1000 - (now - activeIncident.triggeredAt));
  const pct = left / (60 * 60 * 1000);
  return (
    <div className="mt-2.5 flex items-center gap-3 rounded-[18px] bg-warn-soft px-3.5 py-2.5 ring-1 ring-warn/30">
      <Timer className="size-5 shrink-0 text-ink" weight="fill" />
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline justify-between text-[14px] font-semibold text-ink">
          Golden hour
          <span className="font-mono text-[14px] tabular">
            {formatClock(left)}
          </span>
        </p>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-warn/25">
          <m.div
            className="h-full rounded-full bg-ink"
            animate={{ width: `${String(pct * 100)}%` }}
          />
        </div>
        <p className="mt-1 text-[12px] text-ink-2">
          Care within the first hour saves most accident victims. You’re buying
          that time.
        </p>
      </div>
    </div>
  );
}

function AmbulanceStrip() {
  const { responders } = useRescueRuntime();
  const amb = responders.find((r) => r.kind === 'ambulance');
  const moving =
    amb && (amb.status === 'accepted' || amb.status === 'en_route');
  return (
    <div className="flex items-center gap-3 overflow-hidden rounded-[20px] bg-ink p-3 text-white">
      <span className="relative grid size-11 place-items-center rounded-full bg-yellow text-ink">
        <Ambulance className="size-5" />
        {!moving && (
          <span
            className="absolute inset-0 rounded-full bg-yellow"
            style={{ animation: 'var(--animate-pulse-dot)' }}
          />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[16px] font-semibold">
          {amb?.status === 'arrived'
            ? 'Ambulance has arrived'
            : moving
              ? `Ambulance in ${formatEta(amb.etaSeconds)}`
              : 'Alerting 108 & nearby responders…'}
        </p>
        <p className="truncate text-[13px] text-white/60">
          {amb ? amb.subtitle : 'Your exact location has been shared'}
        </p>
      </div>
      <span className="grid size-8 place-items-center rounded-full bg-safe">
        <Check className="size-4" weight="bold" />
      </span>
    </div>
  );
}

function Question({
  n,
  q,
  hint,
  onYes,
  onNo,
}: {
  readonly n: number;
  readonly q: string;
  readonly hint: string;
  readonly onYes: () => void;
  readonly onNo: () => void;
}) {
  return (
    <div>
      <p className="text-[13px] font-bold tracking-[0.08em] text-ink-3 uppercase">
        Question {n} of 2
      </p>
      <h2 className="font-display mt-1 text-[30px] leading-tight font-bold">
        {q}
      </h2>
      <p className="mt-2 text-[16px] leading-relaxed text-ink-2">{hint}</p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <BigAnswer onClick={onYes} tone="safe">
          Yes
        </BigAnswer>
        <BigAnswer onClick={onNo} tone="sos">
          No
        </BigAnswer>
      </div>
    </div>
  );
}

function BigAnswer({
  children,
  onClick,
  tone,
}: {
  readonly children: ReactNode;
  readonly onClick: () => void;
  readonly tone: 'safe' | 'sos';
}) {
  return (
    <Pressable
      onClick={onClick}
      className={cn(
        'font-display h-[120px] rounded-[26px] text-[32px] font-bold ring-2',
        tone === 'safe'
          ? 'bg-ink text-yellow ring-ink'
          : 'bg-surface text-ink ring-ink'
      )}
    >
      {children}
    </Pressable>
  );
}

function CprCoach() {
  const [sound, setSound] = useState(true);
  const beat = useMetronome(true, 110, sound);
  const count = beat === 0 ? 0 : ((beat - 1) % 30) + 1;
  const rounds = Math.floor(beat / 30);
  return (
    <div className="text-center">
      <p className="text-[13px] font-bold tracking-[0.08em] text-sos uppercase">
        Not breathing · start CPR
      </p>
      <h2 className="font-display mt-1 text-[28px] font-bold">
        Push hard & fast with the beat
      </h2>
      <div className="relative mx-auto mt-6 grid size-[230px] place-items-center">
        <m.span
          key={beat}
          className="absolute inset-0 rounded-full bg-sos/15"
          initial={{ scale: 0.85, opacity: 1 }}
          animate={{ scale: 1.08, opacity: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
        <m.span
          key={`c-${String(beat)}`}
          className="absolute inset-6 rounded-full bg-sos"
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 700, damping: 18 }}
        />
        <span className="relative flex flex-col items-center text-white">
          <span className="font-display text-[76px] leading-none font-extrabold tabular">
            {count}
          </span>
          <span className="mt-1 text-[14px] font-semibold text-white">
            of 30 · 110 / min
          </span>
        </span>
      </div>
      <Pressable
        onClick={() => {
          setSound((s) => !s);
        }}
        className="mx-auto mt-4 flex h-10 items-center gap-2 rounded-full bg-surface px-4 text-[14px] font-semibold ring-1 ring-line"
        aria-pressed={sound}
      >
        {sound ? (
          <Volume2 className="size-4" />
        ) : (
          <VolumeX className="size-4" />
        )}{' '}
        Beat sound {sound ? 'on' : 'off'}
      </Pressable>
      <ol className="mt-5 space-y-2 text-left">
        {[
          'Heel of your hand on the centre of the chest, other hand on top.',
          'Arms straight. Push down 5–6 cm, let the chest fully rise.',
          'Don’t stop. Hands-only CPR is enough — no mouth-to-mouth needed.',
        ].map((t, i) => (
          <li
            key={t}
            className="flex gap-3 rounded-[18px] bg-surface p-3.5 text-[15.5px] leading-snug shadow-card ring-1 ring-line"
          >
            <span className="font-display grid size-7 shrink-0 place-items-center rounded-full bg-ink text-[14px] font-bold text-yellow">
              {i + 1}
            </span>
            {t}
          </li>
        ))}
      </ol>
      {rounds > 0 && (
        <p className="mt-3 text-[14px] font-semibold text-safe">
          {rounds} round{rounds > 1 ? 's' : ''} done — you’re doing great. Swap
          with someone if you tire.
        </p>
      )}
    </div>
  );
}

function Guide({ g }: { readonly g: { title: string; steps: string[] } }) {
  const [done, setDone] = useState<number[]>([]);
  return (
    <div>
      <span className="grid size-12 place-items-center rounded-[15px] bg-ink text-yellow">
        {g.title.includes('bleeding') ? (
          <Droplet className="size-6" />
        ) : (
          <HandHeart className="size-6" />
        )}
      </span>
      <h2 className="font-display mt-3 text-[28px] leading-tight font-bold">
        {g.title}
      </h2>
      <ol className="mt-4 space-y-2.5">
        {g.steps.map((t, i) => {
          const isDone = done.includes(i);
          return (
            <li key={t}>
              <Pressable
                onClick={() => {
                  setDone((d) =>
                    isDone ? d.filter((x) => x !== i) : [...d, i]
                  );
                }}
                className={cn(
                  'flex w-full gap-3 rounded-[18px] p-4 text-left text-[16px] leading-snug ring-1 transition-colors',
                  isDone
                    ? 'bg-safe-soft ring-safe/30'
                    : 'bg-surface shadow-card ring-line'
                )}
              >
                <span
                  className={cn(
                    'font-display grid size-8 shrink-0 place-items-center rounded-full text-[15px] font-bold',
                    isDone ? 'bg-safe text-white' : 'bg-ink text-white'
                  )}
                >
                  {isDone ? <Check className="size-4" weight="bold" /> : i + 1}
                </span>
                <span className={cn(isDone && 'text-ink-2')}>{t}</span>
              </Pressable>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 flex items-center gap-1 text-[14px] text-ink-3">
        Tap each step when done <ChevronRight className="size-4" />
      </p>
    </div>
  );
}
