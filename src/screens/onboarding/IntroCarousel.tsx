import { AnimatePresence, m } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';
import {
  Ambulance,
  ChatText,
  Check,
  HandHeart,
  Heartbeat,
  PoliceCar,
  Scales,
  User,
  WifiSlash,
} from '@/ui/icons';
import { cn } from '@/utils/cn';

const SLIDE_MS = 4200;

/* ------------------------------------------------------------------ scenes
 * Original animated illustrations (HTML + Motion), one idea per slide.
 * Stage: 300 × 230, charcoal / yellow / red palette.
 */

function Stage({
  children,
  dark = false,
}: {
  readonly children: ReactNode;
  readonly dark?: boolean;
}) {
  return (
    <div
      className={cn(
        'relative mx-auto h-[250px] w-full max-w-[340px] overflow-hidden rounded-[28px]',
        dark ? 'bg-ink' : 'bg-sunken'
      )}
      aria-hidden="true"
    >
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage: dark
            ? 'radial-gradient(circle at 1px 1px, rgb(255 255 255 / .07) 1px, transparent 0)'
            : 'radial-gradient(circle at 1px 1px, rgb(44 47 58 / .08) 1px, transparent 0)',
          backgroundSize: '16px 16px',
        }}
      />
      {children}
    </div>
  );
}

function Bubble({
  className,
  children,
  delay,
}: {
  readonly className: string;
  readonly children: ReactNode;
  readonly delay: number;
}) {
  return (
    <m.span
      className={cn(
        'absolute grid place-items-center rounded-full shadow-float',
        className
      )}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 380, damping: 16, delay }}
    >
      {children}
    </m.span>
  );
}

/** 1 — One tap reaches everyone. */
function SceneOneTap() {
  return (
    <Stage>
      {/* signal rings */}
      {[0, 1, 2].map((i) => (
        <m.span
          key={i}
          className="absolute top-1/2 left-1/2 size-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-sos/40"
          initial={{ scale: 0.6, opacity: 0.9 }}
          animate={{ scale: 2.6, opacity: 0 }}
          transition={{
            duration: 2.2,
            repeat: Infinity,
            delay: 0.6 + i * 0.7,
            ease: [0.16, 1, 0.3, 1],
          }}
        />
      ))}
      {/* phone */}
      <m.div
        className="absolute top-1/2 left-1/2 flex h-[130px] w-[74px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-[18px] border-[3px] border-ink bg-white"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
      >
        <m.span
          className="font-display grid size-12 place-items-center rounded-full bg-sos text-[13px] font-extrabold text-white"
          animate={{ scale: [1, 0.86, 1] }}
          transition={{
            duration: 0.5,
            delay: 0.5,
            repeat: Infinity,
            repeatDelay: 1.7,
          }}
        >
          SOS
        </m.span>
        {/* finger tap */}
        <m.span
          className="absolute size-7 rounded-full bg-ink/20"
          animate={{ scale: [0, 1.4, 0], opacity: [0, 1, 0] }}
          transition={{
            duration: 0.6,
            delay: 0.45,
            repeat: Infinity,
            repeatDelay: 1.6,
          }}
        />
      </m.div>
      {/* who gets it */}
      <Bubble className="top-6 left-8 size-12 bg-yellow text-ink" delay={0.9}>
        <span className="font-display text-[15px] font-extrabold">A</span>
      </Bubble>
      <Bubble className="top-8 right-9 size-11 bg-yellow text-ink" delay={1.1}>
        <span className="font-display text-[15px] font-extrabold">M</span>
      </Bubble>
      <Bubble
        className="right-7 bottom-7 size-12 bg-ink text-yellow"
        delay={1.3}
      >
        <Ambulance className="size-6" weight="fill" />
      </Bubble>
      <Bubble
        className="bottom-8 left-9 size-11 bg-ink text-yellow"
        delay={1.5}
      >
        <PoliceCar className="size-6" weight="fill" />
      </Bubble>
    </Stage>
  );
}

