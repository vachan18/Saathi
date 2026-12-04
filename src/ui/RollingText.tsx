import { AnimatePresence, m } from 'motion/react';
import { cn } from '@/utils/cn';

/**
 * Odometer-style text: each changed character rolls vertically.
 * Used for live ETAs so "6 min → 5 min" feels like progress, not a flicker.
 */
export function RollingText({
  text,
  className,
}: {
  readonly text: string;
  readonly className?: string;
}) {
  const chars = Array.from(text);
  return (
    <span
      className={cn('inline-flex overflow-hidden', className)}
      aria-label={text}
    >
      {chars.map((ch, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="relative inline-block overflow-hidden"
          style={{ whiteSpace: 'pre' }}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <m.span
              key={`${String(i)}-${ch}`}
              className="inline-block"
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              exit={{ y: '-100%', opacity: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            >
              {ch}
            </m.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}
