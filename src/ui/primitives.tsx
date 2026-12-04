import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { X } from '@/ui/icons';
import { cn } from '@/utils/cn';
import { haptic, softSpring, spring } from '@/ui/motion';

/* ---------------------------------------------------------------- Pressable */

interface PressableProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'
> {
  readonly children: ReactNode;
  readonly scale?: number;
}

interface Ripple {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

let rippleSeq = 0;

/**
 * Every tappable surface: spring press + an ink ripple from the exact touch
 * point, so feedback is felt where the finger is (Material-style, softer).
 */
export function Pressable({
  children,
  className,
  scale = 0.97,
  type = 'button',
  onPointerDown,
  ...rest
}: PressableProps) {
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const positioned = /(^|\s)(absolute|fixed|sticky)(\s|$)/.test(
    className ?? ''
  );
  return (
    <m.button
      type={type}
      whileTap={{ scale }}
      transition={spring}
      className={cn(
        !positioned && 'relative',
        'isolate overflow-hidden',
        className
      )}
      onPointerDown={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height) * 2.2;
        const id = (rippleSeq += 1);
        setRipples((r) => [
          ...r,
          { id, x: e.clientX - rect.left, y: e.clientY - rect.top, size },
        ]);
        window.setTimeout(() => {
          setRipples((r) => r.filter((x) => x.id !== id));
        }, 650);
        onPointerDown?.(e);
      }}
      {...rest}
    >
      {ripples.map((r) => (
        <m.span
          key={r.id}
          aria-hidden="true"
          className="pointer-events-none absolute -z-10 rounded-full bg-current"
          style={{
            left: r.x - r.size / 2,
            top: r.y - r.size / 2,
            width: r.size,
            height: r.size,
          }}
          initial={{ scale: 0, opacity: 0.16 }}
          animate={{ scale: 1, opacity: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        />
      ))}
      {children}
    </m.button>
  );
}

/* ---------------------------------------------------------------- Button */

type Variant =
  | 'primary'
  | 'outline'
  | 'yellow'
  | 'sos'
  | 'ghost'
  | 'surface'
  | 'night'
  | 'safe'
  | 'white';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-ink text-yellow',
  outline: 'bg-surface text-ink ring-1 ring-ink',
  yellow: 'bg-yellow text-ink',
  sos: 'bg-sos text-white shadow-[0_10px_24px_-10px_rgb(239_59_45/.7)]',
  ghost: 'bg-transparent text-ink',
  surface: 'bg-surface text-ink shadow-card ring-1 ring-line',
  night: 'bg-night-3 text-white ring-1 ring-night-line',
  safe: 'bg-safe text-white',
  white: 'bg-white text-ink',
};

interface ButtonProps extends PressableProps {
  readonly variant?: Variant;
  readonly size?: 'md' | 'lg' | 'xl';
  readonly icon?: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'lg',
  icon,
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <Pressable
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-[18px] font-semibold tracking-[-0.01em] transition-colors disabled:opacity-40',
        size === 'md' && 'h-11 px-4 text-[15px]',
        size === 'lg' && 'h-14 px-5 text-[17px]',
        size === 'xl' && 'h-16 px-6 text-[19px]',
        VARIANTS[variant],
        className
      )}
      {...rest}
    >
      {icon}
      {children}
    </Pressable>
  );
}

/* ---------------------------------------------------------------- HoldButton */

interface HoldButtonProps {
  readonly label: string;
  readonly holdingLabel?: string;
  readonly durationMs?: number;
  readonly onComplete: () => void;
  readonly className?: string;
  readonly fillClassName?: string;
  readonly icon?: ReactNode;
  readonly ariaLabel?: string;
}

/** Press-and-hold to confirm. Prevents accidental "I'm safe" taps under stress. */
export function HoldButton({
  label,
  holdingLabel,
  durationMs = 1600,
  onComplete,
  className,
  fillClassName = 'bg-white/25',
  icon,
  ariaLabel,
}: HoldButtonProps) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<number | null>(null);
  const reduce = useReducedMotion();

  const stop = useCallback(() => {
    setHolding(false);
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const start = useCallback(() => {
    setHolding(true);
    haptic(8);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setHolding(false);
      haptic([20, 40, 20]);
      onComplete();
    }, durationMs);
  }, [durationMs, onComplete]);

  useEffect(() => stop, [stop]);

  return (
    <button
      type="button"
      aria-label={ariaLabel ?? label}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !holding) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={stop}
      onContextMenu={(e) => {
        e.preventDefault();
      }}
      className={cn('relative isolate overflow-hidden select-none', className)}
    >
      <m.span
        aria-hidden="true"
        className={cn('absolute inset-y-0 left-0 -z-10', fillClassName)}
        initial={false}
        animate={{ width: holding ? '100%' : '0%' }}
        transition={
          holding
            ? { duration: reduce ? 0 : durationMs / 1000, ease: 'linear' }
            : { duration: 0.25 }
        }
      />
      <span className="flex items-center justify-center gap-2">
        {icon}
        {holding ? (holdingLabel ?? 'Keep holding…') : label}
      </span>
    </button>
  );
}

