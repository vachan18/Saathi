import { m } from 'motion/react';
import { useEffect, useState } from 'react';
import {
  ArrowCounterClockwise,
  CarProfile,
  WifiHigh,
  WifiSlash,
} from '@/ui/icons';
import { SaathiWordmark } from '@/brand/SaathiLogo';
import { sendDemoControl } from '@/features/impact/impactStore';
import { setPrefs, usePrefs } from '@/lib/prefs';
import { cn } from '@/utils/cn';

const W = 393;
const H = 852;
const B = 11;

interface PhoneDef {
  readonly src: string;
  readonly label: string;
  readonly sub: string;
}

const PHONES: readonly PhoneDef[] = [
  { src: '/?embed=1', label: 'Lakshmi, 67', sub: 'Koramangala · needs help' },
  {
    src: '/lock?embed=1',
    label: 'Her lock screen',
    sub: 'What paramedics see',
  },
  {
    src: '/family?embed=1',
    label: 'Arjun, her son',
    sub: 'Indiranagar · 3.4 km away',
  },
];

function Phone({
  def,
  scale,
  frameKey,
  index,
}: {
  readonly def: PhoneDef;
  readonly scale: number;
  readonly frameKey: number;
  readonly index: number;
}) {
  return (
    <m.figure
      className="flex flex-col items-center"
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        type: 'spring',
        stiffness: 200,
        damping: 24,
        delay: index * 0.12,
      }}
    >
      <figcaption className="mb-4 text-center">
        <p className="font-display text-[18px] font-bold text-ink">
          {def.label}
        </p>
        <p className="text-[14px] text-ink-3">{def.sub}</p>
      </figcaption>
      <div style={{ width: (W + B * 2) * scale, height: (H + B * 2) * scale }}>
        <div
          className="rounded-[62px] bg-[#0b0b0d] shadow-[0_0_0_1.5px_#3a3a3e,0_0_0_4px_#1b1b1e,0_40px_80px_-30px_rgb(0_0_0/.45)]"
          style={{
            width: W + B * 2,
            height: H + B * 2,
            padding: B,
            transform: `scale(${String(scale)})`,
            transformOrigin: 'top left',
          }}
        >
          <div className="relative h-full w-full overflow-hidden rounded-[51px] bg-paper">
            <iframe
              key={frameKey}
              title={def.label}
              src={def.src}
              className="h-full w-full border-0"
              allow="geolocation; microphone; autoplay"
            />
          </div>
        </div>
      </div>
    </m.figure>
  );
}

/** Stage for the walkthrough video: one emergency, every point of view, live. */
export function DemoStage() {
  const prefs = usePrefs();
  const [count, setCount] = useState<2 | 3>(3);
  const [scale, setScale] = useState(0.8);
  const [frameKey, setFrameKey] = useState(0);

  useEffect(() => {
    const fit = () => {
      const gap = count === 3 ? 56 : 64;
      setScale(
        Math.min(
          0.92,
          (window.innerHeight - 170) / (H + B * 2),
          (window.innerWidth - 120 - gap * (count - 1)) / count / (W + B * 2)
        )
      );
    };
    fit();
    window.addEventListener('resize', fit);
    return () => {
      window.removeEventListener('resize', fit);
    };
  }, [count]);

  useEffect(() => {
    document.title = 'Saathi — live demo';
  }, []);

  const phones =
    count === 3
      ? PHONES
      : [PHONES[0], PHONES[2]].filter((p): p is PhoneDef => Boolean(p));
  const btn =
    'flex h-10 items-center gap-2 rounded-full px-4 text-[14px] font-semibold ring-1 transition-colors';

  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#e9e6df] px-10 py-6">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-[-10%] left-[20%] size-[600px] rounded-full opacity-40 blur-[120px]"
        style={{ background: '#ffb4a3', animation: 'var(--animate-aurora-a)' }}
      />
      <header className="relative mx-auto flex max-w-[1300px] items-center gap-4">
        <SaathiWordmark markSize={28} className="text-[19px]" />
        <span className="text-[14px] text-ink-3">
          One emergency. Every point of view. Live.
        </span>
        <div className="ml-auto flex items-center gap-2">
          <div className="flex rounded-full bg-white p-1 ring-1 ring-line">
            {([2, 3] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  setCount(n);
                }}
                className={cn(
                  'h-8 rounded-full px-3 text-[13px] font-semibold',
                  count === n ? 'bg-ink text-white' : 'text-ink-3'
                )}
              >
                {n} phones
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              sendDemoControl({ type: 'simulate_impact' });
            }}
            className={cn(btn, 'bg-ink text-white ring-ink')}
          >
            <CarProfile className="size-4" weight="fill" /> Simulate crash
          </button>
          <button
            type="button"
            onClick={() => {
              setPrefs({
                network: prefs.network === 'offline' ? 'auto' : 'offline',
              });
            }}
            className={cn(
              btn,
              prefs.network === 'offline'
                ? 'bg-warn text-ink ring-warn'
                : 'bg-white ring-line'
            )}
          >
            {prefs.network === 'offline' ? (
              <WifiSlash className="size-4" weight="bold" />
            ) : (
              <WifiHigh className="size-4" weight="bold" />
            )}
            {prefs.network === 'offline' ? 'Network: off' : 'Network: on'}
          </button>
          <button
            type="button"
            onClick={() => {
              try {
                window.sessionStorage.clear();
              } catch {
                // ignore
              }
              setPrefs({ network: 'auto' });
              setFrameKey((k) => k + 1);
            }}
            className={cn(btn, 'bg-white ring-line')}
          >
            <ArrowCounterClockwise className="size-4" weight="bold" /> Reset
          </button>
        </div>
      </header>
      <main
        className="relative mt-6 flex items-start justify-center"
        style={{ gap: count === 3 ? 56 : 64 }}
      >
        {phones.map((p, i) => (
          <Phone
            key={p.src}
            def={p}
            scale={scale}
            frameKey={frameKey}
            index={i}
          />
        ))}
      </main>
    </div>
  );
}