/** 2 — Watch help come to you. */
function SceneTracking() {
  const path = 'M30 190 C 70 170, 70 120, 120 115 S 200 90, 210 60';
  return (
    <Stage>
      {/* roads */}
      <svg className="absolute inset-0" viewBox="0 0 300 230" fill="none">
        <path
          d="M0 150 H300 M90 0 V230 M0 70 H300 M210 0 V230"
          stroke="#fff"
          strokeWidth="14"
        />
        <path
          d="M0 150 H300 M90 0 V230 M0 70 H300 M210 0 V230"
          stroke="#e5e7eb"
          strokeWidth="1"
        />
        <m.path
          d={path}
          stroke="#fcc32c"
          strokeWidth="6"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
        />
      </svg>
      {/* you */}
      <span className="absolute top-[42px] left-[198px] grid size-6 place-items-center">
        <span className="absolute size-14 rounded-full bg-[#0066ff]/15" />
        <span className="size-5 rounded-full border-[3px] border-white bg-[#0066ff] shadow-float" />
      </span>
      {/* ambulance moving along the route */}
      <m.span
        className="absolute grid size-10 place-items-center rounded-full border-2 border-ink bg-yellow text-ink shadow-float"
        style={{
          offsetPath: `path('${path}')`,
          offsetRotate: '0deg',
          left: 0,
          top: 0,
        }}
        initial={{ offsetDistance: '0%' }}
        animate={{ offsetDistance: ['0%', '92%'] }}
        transition={{
          duration: 3.4,
          delay: 0.6,
          ease: 'easeInOut',
          repeat: Infinity,
          repeatDelay: 0.6,
        }}
      >
        <Ambulance className="size-5" weight="fill" />
      </m.span>
      <ETAChip />
    </Stage>
  );
}

function ETAChip() {
  const [eta, setEta] = useState(4);
  useEffect(() => {
    const id = window.setInterval(() => {
      setEta((e) => (e <= 1 ? 4 : e - 1));
    }, 1000);
    return () => {
      window.clearInterval(id);
    };
  }, []);
  return (
    <span className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-ink py-1.5 pr-3.5 pl-1.5 text-[14px] font-bold text-white shadow-float">
      <span className="grid size-7 place-items-center rounded-full bg-yellow text-ink">
        <Ambulance className="size-4" weight="fill" />
      </span>
      Ambulance in
      <span className="relative inline-flex h-[1.25em] overflow-hidden">
        <AnimatePresence mode="popLayout">
          <m.span
            key={eta}
            className="text-yellow tabular"
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -12, opacity: 0 }}
          >
            {eta} min
          </m.span>
        </AnimatePresence>
      </span>
    </span>
  );
}

/** 3 — No internet? It still gets through. */
function SceneOffline() {
  return (
    <Stage dark>
      {/* sender phone */}
      <div className="absolute top-12 left-8 flex h-[120px] w-[68px] flex-col items-center justify-center rounded-[16px] border-[3px] border-white/80">
        <WifiSlash className="size-7 text-white/70" weight="bold" />
        <span className="mt-1 text-[12px] font-bold text-white/70">
          No data
        </span>
      </div>
      {/* receiver phone */}
      <div className="absolute top-12 right-8 flex h-[120px] w-[68px] flex-col items-center justify-center rounded-[16px] border-[3px] border-white/80">
        <m.span
          className="grid size-9 place-items-center rounded-full bg-safe text-white"
          initial={{ scale: 0 }}
          animate={{ scale: [0, 0, 1.2, 1] }}
          transition={{
            duration: 2.8,
            times: [0, 0.7, 0.82, 1],
            repeat: Infinity,
            repeatDelay: 0.4,
          }}
        >
          <Check className="size-5" weight="bold" />
        </m.span>
      </div>
      {/* SMS flying across */}
      <m.span
        className="absolute top-[86px] left-[86px] flex items-center gap-1.5 rounded-[14px] rounded-bl-[4px] bg-yellow px-3 py-2 text-[13px] font-extrabold text-ink shadow-float"
        animate={{
          x: [0, 0, 58, 58],
          opacity: [0, 1, 1, 0],
          scale: [0.6, 1, 1, 0.8],
        }}
        transition={{
          duration: 2.8,
          times: [0, 0.2, 0.7, 0.85],
          repeat: Infinity,
          repeatDelay: 0.4,
        }}
      >
        <ChatText className="size-4" weight="fill" /> SMS
      </m.span>
      <span className="absolute inset-x-0 bottom-5 text-center text-[13px] font-semibold text-night-text-2">
        Location by text · works on 2G
      </span>
    </Stage>
  );
}

