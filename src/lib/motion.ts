import type { Transition, Variants } from 'motion/react';

export const MOTION_DURATION = {
  instant: 0.05,
  fast: 0.12,
  normal: 0.2,
  moderate: 0.3,
  pulse: 2.4,
} as const;

export const MOTION_EASE = {
  standard: [0.2, 0, 0, 1] as const,
  decelerate: [0, 0, 0.2, 1] as const,
  accelerate: [0.3, 0, 1, 0.3] as const,
} as const;

export const MOTION_SPRING = {
  tactile: {
    type: 'spring',
    stiffness: 420,
    damping: 32,
    mass: 0.8,
  } satisfies Transition,
  overlay: {
    type: 'spring',
    stiffness: 360,
    damping: 28,
    mass: 0.9,
  } satisfies Transition,
} as const;

export const scaleOverlayVariants: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: MOTION_SPRING.overlay,
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    transition: {
      duration: MOTION_DURATION.fast,
      ease: MOTION_EASE.accelerate,
    },
  },
};

export const toastVariants: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: MOTION_DURATION.normal,
      ease: MOTION_EASE.decelerate,
    },
  },
  exit: {
    opacity: 0,
    y: 8,
    scale: 0.98,
    transition: {
      duration: MOTION_DURATION.fast,
      ease: MOTION_EASE.accelerate,
    },
  },
};

export const orbitNodeVariants: Variants = {
  hidden: { opacity: 0, scale: 0.8 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: MOTION_SPRING.tactile,
  },
};

export const fadeSlideUpVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: MOTION_DURATION.normal,
      ease: MOTION_EASE.decelerate,
    },
  },
};
