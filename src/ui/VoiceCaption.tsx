import { AnimatePresence, m } from 'motion/react';
import { SaathiMark } from '@/brand/SaathiLogo';
import { useCurrentUtterance } from '@/lib/voice/voiceGuide';
import { cn } from '@/utils/cn';

/** Live captions for Saathi's voice — for noisy roads and hearing-impaired users. */
export function VoiceCaption({
  tone = 'night',
  className,
}: {
  readonly tone?: 'night' | 'light';
  readonly className?: string;
}) {
  const u = useCurrentUtterance();
  return (
    <AnimatePresence>
      {u && (
        <m.div
          key={u.at}
          role="status"
          aria-live="polite"
          className={cn(
            'flex items-start gap-2.5 rounded-[20px] px-3.5 py-3 shadow-float',
            tone === 'night'
              ? 'glass-night text-white ring-1 ring-white/10'
              : 'glass text-ink ring-1 ring-white/80',
            className
          )}
          initial={{ opacity: 0, y: 10, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
        >
          <span className="relative mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-sos text-white">
            <SaathiMark size={16} strokeWidth={7} />
          </span>
          <span className="min-w-0 flex-1 text-[15px] leading-snug">
            <span
              className="mr-1.5 inline-flex h-3 items-end gap-[2px] align-middle"
              aria-hidden="true"
            >
              {[0, 1, 2, 3].map((i) => (
                <m.span
                  key={i}
                  className="w-[2.5px] rounded-full bg-current opacity-70"
                  animate={{ height: [3, 11, 5, 9, 3] }}
                  transition={{
                    duration: 0.8,
                    repeat: Infinity,
                    delay: i * 0.1,
                  }}
                />
              ))}
            </span>
            {u.text}
          </span>
        </m.div>
      )}
    </AnimatePresence>
  );
}
