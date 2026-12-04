import { AnimatePresence, m } from 'motion/react';
import { Check, Info } from '@/ui/icons';
import { dismissToast, useToast } from '@/ui/toastStore';

/** Toasts rise from above the tab bar — away from the status bar and the SOS. */
export function Toaster() {
  const toast = useToast();
  return (
    <div className="pointer-events-none absolute inset-x-4 bottom-[calc(var(--sab)+84px)] z-[75] flex justify-center">
      <AnimatePresence>
        {toast && (
          <m.div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex min-h-12 max-w-full items-center gap-2.5 rounded-[16px] bg-ink py-2 pr-2 pl-3 text-[15px] font-semibold text-white shadow-float"
            initial={{ y: 24, opacity: 0, scale: 0.94 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 16, opacity: 0, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 460, damping: 32 }}
          >
            <m.span
              className="grid size-7 shrink-0 place-items-center rounded-full bg-yellow text-ink"
              initial={{ scale: 0, rotate: -40 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{
                type: 'spring',
                stiffness: 500,
                damping: 16,
                delay: 0.06,
              }}
            >
              {toast.tone === 'success' ? (
                <Check className="size-4" weight="bold" />
              ) : (
                <Info className="size-4" weight="bold" />
              )}
            </m.span>
            <span className="min-w-0 flex-1 py-1">{toast.text}</span>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  toast.action?.run();
                  dismissToast();
                }}
                className="h-9 shrink-0 rounded-[11px] px-3 text-[14px] font-bold text-yellow"
              >
                {toast.action.label}
              </button>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
