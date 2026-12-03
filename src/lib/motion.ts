import { stagger, type Transition, type Variants } from 'motion/react';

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

export const MOTION_STAGGER = {
  fast: 0.04,
  normal: 0.06,
  maxTotal: 0.4,
} as const;

export const REDUCED_MOTION_TRANSITION: Transition = {
  duration: 0.001,
};

export const INTERACTION_GESTURES = {
  hoverScale: { scale: 1.04 },
  nodeHoverScale: { scale: 1.08 },
  pressScale: { scale: 0.97 },
} as const;

export const pageTransitionVariants: Variants = {
  hidden: { opacity: 0, y: 6 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: MOTION_DURATION.normal,
      ease: MOTION_EASE.decelerate,
    },
  },
  exit: {
    opacity: 0,
    transition: {
      duration: MOTION_DURATION.fast,
      ease: MOTION_EASE.accelerate,
    },
  },
};

export const staggerContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      delayChildren: stagger(MOTION_STAGGER.fast),
    },
  },
};

export const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 6 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: MOTION_DURATION.normal,
      ease: MOTION_EASE.decelerate,
    },
  },
};

export const fadeInVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      duration: MOTION_DURATION.normal,
      ease: MOTION_EASE.decelerate,
    },
  },
  exit: {
    opacity: 0,
    transition: {
      duration: MOTION_DURATION.fast,
      ease: MOTION_EASE.accelerate,
    },
  },
};

export const slideInVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: MOTION_DURATION.normal,
      ease: MOTION_EASE.decelerate,
    },
  },
  exit: {
    opacity: 0,
    y: 6,
    transition: {
      duration: MOTION_DURATION.fast,
      ease: MOTION_EASE.accelerate,
    },
  },
};

export const scaleInVariants: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: MOTION_DURATION.normal,
      ease: MOTION_EASE.decelerate,
    },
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
