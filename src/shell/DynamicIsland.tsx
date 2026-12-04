import { AnimatePresence, m } from 'motion/react';
import { useEmergency } from '@/app/useEmergency';
import { formatClock } from '@/features/rescue/display';
import { useNow } from '@/hooks/useDeviceStatus';
import { useIsland, type IslandEvent } from '@/shell/islandStore';
import { cn } from '@/utils/cn';

const TONE_BG: Record<IslandEvent['tone'], string> = {
  sos: 'bg-sos',
  help: 'bg-yellow text-ink',
  safe: 'bg-safe',
  warn: 'bg-yellow text-ink',
  family: 'bg-yellow text-ink',
};

const islandSpring = {
  type: 'spring',
  stiffness: 420,
  damping: 32,
  mass: 0.9,
} as const;

function LiveTimer({ since }: { readonly since: number }) {
  const now = useNow(1000);
  return (
    <span className="font-mono text-[12px] font-semibold text-white tabular">
      {formatClock(now - since)}
    </span>
  );
}

/**
 * iOS-style Dynamic Island. Rests as the pill; shows a compact live SOS
 * indicator during an emergency; morphs open for live events.
 */
export function DynamicIsland({ framed }: { readonly framed: boolean }) {
  const event = useIsland();
  const { activeIncident } = useEmergency();
  const live = activeIncident?.status === 'active' ? activeIncident : null;

  if (!framed) {
    return (
      <div className="pointer-events-none fixed inset-x-0 top-[calc(var(--sat)+8px)] z-[90] flex justify-center px-4">
        <AnimatePresence>
          {event && (
            <m.div
              key={event.id}
              initial={{ y: -60, opacity: 0, scale: 0.9 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -60, opacity: 0 }}
              transition={islandSpring}
              className="flex w-full max-w-[360px] items-center gap-3 rounded-[26px] bg-black px-3 py-2.5 text-white shadow-float"
              role="status"
            >
              <EventBody event={event} />
            </m.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  const expanded = Boolean(event);
  const compact = !expanded && Boolean(live);
  return (
    <m.div
      layout
      role={event ? 'status' : undefined}
      aria-live="polite"
      className="relative flex items-center overflow-hidden bg-black text-white"
      style={{ borderRadius: expanded ? 30 : 20 }}
      animate={{
        width: expanded ? 360 : compact ? 196 : 124,
        height: expanded ? 72 : 34,
      }}
      transition={islandSpring}
    >
      <AnimatePresence mode="popLayout">
        {expanded && event ? (
          <m.div
            key={event.id}
            className="flex w-full items-center gap-3 px-3"
            initial={{ opacity: 0, filter: 'blur(6px)', scale: 0.92 }}
            animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
            exit={{ opacity: 0, filter: 'blur(6px)', scale: 0.92 }}
            transition={{ duration: 0.28 }}
          >
            <EventBody event={event} />
          </m.div>
        ) : compact && live ? (
          <m.div
            key="compact"
            className="flex w-full items-center justify-between px-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <span className="flex items-center gap-1.5 text-[12px] font-bold">
              <span className="relative size-2 rounded-full bg-sos">
                <span
                  className="absolute inset-0 rounded-full bg-sos"
                  style={{ animation: 'var(--animate-pulse-dot)' }}
                />
              </span>
              SOS
            </span>
            <LiveTimer since={live.triggeredAt} />
          </m.div>
        ) : null}
      </AnimatePresence>
    </m.div>
  );
}

function EventBody({ event }: { readonly event: IslandEvent }) {
  return (
    <>
      <m.span
        className={cn(
          'grid size-11 shrink-0 place-items-center rounded-full',
          TONE_BG[event.tone]
        )}
        initial={{ scale: 0.4, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{
          type: 'spring',
          stiffness: 500,
          damping: 18,
          delay: 0.08,
        }}
      >
        <event.Icon className="size-[22px]" weight="fill" />
      </m.span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate text-[15px] font-semibold">
          {event.title}
        </span>
        {event.detail && (
          <span className="block truncate text-[13px] text-white/70">
            {event.detail}
          </span>
        )}
      </span>
    </>
  );
}