/** 4 — Helping a stranger. */
function SceneBystander() {
  return (
    <Stage>
      <m.div
        className="absolute top-8 left-1/2 grid size-28 -translate-x-1/2 place-items-center rounded-full bg-sos/10"
        animate={{ scale: [1, 1.12, 1] }}
        transition={{ duration: 0.545, repeat: Infinity }}
      >
        <span className="grid size-20 place-items-center rounded-full bg-sos text-white shadow-[var(--shadow-sos)]">
          <Heartbeat className="size-10" weight="fill" />
        </span>
      </m.div>
      <m.span
        className="absolute top-[124px] left-1/2 -translate-x-1/2 rounded-full bg-ink px-3 py-1 text-[13px] font-bold text-yellow"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        CPR · 110 / min
      </m.span>
      <m.div
        className="absolute inset-x-4 bottom-4 flex items-center gap-2.5 rounded-[16px] bg-white p-2.5 shadow-float"
        initial={{ y: 60 }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22, delay: 0.8 }}
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-[11px] bg-ink text-yellow">
          <Scales className="size-5" weight="fill" />
        </span>
        <span className="text-[13px] leading-snug font-semibold text-ink">
          You’re protected by law. No forms, no fees.
        </span>
      </m.div>
      <Bubble className="top-6 left-6 size-10 bg-yellow text-ink" delay={1.1}>
        <HandHeart className="size-5" weight="fill" />
      </Bubble>
    </Stage>
  );
}