/* ---------------------------------------------------------------- Sheet */

interface SheetProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly title?: string;
  readonly children: ReactNode;
  readonly tone?: 'light' | 'night';
}

export function Sheet({
  open,
  onClose,
  title,
  children,
  tone = 'light',
}: SheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end">
          <m.div
            className="absolute inset-0 bg-black/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <m.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={cn(
              'relative max-h-[88%] overflow-y-auto rounded-t-[30px] px-5 pt-3 pb-[calc(var(--sab)+20px)] no-scrollbar',
              tone === 'night' ? 'bg-night-2 text-white' : 'bg-paper text-ink'
            )}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={softSpring}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 600) onClose();
            }}
          >
            <div
              className={cn(
                'mx-auto mb-3 h-1.5 w-10 rounded-full',
                tone === 'night' ? 'bg-white/20' : 'bg-ink/15'
              )}
            />
            {title && (
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-[22px] font-bold">{title}</h2>
                <Pressable
                  onClick={onClose}
                  aria-label="Close"
                  className={cn(
                    'grid size-9 place-items-center rounded-full',
                    tone === 'night' ? 'bg-white/10' : 'bg-sunken'
                  )}
                >
                  <X className="size-[18px]" />
                </Pressable>
              </div>
            )}
            {children}
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/* ---------------------------------------------------------------- Toggle */

interface ToggleProps {
  readonly checked: boolean;
  readonly onChange: (v: boolean) => void;
  readonly label: string;
  readonly description?: string;
  readonly icon?: ReactNode;
}

export function ToggleRow({
  checked,
  onChange,
  label,
  description,
  icon,
}: ToggleProps) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-3 py-2.5">
      {icon && (
        <span className="grid size-9 shrink-0 place-items-center rounded-[11px] bg-sunken text-ink-2">
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-semibold">{label}</span>
        {description && (
          <span className="block text-[13.5px] leading-snug text-ink-3">
            {description}
          </span>
        )}
      </span>
      <input
        type="checkbox"
        role="switch"
        className="peer sr-only"
        checked={checked}
        onChange={(e) => {
          haptic(6);
          onChange(e.target.checked);
        }}
      />
      <span
        aria-hidden="true"
        className={cn(
          'relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors duration-200 peer-focus-visible:outline-3 peer-focus-visible:outline-help',
          checked ? 'bg-ink' : 'bg-ink/15'
        )}
      >
        <m.span
          className="absolute top-[2px] left-[2px] size-[27px] rounded-full bg-white shadow-[0_2px_6px_rgb(0_0_0/.2)]"
          animate={{ x: checked ? 20 : 0 }}
          transition={spring}
        />
      </span>
    </label>
  );
}

/* ---------------------------------------------------------------- Avatar */

const AVATAR_TONES = [
  '#F2D7C9',
  '#D6E4F5',
  '#D9EFE3',
  '#F5E6C4',
  '#E6DDF5',
] as const;

export function Avatar({
  name,
  size = 40,
  className,
}: {
  readonly name: string;
  readonly size?: number;
  readonly className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .map((p) => p[0] ?? '')
    .join('')
    .slice(0, size < 34 ? 1 : 2)
    .toUpperCase();
  const tone =
    AVATAR_TONES[
      Array.from(name).reduce((a, c) => a + c.charCodeAt(0), 0) %
        AVATAR_TONES.length
    ];
  return (
    <span
      className={cn(
        'font-display grid shrink-0 place-items-center rounded-full font-bold text-ink/80',
        className
      )}
      style={{
        width: size,
        height: size,
        background: tone,
        fontSize: size * 0.38,
      }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

/* ---------------------------------------------------------------- Misc */

export function SectionLabel({
  children,
  className,
}: {
  readonly children: ReactNode;
  readonly className?: string;
}) {
  return (
    <h3
      className={cn(
        'mb-2 px-1 text-[13px] font-bold tracking-[0.06em] text-ink-3 uppercase',
        className
      )}
    >
      {children}
    </h3>
  );
}

export function Card({
  children,
  className,
}: {
  readonly children: ReactNode;
  readonly className?: string;
}) {
  return (
    <div
      className={cn(
        'rounded-[22px] bg-surface shadow-card ring-1 ring-line/70',
        className
      )}
    >
      {children}
    </div>
  );
}
