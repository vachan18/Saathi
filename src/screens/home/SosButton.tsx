import {
  m,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { useEmergency } from '@/app/useEmergency';
import { translate } from '@/lib/copy';
import { playCue } from '@/lib/sound';
import { haptic } from '@/ui/motion';
import { cn } from '@/utils/cn';

interface SosButtonProps {
  readonly size?: number;
  readonly onTrigger: () => void;
  readonly className?: string;
}

/** Shared-element id: the orb morphs into the full-screen countdown. */
export const SOS_SURFACE_ID = 'sos-surface';

/**
 * The single most important control. One tap — no hold, no menu.
 * A liquid-glass orb: specular light and a gentle 3D tilt follow the finger,
 * a conic halo turns slowly, and ripples breathe at ~resting-breath tempo
 * to signal "ready" without creating urgency.
 */
export function SosButton({
  size = 214,
  onTrigger,
  className,
}: SosButtonProps) {
  const { onboarding, activeIncident } = useEmergency();
  const reduce = useReducedMotion();
  const lang = onboarding.language;
  const counting = activeIncident?.status === 'countdown';

  const px = useMotionValue(0.5);
  const py = useMotionValue(0.3);
  const sx = useSpring(px, { stiffness: 120, damping: 18 });
  const sy = useSpring(py, { stiffness: 120, damping: 18 });
  const rotateY = useTransform(sx, [0, 1], [-10, 10]);
  const rotateX = useTransform(sy, [0, 1], [10, -10]);
  const lightX = useTransform(sx, (v) => `${String(Math.round(v * 100))}%`);
  const lightY = useTransform(sy, (v) => `${String(Math.round(v * 100))}%`);
  const specular = useMotionTemplate`radial-gradient(55% 55% at ${lightX} ${lightY}, rgb(255 255 255 / .5), rgb(255 255 255 / 0) 60%)`;

  const box = size * 1.42;
  return (
    <div
      className={cn('relative grid place-items-center', className)}
      style={{ width: box, height: box, perspective: 800 }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        px.set((e.clientX - r.left) / r.width);
        py.set((e.clientY - r.top) / r.height);
      }}
      onPointerLeave={() => {
        px.set(0.5);
        py.set(0.3);
      }}
    >
      {!reduce &&
        [0, 1, 2].map((i) => (
          <span
            key={i}
            aria-hidden="true"
            className="absolute rounded-full border-[1.5px] border-sos/30"
            style={{
              width: size,
              height: size,
              animation: 'var(--animate-ripple)',
              animationDelay: `${String(i * 0.93)}s`,
            }}
          />
        ))}
      <span
        aria-hidden="true"
        className="absolute rounded-full"
        style={{
          width: size * 1.2,
          height: size * 1.2,
          background:
            'conic-gradient(from 0deg, rgb(239 59 45 / 0), rgb(239 59 45 / .45), rgb(255 170 150 / .15), rgb(239 59 45 / 0) 55%, rgb(239 59 45 / .3), rgb(239 59 45 / 0))',
          mask: 'radial-gradient(circle, transparent 63%, #000 64%, #000 69%, transparent 70%)',
          WebkitMask:
            'radial-gradient(circle, transparent 63%, #000 64%, #000 69%, transparent 70%)',
          animation: reduce ? undefined : 'spin 9s linear infinite',
        }}
      />
      <span
        aria-hidden="true"
        className="absolute rounded-full bg-sos/[0.06]"
        style={{ width: size * 1.2, height: size * 1.2 }}
      />

      {!counting && (
        <m.button
          type="button"
          aria-label="Send SOS. Alerts your family and the nearest help with your live location."
          onClick={() => {
            haptic(40);
            playCue('tap');
            onTrigger();
          }}
          whileTap={{ scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 420, damping: 24 }}
          className="relative grid place-items-center rounded-full text-white"
          style={{
            width: size,
            height: size,
            rotateX,
            rotateY,
            transformStyle: 'preserve-3d',
          }}
        >
          <m.span
            layoutId={SOS_SURFACE_ID}
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              borderRadius: 999,
              background:
                'radial-gradient(120% 120% at 30% 18%, #ff7a66 0%, #ef3b2d 42%, #c62a1f 78%, #a81e15 100%)',
              boxShadow: 'var(--shadow-sos)',
            }}
            transition={{ type: 'spring', stiffness: 260, damping: 30 }}
          />
          <m.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full"
            style={{ background: specular }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[5px] rounded-full"
            style={{
              boxShadow:
                'inset 0 2px 1px rgb(255 255 255 / .35), inset 0 -14px 30px rgb(90 8 4 / .35)',
            }}
          />
          <m.span
            className="relative flex flex-col items-center"
            style={{ transform: 'translateZ(30px)' }}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15 }}
          >
            <span
              className="font-display leading-none font-extrabold tracking-[-0.04em] drop-shadow-[0_2px_6px_rgb(120_10_4/.35)]"
              style={{ fontSize: size * 0.27 }}
            >
              {translate(lang, 'sosLabel')}
            </span>
            <span className="mt-2 text-[16px] font-bold text-white">
              {translate(lang, 'sosHint')}
            </span>
          </m.span>
        </m.button>
      )}
    </div>
  );
}
