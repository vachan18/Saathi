import { m } from 'motion/react';
import { cn } from '@/utils/cn';

/**
 * The Saathi mark — "Held": two strokes meet like arms around a person.
 * - Two strokes      = two companions ("saathi")
 * - Heart silhouette = care
 * - Pin point        = your location is shared
 * - The dot          = the person at the centre
 */
export const MARK_LEFT_PATH =
  'M27.6 15.6C24.4 12.6 15.6 12.2 14 23C12.6 31 20 40 32 54';
export const MARK_RIGHT_PATH =
  'M36.4 15.6C39.6 12.6 48.4 12.2 50 23C51.4 31 44 40 32 54';

interface SaathiMarkProps {
  readonly size?: number;
  readonly className?: string;
  /** Draw-on intro animation (splash / success moments). */
  readonly animate?: boolean;
  readonly strokeWidth?: number;
  readonly title?: string;
}

export function SaathiMark({
  size = 32,
  className,
  animate = false,
  strokeWidth = 5.6,
  title,
}: SaathiMarkProps) {
  const draw = animate
    ? {
        initial: { pathLength: 0, opacity: 0 },
        animate: { pathLength: 1, opacity: 1 },
        transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] as const },
      }
    : {};
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('shrink-0', className)}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <m.path d={MARK_LEFT_PATH} {...draw} />
      <m.path d={MARK_RIGHT_PATH} {...draw} />
      <m.circle
        cx="32"
        cy="31"
        r="5.8"
        fill="currentColor"
        stroke="none"
        initial={animate ? { scale: 0, opacity: 0 } : false}
        animate={animate ? { scale: 1, opacity: 1 } : undefined}
        transition={{
          delay: 0.55,
          type: 'spring',
          stiffness: 420,
          damping: 18,
        }}
        style={{ transformOrigin: '32px 31px', transformBox: 'view-box' }}
      />
    </svg>
  );
}

interface SaathiWordmarkProps {
  readonly className?: string;
  readonly markSize?: number;
  readonly tone?: 'ink' | 'white';
}

/** Lockup: mark + lowercase wordmark. The dot of the "i" carries the SOS red. */
export function SaathiWordmark({
  className,
  markSize = 28,
  tone = 'ink',
}: SaathiWordmarkProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2',
        tone === 'white' ? 'text-white' : 'text-ink',
        className
      )}
      aria-label="Saathi"
      role="img"
    >
      <SaathiMark
        size={markSize}
        className={tone === 'white' ? 'text-white' : 'text-sos'}
      />
      <span
        aria-hidden="true"
        className="font-display relative text-[1.35em] leading-none font-bold tracking-[-0.045em]"
      >
        saath
        <span className="relative">
          ı
          <span className="bg-sos absolute top-[0.06em] left-1/2 size-[0.2em] -translate-x-1/2 rounded-full" />
        </span>
      </span>
    </span>
  );
}
