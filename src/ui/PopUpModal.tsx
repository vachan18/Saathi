import { AnimatePresence, m } from 'motion/react';
import type { ReactNode } from 'react';
import { Pressable } from '@/ui/primitives';

interface PopUpModalProps {
  readonly open: boolean;
  readonly title: string;
  readonly body?: ReactNode;
  readonly illustration?: ReactNode;
  readonly primaryLabel: string;
  readonly onPrimary: () => void;
  readonly secondaryLabel?: string;
  readonly onSecondary?: () => void;
  readonly secondaryTone?: 'neutral' | 'danger';
  readonly footer?: ReactNode;
}

/**
 * Check-in pop-up: bottom-anchored white card, 24 px radius, 80% charcoal scrim,
 * stacked full-width buttons (dark/yellow primary, white secondary).
 */
export function PopUpModal({
  open,
  title,
  body,
  illustration,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
  secondaryTone = 'neutral',
  footer,
}: PopUpModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[88] flex flex-col justify-end">
          <m.div
            className="absolute inset-0 bg-ink/80"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />
          <m.div
            role="alertdialog"
            aria-modal="true"
            aria-label={title}
            className="relative m-3 mb-[calc(var(--sab)+12px)] rounded-[24px] bg-surface p-5 text-ink shadow-float"
            initial={{ y: 60, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
          >
            {illustration && (
              <div className="mb-3 flex justify-center">{illustration}</div>
            )}
            <h2 className="font-display text-center text-[22px] font-bold">
              {title}
            </h2>
            {body && (
              <div className="mt-1.5 text-center text-[15.5px] leading-relaxed text-ink-3">
                {body}
              </div>
            )}
            <div className="mt-5 space-y-2.5">
              <Pressable
                onClick={onPrimary}
                className="font-display h-14 w-full rounded-[14px] bg-ink text-[17px] font-bold text-yellow"
              >
                {primaryLabel}
              </Pressable>
              {secondaryLabel && onSecondary && (
                <Pressable
                  onClick={onSecondary}
                  className={
                    secondaryTone === 'danger'
                      ? 'font-display h-14 w-full rounded-[14px] bg-sos text-[17px] font-bold text-white'
                      : 'h-14 w-full rounded-[14px] text-[16px] font-semibold text-ink-2 ring-1 ring-line'
                  }
                >
                  {secondaryLabel}
                </Pressable>
              )}
            </div>
            {footer}
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
}