/** 5 — Speaks your language. */
const HELLOS = [
  'Namaskara',
  'ನಮಸ್ಕಾರ',
  'नमस्ते',
  'வணக்கம்',
  'নমস্কার',
  'नमस्कार',
] as const;
function SceneLanguage() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => {
      setI((v) => (v + 1) % HELLOS.length);
    }, 700);
    return () => {
      window.clearInterval(id);
    };
  }, []);
  return (
    <Stage dark>
      <div className="absolute top-10 left-1/2 grid size-[72px] -translate-x-1/2 place-items-center rounded-full bg-yellow text-ink shadow-float">
        <User className="size-9" weight="fill" />
      </div>
      <div className="absolute top-[124px] inset-x-0 flex h-12 items-center justify-center">
        <AnimatePresence mode="popLayout">
          <m.span
            key={HELLOS[i]}
            className="font-display rounded-[16px] rounded-tl-[4px] bg-white px-4 py-2 text-[22px] font-extrabold text-ink shadow-float"
            initial={{ y: 18, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -18, opacity: 0, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
          >
            {HELLOS[i]}
          </m.span>
        </AnimatePresence>
      </div>
      <div className="absolute inset-x-0 bottom-5 flex items-end justify-center gap-[4px]">
        {Array.from({ length: 13 }, (_, k) => (
          <m.span
            key={k}
            className="w-[4px] rounded-full bg-yellow"
            animate={{ height: [6, 8 + ((k * 7) % 20), 6] }}
            transition={{ duration: 0.8, repeat: Infinity, delay: k * 0.06 }}
          />
        ))}
      </div>
    </Stage>
  );
}

const SLIDES: readonly {
  title: string;
  body: string;
  Scene: () => React.JSX.Element;
}[] = [
  {
    title: 'Help, in one tap.',
    body: 'One tap alerts your family and the nearest ambulance and police — with your live location.',
    Scene: SceneOneTap,
  },
  {
    title: 'Watch help arrive.',
    body: 'See who is coming, how far away they are, and call them in one tap.',
    Scene: SceneTracking,
  },
  {
    title: 'Works without internet.',
    body: 'No data? Saathi texts your location by SMS and keeps 112 one tap away.',
    Scene: SceneOffline,
  },
  {
    title: 'Help a stranger, safely.',
    body: 'Send an ambulance, follow simple first-aid steps — protected by law.',
    Scene: SceneBystander,
  },
  {
    title: 'Speaks your language.',
    body: 'Calm voice guidance in Kannada, Hindi, Tamil, Bengali, Marathi and English.',
    Scene: SceneLanguage,
  },
];

/**
 * Auto-playing story slider: progress bars like stories, swipe to move,
 * press and hold to pause. Every slide is a live animated scene.
 */
export function IntroCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [dir, setDir] = useState(1);

  useEffect(() => {
    if (paused) return;
    const id = window.setTimeout(() => {
      setDir(1);
      setIndex((i) => (i + 1) % SLIDES.length);
    }, SLIDE_MS);
    return () => {
      window.clearTimeout(id);
    };
  }, [index, paused]);

  const go = (next: number) => {
    setDir(next > index ? 1 : -1);
    setIndex((next + SLIDES.length) % SLIDES.length);
  };
  const slide = SLIDES[index] ?? SLIDES[0];
  if (!slide) return null;
  const Scene = slide.Scene;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="What Saathi does"
      className="flex flex-1 flex-col justify-center pb-2"
    >
      {/* story progress */}
      <div className="mb-4 flex gap-1.5" role="tablist" aria-label="Slides">
        {SLIDES.map((s, i) => (
          <button
            key={s.title}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={`Slide ${String(i + 1)}: ${s.title}`}
            onClick={() => {
              go(i);
            }}
            className="h-6 flex-1 py-2.5"
          >
            <span className="block h-1 overflow-hidden rounded-full bg-ink/12">
              {i < index && <span className="block h-full w-full bg-ink" />}
              {i === index && (
                <m.span
                  key={`${String(index)}-${String(paused)}`}
                  className="block h-full bg-ink"
                  initial={{ width: paused ? '50%' : '0%' }}
                  animate={{ width: paused ? '50%' : '100%' }}
                  transition={{
                    duration: paused ? 0 : SLIDE_MS / 1000,
                    ease: 'linear',
                  }}
                />
              )}
            </span>
          </button>
        ))}
      </div>

      <m.div
        className="touch-pan-y"
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.25}
        onPointerDown={() => {
          setPaused(true);
        }}
        onPointerUp={() => {
          setPaused(false);
        }}
        onPointerCancel={() => {
          setPaused(false);
        }}
        onDragEnd={(_, info) => {
          setPaused(false);
          if (info.offset.x < -50) go(index + 1);
          else if (info.offset.x > 50) go(index - 1);
        }}
      >
        <AnimatePresence mode="wait" custom={dir}>
          <m.div
            key={index}
            custom={dir}
            initial={{ opacity: 0, x: dir * 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir * -40 }}
            transition={{ duration: 0.32, ease: [0.1, 0.4, 0.4, 0.9] }}
          >
            <Scene />
            <h1 className="font-display mt-5 text-[30px] leading-[1.08] font-extrabold">
              {slide.title}
            </h1>
            <p
              className="mt-2 min-h-[48px] text-[16px] leading-relaxed text-ink-2"
              aria-live="polite"
            >
              {slide.body}
            </p>
          </m.div>
        </AnimatePresence>
      </m.div>
    </section>
  );
}
