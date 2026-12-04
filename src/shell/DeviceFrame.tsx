import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { SaathiWordmark } from '@/brand/SaathiLogo';
import { useBattery, useNetworkStatus, useNow } from '@/hooks/useDeviceStatus';
import { DynamicIsland } from '@/shell/DynamicIsland';
import { useStatusTone } from '@/shell/statusTone';
import { cn } from '@/utils/cn';

const PHONE_W = 393;
const PHONE_H = 852;
const BEZEL = 12;

function isEmbedded(): boolean {
  return new URLSearchParams(window.location.search).has('embed');
}

function useFramed(): { framed: boolean; scale: number } {
  const compute = () => {
    const framed = window.innerWidth >= 700 && !isEmbedded();
    const scale = Math.min(
      1,
      (window.innerHeight - 40) / (PHONE_H + BEZEL * 2)
    );
    return { framed, scale };
  };
  const [state, setState] = useState(compute);
  useEffect(() => {
    const onResize = () => {
      setState(compute());
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
    };
  }, []);
  return state;
}

function IslandSlot() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[10px] z-[61] flex justify-center">
      <DynamicIsland framed />
    </div>
  );
}

export function StatusBar({ className }: { readonly className?: string }) {
  const now = useNow(15_000);
  const battery = useBattery();
  const network = useNetworkStatus();
  const tone = useStatusTone();
  const time = new Date(now).toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: false,
  });
  const level = battery.level ?? 0.82;
  const fg = tone === 'light-text' ? 'text-white' : 'text-ink';
  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-x-0 top-0 z-[60] flex h-[54px] items-center justify-between px-8 pt-1.5',
        fg,
        className
      )}
      aria-hidden="true"
    >
      <span className="font-display w-14 text-[16px] font-semibold tabular">
        {time}
      </span>
      <span className="w-[124px]" />
      <span className="flex w-14 items-center justify-end gap-1.5">
        <span className="flex h-3 items-end gap-[2px]">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={cn(
                'w-[3px] rounded-[1px] bg-current',
                i >= network.bars && 'opacity-25'
              )}
              style={{ height: `${String(4 + i * 2.6)}px` }}
            />
          ))}
        </span>
        <span className="relative flex h-[12px] w-[24px] items-center rounded-[4px] border border-current/40 p-[1.5px]">
          <span
            className={cn(
              'h-full rounded-[2px]',
              level < 0.2 ? 'bg-sos' : 'bg-current'
            )}
            style={{ width: `${String(Math.round(level * 100))}%` }}
          />
          <span className="absolute -right-[3px] h-[4px] w-[1.5px] rounded-r bg-current/40" />
        </span>
      </span>
    </div>
  );
}

/**
 * On desktop the app is presented inside a phone frame (it is a mobile-only
 * product); on phones and in /demo iframes it runs full-bleed.
 * The screen element uses `transform` so `position: fixed` children are
 * contained by the phone screen, not the browser window.
 */
export function DeviceFrame({ children }: { readonly children: ReactNode }) {
  const { framed, scale } = useFramed();

  if (isEmbedded()) {
    return (
      <div
        className="relative h-dvh w-full overflow-hidden bg-paper"
        style={
          {
            transform: 'translateZ(0)',
            '--sat': '50px',
            '--sab': '18px',
          } as CSSProperties
        }
      >
        <StatusBar />
        <IslandSlot />
        {children}
      </div>
    );
  }

  if (!framed) {
    return (
      <div
        className="relative h-dvh w-full overflow-hidden"
        style={
          {
            '--sat': 'env(safe-area-inset-top, 0px)',
            '--sab': 'env(safe-area-inset-bottom, 0px)',
          } as CSSProperties
        }
      >
        {children}
        <DynamicIsland framed={false} />
      </div>
    );
  }

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-[#e9e6df]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(60% 50% at 50% 45%, rgb(255 255 255 / .9), transparent 70%), radial-gradient(40% 40% at 85% 90%, rgb(239 59 45 / .08), transparent 70%)',
        }}
      />
      <div className="absolute top-7 left-8 hidden lg:block">
        <SaathiWordmark markSize={30} className="text-[20px]" />
        <p className="mt-3 max-w-[240px] text-[14px] leading-relaxed text-ink-3">
          Emergency help in one tap. Built for the first-time smartphone user,
          the elderly and the stressed bystander.
        </p>
      </div>
      <div className="absolute bottom-7 left-8 hidden text-[13px] text-ink-3 lg:block">
        Prototype · Pixelcraft 2026 · PS-1
        <span className="mx-2">·</span>
        <Link
          to="/demo"
          className="font-semibold text-ink underline decoration-ink/20 underline-offset-4"
        >
          Two-phone demo
        </Link>
      </div>
      <div
        className="relative shrink-0 rounded-[64px] bg-[#0b0b0d] shadow-[0_0_0_1.5px_#3a3a3e,0_0_0_4px_#1b1b1e,0_50px_100px_-30px_rgb(0_0_0/.45),0_30px_60px_-30px_rgb(0_0_0/.35)]"
        style={{
          width: PHONE_W + BEZEL * 2,
          height: PHONE_H + BEZEL * 2,
          padding: BEZEL,
          transform: `scale(${String(scale)})`,
          transformOrigin: 'center',
        }}
      >
        <div
          className="relative h-full w-full overflow-hidden rounded-[52px] bg-paper"
          style={
            {
              transform: 'translateZ(0)',
              '--sat': '54px',
              '--sab': '22px',
            } as CSSProperties
          }
        >
          <StatusBar />
          <IslandSlot />
          {children}
          <span
            className="pointer-events-none absolute bottom-2 left-1/2 z-[70] h-[5px] w-[134px] -translate-x-1/2 rounded-full bg-current opacity-80 mix-blend-difference"
            style={{ color: '#fff' }}
          />
        </div>
      </div>
    </div>
  );
}
