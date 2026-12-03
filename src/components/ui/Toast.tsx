import { CheckCircle2, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/utils/cn';

export interface ToastBannerProps {
  readonly message: string | null;
  readonly tone?: 'success' | 'info' | 'warning';
  readonly onDismiss?: () => void;
}

export function ToastBanner({
  message,
  tone = 'info',
  onDismiss,
}: ToastBannerProps) {
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed inset-x-0 bottom-20 z-40 flex justify-center px-4 md:bottom-6"
    >
      <AnimatePresence>
        {message ? (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className={cn(
              'pointer-events-auto flex max-w-md items-center gap-3 rounded-[var(--radius-lg)] border px-4 py-3 text-sm font-medium shadow-lg',
              tone === 'success'
                ? 'border-success-green/40 bg-navy text-white'
                : tone === 'warning'
                  ? 'border-warning-amber/50 bg-navy text-amber-100'
                  : 'border-navy-border bg-navy text-white'
            )}
          >
            {tone === 'success' ? (
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-success-green"
                aria-hidden="true"
              />
            ) : (
              <Info
                className="h-4 w-4 shrink-0 text-info-blue"
                aria-hidden="true"
              />
            )}
            <span>{message}</span>
            {onDismiss ? (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss notification"
                className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] text-secondary hover:bg-navy-elevated hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
